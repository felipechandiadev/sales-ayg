import { adjustCustomerBalance, lockRowById } from './row-locks';
import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Transaction } from '../domain/transaction.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Ledger } from '../domain/ledger.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { AccountCodes } from '@shared/constants/account-codes';
import { TransactionType, TransactionStatus, PaymentMethod, DebtStatus } from '@shared/enums/transaction.enums';
import { DocumentNumberService } from './document-number.service';

/**
 * Use Case: Register a customer payment
 * Responsible for recording when a customer pays a debt commitment
 * Supports both full and partial payments
 * For partial payments: marks commitment as PARTIALLY_PAID and creates a new commitment for the remaining balance
 * Writes the ledger entries in the same database transaction as the payment, so a payment can never
 * exist without them. Emits debt_commitment.payment_received for other listeners (notifications, goals).
 */
@Injectable()
export class CreatePaymentService {
  private readonly logger = new Logger('CreatePaymentService');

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
    private readonly eventEmitter: EventEmitter2,
    private readonly documentNumbers: DocumentNumberService,
  ) {}

  async execute(dto: CreatePaymentDto): Promise<Transaction & { remainingBalance?: number; newDebtCommitmentId?: string }> {
    interface TransactionResult {
      savedTransaction: Transaction;
      saleId: string;
      invoiceNumber: string;
      allCommitments: DebtCommitment[];
      customerId: string;
      isPartialPayment: boolean;
      newDebtCommitmentId?: string;
      remainingBalance?: number;
    }

    const result = await this.dataSource.transaction(async (manager): Promise<TransactionResult> => {
      // Serializes concurrent payments of the same commitment: the second one waits here and then
      // sees it already PAID instead of paying it a second time.
      await lockRowById(manager, DebtCommitment, dto.debtCommitmentId);
      const commitment = await manager.getRepository(DebtCommitment).findOne({ 
        where: { id: dto.debtCommitmentId }, 
        relations: ['transaction'] 
      });
      
      if (!commitment) throw new NotFoundException('Compromiso de deuda no encontrado');
      if (commitment.status === DebtStatus.PAID) throw new BadRequestException('Este compromiso ya fue pagado completamente');
      if (commitment.status === DebtStatus.VOIDED) throw new BadRequestException('Este compromiso fue anulado');

      // Extract customerId if not provided - get from the sale transaction
      const customerId = dto.customerId || commitment.transaction?.customerId;
      if (!customerId) throw new NotFoundException('No se puede determinar el cliente para este compromiso');

      const customer = await manager.getRepository(Customer).findOne({ where: { id: customerId } });
      if (!customer) throw new NotFoundException('Cliente no encontrado');

      // Check if payment amount is valid (cannot exceed commitment + 10% tolerance)
      const tolerance = commitment.amount * 0.1;
      if (dto.amount > commitment.amount + tolerance) {
        throw new BadRequestException(`El monto de pago (${dto.amount}) excede el compromiso (${commitment.amount})`);
      }

      const documentNumber = await this.documentNumbers.next('COB', manager);

      // Determine if this is partial or full payment
      const isPartialPayment = dto.amount < commitment.amount;
      let newDebtCommitmentId: string | undefined;
      let remainingBalance: number | undefined;

      // Create payment transaction with all fields from DTO
      const transaction = manager.getRepository(Transaction).create({
        documentNumber,
        type: TransactionType.CUSTOMER_PAYMENT,
        status: TransactionStatus.PAID,
        customerId: customerId,
        userId: dto.userId,
        amount: dto.amount,
        paymentMethod: dto.paymentMethod,
        relatedTransactionId: commitment.transactionId,
        metadata: {
          ...dto.metadata,
          reference: dto.reference,
          notes: dto.notes,
          mediaIds: dto.mediaIds,
          paymentDate: new Date().toISOString(),
        },
      });

      const savedTransaction = await manager.getRepository(Transaction).save(transaction);
      this.logger.log('[execute] Payment transaction created', {
        paymentId: savedTransaction.id,
        documentNumber,
        amount: dto.amount,
        isPartialPayment,
      });

      // Update original commitment
      if (isPartialPayment) {
        // Partial payment: mark as PAID (this commitment is satisfied by the payment)
        // and create new commitment for remaining balance
        remainingBalance = commitment.amount - dto.amount;
        
        // Mark this specific commitment as PAID since we received payment for it
        commitment.status = DebtStatus.PAID;
        commitment.paymentTransactionId = savedTransaction.id;
        await manager.getRepository(DebtCommitment).save(commitment);

        // Create new commitment for remaining balance
        const newCommitment = manager.getRepository(DebtCommitment).create({
          transactionId: commitment.transactionId,
          dueDate: commitment.dueDate, // Same due date as original
          amount: remainingBalance,
          status: DebtStatus.PENDING,
          paymentMethod: commitment.paymentMethod,
          referenceNumber: `Saldo de ${commitment.id}`, // Reference to original commitment
        });

        const newSavedCommitment = await manager.getRepository(DebtCommitment).save(newCommitment);
        newDebtCommitmentId = newSavedCommitment.id;

        this.logger.log('[execute] Partial payment handled', {
          originalCommitmentId: commitment.id,
          newCommitmentId: newDebtCommitmentId,
          paidAmount: dto.amount,
          remainingBalance,
        });
      } else {
        // Full payment: mark as PAID
        commitment.status = DebtStatus.PAID;
        commitment.paymentTransactionId = savedTransaction.id;
        await manager.getRepository(DebtCommitment).save(commitment);
      }

      // Ledger: money in (bank, or checks in hand) against the customer's receivable
      const sale = await manager.getRepository(Transaction).findOne({ where: { id: commitment.transactionId } });
      const invoiceRef = (sale?.metadata?.invoiceNumber as string) || sale?.documentNumber || 'N/A';
      const cashAccount = dto.paymentMethod === PaymentMethod.CHECK ? AccountCodes.CHECKS_RECEIVABLE : AccountCodes.BANK;
      await manager.getRepository(Ledger).save([
        manager.getRepository(Ledger).create({
          accountCode: cashAccount,
          debit: dto.amount,
          credit: 0,
          transactionId: savedTransaction.id,
          customerId,
          description: `Pago recibido ${invoiceRef} (${dto.paymentMethod})`,
        }),
        manager.getRepository(Ledger).create({
          accountCode: AccountCodes.ACCOUNTS_RECEIVABLE,
          debit: 0,
          credit: dto.amount,
          transactionId: savedTransaction.id,
          customerId,
          description: `Pago aplicado ${invoiceRef}`,
        }),
      ]);

      // Update customer balance
      await adjustCustomerBalance(manager, customerId, -dto.amount);

      // Get info for events
      const saleId = commitment.transactionId;
      const invoiceNumber = sale?.metadata?.invoiceNumber as string || 'N/A';

      // Get all commitments for this sale
      const allCommitments = await manager.getRepository(DebtCommitment).find({
        where: { transactionId: saleId },
      });

      this.logger.log('[execute] Payment registered successfully', {
        paymentTransactionId: savedTransaction.id,
        debtCommitmentId: dto.debtCommitmentId,
        amount: dto.amount,
        isPartialPayment,
        newDebtCommitmentId,
      });

      return { 
        savedTransaction, 
        saleId, 
        invoiceNumber, 
        allCommitments,
        customerId,
        isPartialPayment,
        newDebtCommitmentId,
        remainingBalance,
      };
    });

    const { 
      savedTransaction, 
      saleId, 
      invoiceNumber, 
      allCommitments,
      customerId,
      isPartialPayment,
      newDebtCommitmentId,
      remainingBalance,
    } = result;

    // Emit events OUTSIDE transaction
    this.eventEmitter.emit('debt_commitment.payment_received', {
      debtCommitmentId: dto.debtCommitmentId,
      paymentTransactionId: savedTransaction.id,
      saleId,
      customerId: customerId,
      amount: dto.amount,
      paymentMethod: dto.paymentMethod,
      reference: dto.reference,
      notes: dto.notes,
      mediaIds: dto.mediaIds,
      invoiceNumber,
      isPartialPayment,
      newDebtCommitmentId,
      remainingBalance,
    });

    this.logger.log('[execute] Event debt_commitment.payment_received emitted', {
      paymentTransactionId: savedTransaction.id,
      invoiceNumber,
      isPartialPayment,
    });

    // Check if all commitments are paid (only recheck if we just updated DB)
    const updatedCommitments = await this.debtRepo.find({
      where: { transactionId: saleId },
    });
    
    const allPaid = updatedCommitments.every(c => c.status === DebtStatus.PAID);
    if (allPaid) {
      // Update SALE status to PAID
      await this.transactionRepo.update(
        { id: saleId },
        { status: TransactionStatus.PAID }
      );

      this.eventEmitter.emit('sale.fully_paid', {
        saleId,
        documentNumber: invoiceNumber,
        totalAmount: updatedCommitments.reduce((sum, c) => sum + c.amount, 0),
      });

      this.logger.log('[execute] Event sale.fully_paid emitted - Sale completely paid', {
        saleId,
        invoiceNumber,
      });
    }

    // Return transaction with additional data for frontend
    return {
      ...savedTransaction,
      remainingBalance,
      newDebtCommitmentId,
    };
  }
}
