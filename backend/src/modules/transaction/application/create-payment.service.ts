import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Ledger } from '../domain/ledger.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { AccountCodes } from '@shared/constants/account-codes';
import { TransactionType, TransactionStatus, PaymentMethod, DebtStatus } from '@shared/enums/transaction.enums';

/**
 * Use Case: Register a customer payment
 * Responsible for recording when a customer pays a debt commitment
 */
@Injectable()
export class CreatePaymentService {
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

  async execute(dto: CreatePaymentDto): Promise<Transaction> {
    return await this.dataSource.transaction(async (manager) => {
      const commitment = await manager.getRepository(DebtCommitment).findOne({ where: { id: dto.debtCommitmentId }, relations: ['transaction'] });
      if (!commitment) throw new NotFoundException('Compromiso de deuda no encontrado');
      if (commitment.status === DebtStatus.PAID) throw new BadRequestException('Este compromiso ya fue pagado');
      if (commitment.status === DebtStatus.VOIDED) throw new BadRequestException('Este compromiso fue anulado');

      const customer = await manager.getRepository(Customer).findOne({ where: { id: dto.customerId } });
      if (!customer) throw new NotFoundException('Cliente no encontrado');

      if (dto.amount > commitment.amount) throw new BadRequestException('El monto de pago excede el compromiso de deuda');

      const documentNumber = await this.generateDocumentNumber('COB', manager);

      const transaction = manager.getRepository(Transaction).create({
        documentNumber,
        type: TransactionType.CUSTOMER_PAYMENT,
        status: TransactionStatus.PAID,
        customerId: dto.customerId,
        userId: dto.userId,
        amount: dto.amount,
        paymentMethod: dto.paymentMethod,
        relatedTransactionId: commitment.transactionId,
        metadata: dto.metadata,
      });

      const savedTransaction = await manager.getRepository(Transaction).save(transaction);

      commitment.status = DebtStatus.PAID;
      commitment.paymentTransactionId = savedTransaction.id;
      await manager.getRepository(DebtCommitment).save(commitment);

      const ledgerEntries = [];
      let debitAccountCode = AccountCodes.SALESPERSON_CASH;
      if (dto.paymentMethod === PaymentMethod.TRANSFER) debitAccountCode = AccountCodes.BANK;
      else if (dto.paymentMethod === PaymentMethod.CHECK) debitAccountCode = AccountCodes.CHECKS_RECEIVABLE;

      ledgerEntries.push(manager.getRepository(Ledger).create({ accountCode: debitAccountCode, debit: dto.amount, credit: 0, transactionId: savedTransaction.id, description: `Pago recibido ${documentNumber}` }));

      ledgerEntries.push(manager.getRepository(Ledger).create({ accountCode: AccountCodes.ACCOUNTS_RECEIVABLE, debit: 0, credit: dto.amount, transactionId: savedTransaction.id, customerId: dto.customerId, description: `Pago aplicado ${documentNumber}` }));

      await manager.getRepository(Ledger).save(ledgerEntries);

      customer.currentBalance = (customer.currentBalance ?? 0) - dto.amount;
      await manager.getRepository(Customer).save(customer);

      return savedTransaction;
    });
  }
}
