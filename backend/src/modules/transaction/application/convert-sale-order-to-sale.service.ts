import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Transaction } from '../domain/transaction.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Ledger } from '../domain/ledger.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { Media } from '../../media/domain/media.entity';
import { ConvertSaleOrderToSaleDto } from './dto/convert-sale-order-to-sale.dto';
import { AccountCodes, VAT_RATE } from '@shared/constants/account-codes';
import { TransactionType, TransactionStatus, DebtStatus, DebtStatus as TransactionDebtStatus } from '@shared/enums/transaction.enums';
import { DateTimeUtil } from '@shared/utils/date-time.util';

/**
 * Use Case: Convert a Sale Order (Nota de Venta) to a confirmed Sale (Factura)
 * Responsible for:
 * - Validating the sale order exists and is not already converted
 * - Creating debt commitments for payment terms
 * - Creating accounting ledger entries
 * - Optionally attaching invoice media
 * - Emitting sale.confirmed event
 */
@Injectable()
export class ConvertSaleOrderToSaleService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(DebtCommitment)
    private readonly debtRepo: Repository<DebtCommitment>,
    @InjectRepository(Ledger)
    private readonly ledgerRepo: Repository<Ledger>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    @InjectRepository(Media)
    private readonly mediaRepo: Repository<Media>,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Execute the conversion from SALE_ORDER to SALE
   */
  async execute(dto: ConvertSaleOrderToSaleDto, userId?: string): Promise<Transaction> {
    return await this.dataSource.transaction(async (manager) => {
      // 1. Find and validate the sale order
      const saleOrder = await manager.getRepository(Transaction).findOne({
        where: { id: dto.saleOrderId },
        relations: ['customer'],
      });

      if (!saleOrder) {
        throw new NotFoundException(`Nota de Venta ${dto.saleOrderId} no encontrada`);
      }

      if (saleOrder.type !== TransactionType.SALE_ORDER) {
        throw new BadRequestException('Solo se pueden convertir Notas de Venta (SALE_ORDER)');
      }

      if (saleOrder.status !== TransactionStatus.OPEN) {
        throw new ConflictException(
          `Solo se puede convertir notas en estado OPEN. Estado actual: ${saleOrder.status}`,
        );
      }

      // 2. Validate payment terms sum
      const totalTerms = dto.paymentTerms.reduce((acc, term) => acc + term.amount, 0);
      if (Math.abs(totalTerms - saleOrder.amount) > 0.01) {
        throw new BadRequestException(
          `La suma de los términos de pago (${totalTerms}) no coincide con el monto total (${saleOrder.amount})`,
        );
      }

      // 3. Generate invoice number (VTA prefix)
      const invoiceNumber = await this.generateInvoiceNumber('VTA', manager);

      // 4. Update transaction to CONFIRMED (keep type as SALE_ORDER to maintain in list)
      // Note: Keeping type as SALE_ORDER allows the converted note to remain visible
      // in the sales orders list but marked as CONFIRMED/PROCESSED
      saleOrder.status = TransactionStatus.CONFIRMED; // Mark as CONFIRMED after conversion
      saleOrder.metadata = saleOrder.metadata || {};
      saleOrder.metadata.invoiceGeneratedAt = DateTimeUtil.nowISO();
      saleOrder.metadata.invoiceNumber = invoiceNumber;
      saleOrder.metadata.isConverted = true; // Flag to indicate it's been converted to SALE

      const updatedTransaction = await manager.getRepository(Transaction).save(saleOrder);

      // 5. Create debt commitments for each payment term
      const debts: DebtCommitment[] = [];
      for (const term of dto.paymentTerms) {
        const commitment = manager.getRepository(DebtCommitment).create({
          transactionId: updatedTransaction.id,
          dueDate: new Date(term.dueDate),
          amount: term.amount,
          status: DebtStatus.PENDING,
          paymentMethod: term.paymentMethod,
          referenceNumber: term.metadata?.checkNumber,
        });
        const savedCommitment = await manager.getRepository(DebtCommitment).save(commitment);
        debts.push(savedCommitment);
      }

      // 6. Create accounting ledger entries
      const netAmount = saleOrder.metadata?.netAmount ?? saleOrder.amount / (1 + VAT_RATE);
      const taxAmount = saleOrder.metadata?.taxAmount ?? saleOrder.amount - netAmount;

      const ledgerEntries = [];

      // Credit: Sales revenue
      ledgerEntries.push(
        manager.getRepository(Ledger).create({
          accountCode: AccountCodes.SALES,
          debit: 0,
          credit: netAmount,
          transactionId: updatedTransaction.id,
          customerId: saleOrder.customerId,
          description: `Venta ${invoiceNumber}`,
        }),
      );

      // Credit: VAT payable
      ledgerEntries.push(
        manager.getRepository(Ledger).create({
          accountCode: AccountCodes.VAT_PAYABLE,
          debit: 0,
          credit: taxAmount,
          transactionId: updatedTransaction.id,
          customerId: saleOrder.customerId,
          description: `IVA Venta ${invoiceNumber}`,
        }),
      );

      // Debit: Accounts receivable (one entry per payment term)
      for (const term of dto.paymentTerms) {
        const accountCode = term.paymentMethod === 'CHECK' ? AccountCodes.CHECKS_RECEIVABLE : AccountCodes.ACCOUNTS_RECEIVABLE;
        ledgerEntries.push(
          manager.getRepository(Ledger).create({
            accountCode,
            debit: term.amount,
            credit: 0,
            transactionId: updatedTransaction.id,
            customerId: saleOrder.customerId,
            description: `Cta. Cte. ${invoiceNumber} - Vence ${term.dueDate}`,
          }),
        );
      }

      await manager.getRepository(Ledger).save(ledgerEntries);

      // 7. Update customer balance
      const customer = saleOrder.customer;
      if (customer) {
        customer.currentBalance = (customer.currentBalance ?? 0) + saleOrder.amount;
        await manager.getRepository(Customer).save(customer);
      }

      // 8. Attach invoice media if provided
      if (dto.invoiceMediaId) {
        const media = await manager.getRepository(Media).findOne({ where: { id: dto.invoiceMediaId } });
        if (media) {
          media.entityType = 'sale';
          media.entityId = updatedTransaction.id;
          media.metadata = media.metadata || {};
          media.metadata.attachedAsInvoice = true;
          media.metadata.attachedAt = DateTimeUtil.nowISO();
          await manager.getRepository(Media).save(media);
        }
      }

      // 9. Emit sale.confirmed event to trigger listeners (notifications, accounting)
      const invoiceNumberForEvent = updatedTransaction.metadata?.invoiceNumber;
      const customerName = saleOrder.customer?.person?.businessName 
        || `${saleOrder.customer?.person?.firstName || ''} ${saleOrder.customer?.person?.lastName || ''}`.trim()
        || 'Cliente';
      
      this.eventEmitter.emit('sale.confirmed', {
        userId: saleOrder.userId,
        saleId: updatedTransaction.id,
        documentNumber: invoiceNumberForEvent,
        customerName,
        amount: updatedTransaction.amount,
        originalDocumentNumber: saleOrder.documentNumber,
      });

      return updatedTransaction;
    });
  }

  /**
   * Generate VTA (Venta/Sale) invoice number
   */
  private async generateInvoiceNumber(prefix: string, manager: EntityManager): Promise<string> {
    const lastTransaction = await manager.getRepository(Transaction).createQueryBuilder('t').where('t.documentNumber LIKE :prefix', { prefix: `${prefix}-%` }).orderBy('t.createdAt', 'DESC').getOne();

    let sequence = 1;
    if (lastTransaction) {
      const lastNumber = parseInt(lastTransaction.documentNumber.split('-')[1], 10);
      sequence = lastNumber + 1;
    }

    return `${prefix}-${String(sequence).padStart(6, '0')}`;
  }
}
