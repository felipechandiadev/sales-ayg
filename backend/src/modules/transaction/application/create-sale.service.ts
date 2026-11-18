import { adjustCustomerBalance, lockRowById } from './row-locks';
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Ledger } from '../domain/ledger.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { CreateSaleDto } from './dto/create-sale.dto';
import { AccountCodes, VAT_RATE } from '@shared/constants/account-codes';
import { TransactionType, TransactionStatus, PaymentMethod, DebtStatus } from '@shared/enums/transaction.enums';
import { DateTimeUtil } from '@shared/utils/date-time.util';
import { DocumentNumberService } from './document-number.service';

/**
 * Use Case: Create a confirmed sale
 * Responsible for creating a sale transaction with payment terms and ledger entries
 */
@Injectable()
export class CreateSaleService {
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

  async execute(dto: CreateSaleDto): Promise<Transaction> {
    return await this.dataSource.transaction(async (manager) => {
      const customer = await manager.getRepository(Customer).findOne({ where: { id: dto.customerId } });
      if (!customer) throw new NotFoundException('Cliente no encontrado');

      const totalTerms = dto.paymentTerms.reduce((acc, term) => acc + term.amount, 0);
      if (Math.abs(totalTerms - dto.amount) > 0.01) {
        throw new BadRequestException('La suma de los términos de pago no coincide con el monto total');
      }

      const documentNumber = await this.documentNumbers.next('VTA', manager);

      const transaction = manager.getRepository(Transaction).create({
        documentNumber,
        type: TransactionType.SALE,
        status: TransactionStatus.PENDING,
        customerId: dto.customerId,
        userId: dto.userId,
        amount: dto.amount,
        metadata: dto.metadata,
      });

      const savedTransaction = await manager.getRepository(Transaction).save(transaction);

      for (const term of dto.paymentTerms) {
        const commitment = manager.getRepository(DebtCommitment).create({
          transactionId: savedTransaction.id,
          documentNumber: await this.documentNumbers.next('CP', manager, DebtCommitment),
          dueDate: new Date(term.dueDate),
          amount: term.amount,
          status: DebtStatus.PENDING,
          paymentMethod: term.paymentMethod,
          referenceNumber: term.metadata?.checkNumber,
        });
        await manager.getRepository(DebtCommitment).save(commitment);
      }

      const netAmount = dto.metadata?.netAmount ?? Math.round(dto.amount / (1 + VAT_RATE));
      const taxAmount = dto.metadata?.taxAmount ?? dto.amount - netAmount;

      const ledgerEntries = [];

      ledgerEntries.push(manager.getRepository(Ledger).create({
        accountCode: AccountCodes.SALES,
        debit: 0,
        credit: netAmount,
        transactionId: savedTransaction.id,
        customerId: dto.customerId,
        description: `Venta ${documentNumber}`,
      }));

      ledgerEntries.push(manager.getRepository(Ledger).create({
        accountCode: AccountCodes.VAT_PAYABLE,
        debit: 0,
        credit: taxAmount,
        transactionId: savedTransaction.id,
        description: `IVA Venta ${documentNumber}`,
      }));

      for (const term of dto.paymentTerms) {
        let accountCode = AccountCodes.ACCOUNTS_RECEIVABLE;
        if (term.paymentMethod === PaymentMethod.CHECK) accountCode = AccountCodes.CHECKS_RECEIVABLE;
        ledgerEntries.push(manager.getRepository(Ledger).create({
          accountCode,
          debit: term.amount,
          credit: 0,
          transactionId: savedTransaction.id,
          customerId: dto.customerId,
          description: `Cta. Cte. ${documentNumber} - Vence ${term.dueDate}`,
        }));
      }

      await manager.getRepository(Ledger).save(ledgerEntries);

      await adjustCustomerBalance(manager, dto.customerId, dto.amount);

      return savedTransaction;
    });
  }
}
