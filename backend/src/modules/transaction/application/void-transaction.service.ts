import { adjustCustomerBalance, lockRowById } from './row-locks';
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Ledger } from '../domain/ledger.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { VoidTransactionDto } from './dto/void-transaction.dto';
import { TransactionType, DebtStatus } from '@shared/enums/transaction.enums';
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

      if (originalTransaction.customerId) {
        await adjustCustomerBalance(manager, originalTransaction.customerId, -originalTransaction.amount);
      }

      return savedVoidTransaction;
    });
  }
}
