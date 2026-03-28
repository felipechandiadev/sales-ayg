import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { Ledger } from '../domain/ledger.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { CreateCreditNoteDto } from './dto/create-credit-note.dto';
import { AccountCodes, VAT_RATE } from '@shared/constants/account-codes';
import { TransactionType, TransactionStatus } from '@shared/enums/transaction.enums';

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
  ) {}

  private async generateDocumentNumber(prefix: string, manager: EntityManager): Promise<string> {
    const lastTransaction = await manager.getRepository(Transaction).createQueryBuilder('t')
      .where('t.documentNumber LIKE :prefix', { prefix: `${prefix}-%` })
      .orderBy('t.createdAt', 'DESC')
      .getOne();

    let sequence = 1;
    if (lastTransaction) {
      const lastNumber = parseInt(lastTransaction.documentNumber.split('-')[1], 10);
      sequence = lastNumber + 1;
    }

    return `${prefix}-${String(sequence).padStart(6, '0')}`;
  }

  async execute(dto: CreateCreditNoteDto): Promise<Transaction> {
    return this.dataSource.transaction(async (manager) => {
      const original = await manager.getRepository(Transaction).findOne({ where: { id: dto.originalTransactionId }, relations: ['customer'] });
      if (!original) throw new NotFoundException('Transacción original no encontrada');
      if (original.type !== TransactionType.SALE) throw new BadRequestException('Sólo se puede generar nota de crédito sobre ventas');
      if (dto.amount > original.amount) throw new BadRequestException('Monto de nota excede monto de la venta');

      const documentNumber = await this.generateDocumentNumber('NC', manager);
      const credit = manager.getRepository(Transaction).create({
        documentNumber,
        type: TransactionType.CREDIT_NOTE,
        status: TransactionStatus.PAID,
        customerId: original.customerId,
        userId: original.userId,
        amount: dto.amount,
        metadata: { reason: dto.reason },
        relatedTransactionId: original.id,
      });
      const saved = await manager.getRepository(Transaction).save(credit);

      const net = dto.amount / (1 + VAT_RATE);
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

      const cust = original.customer;
      cust.currentBalance = (cust.currentBalance ?? 0) - dto.amount;
      await manager.getRepository(Customer).save(cust);
      return saved;
    });
  }
}
