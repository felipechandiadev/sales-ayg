import { adjustCustomerBalance, lockRowById } from './row-locks';
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { Ledger } from '../domain/ledger.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { CreateCreditNoteDto } from './dto/create-credit-note.dto';
import { AccountCodes, VAT_RATE } from '@shared/constants/account-codes';
import { TransactionType, TransactionStatus, DebtStatus } from '@shared/enums/transaction.enums';
import { DocumentNumberService } from './document-number.service';

/**
 * Use Case: Create a credit note
 * Responsible for issuing credit notes to reduce customer debt
 */
@Injectable()
export class CreateCreditNoteService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(Ledger)
    private readonly ledgerRepo: Repository<Ledger>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    private readonly dataSource: DataSource,
    private readonly documentNumbers: DocumentNumberService,
  ) {}

  async execute(dto: CreateCreditNoteDto): Promise<Transaction> {
    return this.dataSource.transaction(async (manager) => {
      await lockRowById(manager, Transaction, dto.originalTransactionId);
      const original = await manager.getRepository(Transaction).findOne({ where: { id: dto.originalTransactionId }, relations: ['customer'] });
      if (!original) throw new NotFoundException('Transacción original no encontrada');
      if (original.type !== TransactionType.SALE) throw new BadRequestException('Sólo se puede generar nota de crédito sobre ventas');
      if (original.isVoided) throw new BadRequestException('No se puede emitir una nota de crédito sobre una venta anulada');
      // El tope es el total de la venta, descontando las notas de crédito vigentes ya emitidas.
      const issued = await manager
        .getRepository(Transaction)
        .createQueryBuilder('t')
        .select('COALESCE(SUM(t.amount), 0)', 'total')
        .where('t.relatedTransactionId = :id', { id: original.id })
        .andWhere('t.type = :type', { type: TransactionType.CREDIT_NOTE })
        .andWhere('t.isVoided = false')
        .getRawOne();
      const available = Number(original.amount) - Number(issued.total);
      if (dto.amount > available) {
        throw new BadRequestException(
          available > 0
            ? `Monto de nota excede lo disponible de la venta (${available})`
            : 'La venta ya fue acreditada por completo con notas de crédito',
        );
      }

      // La nota rebaja los compromisos de pago abiertos, el de vencimiento más lejano primero.
      // Si excede lo que la venta tiene pendiente de cobro, se rechaza (no hay devolución de dinero aquí).
      const debtRepo = manager.getRepository(DebtCommitment);
      const open = await debtRepo.find({
        where: { transactionId: original.id, status: DebtStatus.PENDING },
        order: { dueDate: 'DESC', createdAt: 'DESC' },
      });
      const pending = open.reduce((sum, c) => sum + Number(c.amount), 0);
      if (dto.amount > pending) {
        throw new BadRequestException(`La nota excede lo pendiente de cobro de la venta (${pending})`);
      }
      const applied: Array<{ commitmentId: string; amount: number }> = [];
      let left = dto.amount;
      for (const commitment of open) {
        if (left <= 0) break;
        const take = Math.min(left, Number(commitment.amount));
        commitment.amount = Number(commitment.amount) - take;
        if (commitment.amount === 0) commitment.status = DebtStatus.VOIDED;
        await debtRepo.save(commitment);
        applied.push({ commitmentId: commitment.id, amount: take });
        left -= take;
      }

      const documentNumber = await this.documentNumbers.next('NC', manager);
      const credit = manager.getRepository(Transaction).create({
        documentNumber,
        type: TransactionType.CREDIT_NOTE,
        status: TransactionStatus.PAID,
        customerId: original.customerId,
        userId: original.userId,
        amount: dto.amount,
        metadata: { reason: dto.reason, appliedCommitments: applied } as Transaction['metadata'],
        relatedTransactionId: original.id,
      });
      const saved = await manager.getRepository(Transaction).save(credit);

      // Money is stored as integer pesos: round the net so ledger columns stay integral
      const net = Math.round(dto.amount / (1 + VAT_RATE));
      const tax = dto.amount - net;
      const entries = [];
      entries.push(manager.getRepository(Ledger).create({
        accountCode: AccountCodes.SALES,
        debit: net,
        credit: 0,
        transactionId: saved.id,
        description: `NC ${documentNumber}`,
      }));
      entries.push(manager.getRepository(Ledger).create({
        accountCode: AccountCodes.VAT_PAYABLE,
        debit: tax,
        credit: 0,
        transactionId: saved.id,
        description: `NC IVA ${documentNumber}`,
      }));
      entries.push(manager.getRepository(Ledger).create({
        accountCode: AccountCodes.ACCOUNTS_RECEIVABLE,
        debit: 0,
        credit: dto.amount,
        transactionId: saved.id,
        customerId: original.customerId,
        description: `NC aplicado ${documentNumber}`,
      }));
      await manager.getRepository(Ledger).save(entries);

      await adjustCustomerBalance(manager, original.customerId, -dto.amount);
      return saved;
    });
  }
}
