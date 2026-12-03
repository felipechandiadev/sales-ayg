import { adjustCustomerBalance, lockRowById } from './row-locks';
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Ledger } from '../domain/ledger.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { VoidTransactionDto } from './dto/void-transaction.dto';
import { TransactionType, TransactionStatus, DebtStatus } from '@shared/enums/transaction.enums';
import { DocumentNumberService } from './document-number.service';

/**
 * Use Case: Void/annul a transaction
 * Responsible for reversing a transaction with proper accounting entries
 */
@Injectable()
export class VoidTransactionService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(DebtCommitment)
    private readonly debtRepo: Repository<DebtCommitment>,
    @InjectRepository(Ledger)
    private readonly ledgerRepo: Repository<Ledger>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    private readonly dataSource: DataSource,
    private readonly documentNumbers: DocumentNumberService,
  ) {}

  async execute(dto: VoidTransactionDto): Promise<Transaction> {
    return this.dataSource.transaction(async (manager) => {
      // Two simultaneous voids of the same transaction must not both reverse it.
      await lockRowById(manager, Transaction, dto.transactionId);
      const originalTransaction = await manager.getRepository(Transaction).findOne({ where: { id: dto.transactionId }, relations: ['debtCommitments', 'ledgerEntries', 'customer'] });
      if (!originalTransaction) throw new NotFoundException('Transacción no encontrada');
      if (originalTransaction.isVoided) throw new BadRequestException('Esta transacción ya fue anulada');
      if (!VOIDABLE_TYPES.includes(originalTransaction.type)) {
        throw new BadRequestException('Este tipo de documento no se puede anular');
      }

      originalTransaction.isVoided = true;
      await manager.getRepository(Transaction).save(originalTransaction);

      if (originalTransaction.debtCommitments) {
        for (const commitment of originalTransaction.debtCommitments) {
          commitment.status = DebtStatus.VOIDED;
          await manager.getRepository(DebtCommitment).save(commitment);
        }
      }

      const documentNumber = await this.documentNumbers.next('ANU', manager);

      const voidTransaction = manager.getRepository(Transaction).create({
        documentNumber,
        type: TransactionType.VOID_ADJUSTMENT,
        customerId: originalTransaction.customerId,
        userId: dto.userId,
        amount: originalTransaction.amount,
        relatedTransactionId: originalTransaction.id,
        metadata: { reason: dto.reason },
      });

      const savedVoidTransaction = await manager.getRepository(Transaction).save(voidTransaction);

      if (originalTransaction.ledgerEntries) {
        const reversedEntries = [];
        for (const entry of originalTransaction.ledgerEntries) {
          reversedEntries.push(manager.getRepository(Ledger).create({
            accountCode: entry.accountCode,
            debit: entry.credit,
            credit: entry.debit,
            transactionId: savedVoidTransaction.id,
            customerId: entry.customerId,
            description: `Anulación ${originalTransaction.documentNumber}`,
          }));
        }
        await manager.getRepository(Ledger).save(reversedEntries);
      }

      // Efecto de la anulación en la deuda del cliente según el tipo de documento:
      //  - venta: la deuda baja (se revierte lo vendido);
      //  - cobro o nota de crédito: la deuda vuelve a subir (se revierte lo que la había bajado);
      //  - nota de venta: no afecta la deuda.
      if (originalTransaction.customerId) {
        const delta = balanceEffectOfVoid(originalTransaction.type, Number(originalTransaction.amount));
        await adjustCustomerBalance(manager, originalTransaction.customerId, delta);
      }

      if (originalTransaction.type === TransactionType.CUSTOMER_PAYMENT) {
        await this.reopenPaidCommitments(manager, originalTransaction);
      }

      if (originalTransaction.type === TransactionType.CREDIT_NOTE) {
        await this.restoreCommitments(manager, originalTransaction);
      }

      return savedVoidTransaction;
    });
  }

  /** Al anular una nota de crédito, los compromisos que rebajó recuperan lo rebajado. */
  private async restoreCommitments(manager: EntityManager, note: Transaction): Promise<void> {
    const applied = ((note.metadata as Record<string, unknown> | undefined)?.appliedCommitments ?? []) as Array<{ commitmentId: string; amount: number }>;
    const repo = manager.getRepository(DebtCommitment);
    for (const { commitmentId, amount } of applied) {
      const commitment = await repo.findOne({ where: { id: commitmentId } });
      if (!commitment) continue;
      if (commitment.status === DebtStatus.PAID) {
        // Ya se cobró lo que quedaba: lo rebajado vuelve como un compromiso nuevo con el mismo vencimiento.
        await repo.save(
          repo.create({
            transactionId: commitment.transactionId,
            dueDate: commitment.dueDate,
            amount,
            status: DebtStatus.PENDING,
            paymentMethod: commitment.paymentMethod,
            referenceNumber: `Nota anulada ${note.documentNumber}`,
          }),
        );
        await manager
          .getRepository(Transaction)
          .update({ id: commitment.transactionId, status: TransactionStatus.PAID }, { status: TransactionStatus.PENDING });
      } else {
        commitment.amount = Number(commitment.amount) + amount;
        commitment.status = DebtStatus.PENDING;
        await repo.save(commitment);
      }
    }
  }

  /**
   * Al anular un cobro, los compromisos que ese cobro había saldado vuelven a quedar pendientes.
   * Si el cobro era parcial, se anula el saldo que se había creado; si ese saldo ya recibió cobros,
   * hay que anular antes esos cobros posteriores.
   */
  private async reopenPaidCommitments(manager: EntityManager, payment: Transaction): Promise<void> {
    const repo = manager.getRepository(DebtCommitment);
    const paid = await repo.find({ where: { paymentTransactionId: payment.id } });
    for (const commitment of paid) {
      if (commitment.status !== DebtStatus.PAID) continue;

      const remainders = await repo.find({
        where: { transactionId: commitment.transactionId, referenceNumber: `Saldo de ${commitment.id}` },
      });
      if (remainders.some((r) => r.status === DebtStatus.PAID)) {
        throw new BadRequestException('Anule primero los cobros posteriores de este compromiso');
      }
      for (const remainder of remainders) {
        if (remainder.status === DebtStatus.PENDING) {
          remainder.status = DebtStatus.VOIDED;
          await repo.save(remainder);
        }
      }

      await repo.update({ id: commitment.id }, { status: DebtStatus.PENDING, paymentTransactionId: null as unknown as string });

      await manager
        .getRepository(Transaction)
        .update({ id: commitment.transactionId, status: TransactionStatus.PAID }, { status: TransactionStatus.PENDING });
    }
  }
}

const VOIDABLE_TYPES = [
  TransactionType.SALE,
  TransactionType.SALE_ORDER,
  TransactionType.CUSTOMER_PAYMENT,
  TransactionType.CREDIT_NOTE,
];

/** Cambio en el saldo del cliente al anular un documento de este tipo. */
export function balanceEffectOfVoid(type: TransactionType, amount: number): number {
  switch (type) {
    case TransactionType.SALE:
      return -amount;
    case TransactionType.CUSTOMER_PAYMENT:
    case TransactionType.CREDIT_NOTE:
      return amount;
    default:
      return 0;
  }
}
