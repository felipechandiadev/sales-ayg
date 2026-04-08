import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Transaction } from '../domain/transaction.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Ledger } from '../domain/ledger.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { TransactionType, TransactionStatus, PaymentMethod, DebtStatus } from '@shared/enums/transaction.enums';

/**
 * Use Case: Register a customer payment
 * Responsible for recording when a customer pays a debt commitment
 * Emits debt_commitment.payment_received event for accounting and other listeners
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
    interface TransactionResult {
      savedTransaction: Transaction;
      saleId: string;
      invoiceNumber: string;
      allCommitments: DebtCommitment[];
    }

    const result = await this.dataSource.transaction(async (manager): Promise<TransactionResult> => {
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

      // Update customer balance
      customer.currentBalance = (customer.currentBalance ?? 0) - dto.amount;
      await manager.getRepository(Customer).save(customer);

      // Get info for events
      const saleId = commitment.transactionId;
      const sale = await manager.getRepository(Transaction).findOne({ where: { id: saleId } });
      const invoiceNumber = sale?.metadata?.invoiceNumber as string || 'N/A';

      // Get all commitments for this sale
      const allCommitments = await manager.getRepository(DebtCommitment).find({
        where: { transactionId: saleId },
      });

      this.logger.log('[execute] Pago registrado exitosamente', {
        paymentTransactionId: savedTransaction.id,
        debtCommitmentId: dto.debtCommitmentId,
        amount: dto.amount,
      });

      return { savedTransaction, saleId, invoiceNumber, allCommitments };
    });

    const { savedTransaction, saleId, invoiceNumber, allCommitments } = result;

    // Emit events OUTSIDE transaction
    this.eventEmitter.emit('debt_commitment.payment_received', {
      debtCommitmentId: dto.debtCommitmentId,
      paymentTransactionId: savedTransaction.id,
      saleId,
      customerId: dto.customerId,
      amount: dto.amount,
      paymentMethod: dto.paymentMethod,
      invoiceNumber,
    });

    this.logger.log('[execute] Evento debt_commitment.payment_received emitido', {
      paymentTransactionId: savedTransaction.id,
      invoiceNumber,
    });

    // Check if all commitments are paid
    const allPaid = allCommitments.every(c => c.status === DebtStatus.PAID);
    if (allPaid) {
      // Update SALE status to PAID
      await this.transactionRepo.update(
        { id: saleId },
        { status: TransactionStatus.PAID }
      );

      this.eventEmitter.emit('sale.fully_paid', {
        saleId,
        documentNumber: invoiceNumber,
        totalAmount: allCommitments.reduce((sum, c) => sum + c.amount, 0),
      });

      this.logger.log('[execute] Evento sale.fully_paid emitido - Venta 100% pagada', {
        saleId,
        invoiceNumber,
      });
    }

    return savedTransaction;
  }
}
