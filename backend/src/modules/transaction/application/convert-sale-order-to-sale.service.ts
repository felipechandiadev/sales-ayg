import { adjustCustomerBalance, lockRowById } from './row-locks';
import { Logger, Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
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
import { DocumentNumberService } from './document-number.service';

const logger = new Logger('ConvertSaleOrderToSaleService');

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
    private readonly documentNumbers: DocumentNumberService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Execute the conversion from SALE_ORDER to SALE
   */
  async execute(dto: ConvertSaleOrderToSaleDto, userId?: string): Promise<Transaction> {
    return await this.dataSource.transaction(async (manager): Promise<Transaction> => {
      // 1. Find and validate the sale order
      // Two simultaneous conversions of the same note must not create two sales.
      await lockRowById(manager, Transaction, dto.saleOrderId);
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
      const invoiceNumber = await this.documentNumbers.next('VTA', manager);
      
      // 4. Invoice folio comes from the user (validated by the DTO). It must be unique among sales.
      const invoiceFolio = dto.invoiceFolio.trim().toUpperCase();
      const folioTaken = await manager.getRepository(Transaction).exist({
        where: { invoiceFolio, type: TransactionType.SALE },
      });
      if (folioTaken) {
        throw new ConflictException(`El folio de factura ${invoiceFolio} ya fue utilizado`);
      }

      // 5. Create NEW SALE transaction (not updating the original SALE_ORDER)
      // This creates a separate SALE transaction linked to the original note
      const newSaleData = {
        type: TransactionType.SALE,
        status: TransactionStatus.CONFIRMED,
        customerId: saleOrder.customerId,
        userId: saleOrder.userId,
        amount: saleOrder.amount,
        documentNumber: invoiceNumber,
        invoiceFolio: invoiceFolio.toString(),
        relatedTransactionId: saleOrder.id, // Link to original note
        metadata: {
          ...saleOrder.metadata,
          invoiceGeneratedAt: DateTimeUtil.nowISO(),
          invoiceNumber,
          invoiceFolio: invoiceFolio.toString(),
          originalNoteId: saleOrder.id,
          originalNoteNumber: saleOrder.documentNumber,
          netAmount: saleOrder.metadata?.netAmount,
          taxAmount: saleOrder.metadata?.taxAmount,
        },
      } as const;
      const newSale = manager.getRepository(Transaction).create(newSaleData);

      const newSaleTransaction = await manager.getRepository(Transaction).save(newSale) as any as Transaction;

      // 5. Mark original SALE_ORDER as processed (update status but keep type)
      saleOrder.status = TransactionStatus.CONFIRMED;
      saleOrder.relatedTransactionId = newSaleTransaction.id; // Associate with new SALE
      saleOrder.metadata = saleOrder.metadata || {};
      saleOrder.metadata.invoiceGeneratedAt = DateTimeUtil.nowISO();
      saleOrder.metadata.invoiceNumber = invoiceNumber;
      await manager.getRepository(Transaction).save(saleOrder);

      // 6. Create debt commitments for each payment term (linked to SALE, not SALE_ORDER)
      const debts: DebtCommitment[] = [];
      logger.log('[ConvertSaleOrderToSaleService] Creating debt commitments', {
        paymentTermsCount: dto.paymentTerms.length,
        newSaleTransactionId: newSaleTransaction.id,
      });

      for (const term of dto.paymentTerms) {
        const commitment = manager.getRepository(DebtCommitment).create({
          transactionId: newSaleTransaction.id, // Link to new SALE transaction
          documentNumber: await this.documentNumbers.next('CP', manager, DebtCommitment),
          dueDate: new Date(term.dueDate),
          amount: term.amount,
          status: DebtStatus.PENDING,
          // paymentMethod is set when payment is received, not at commitment creation
          referenceNumber: term.metadata?.checkNumber,
        });
        const savedCommitment = await manager.getRepository(DebtCommitment).save(commitment);
        logger.log('[ConvertSaleOrderToSaleService] Created debt commitment', {
          commitmentId: savedCommitment.id,
          transactionId: savedCommitment.transactionId,
          amount: savedCommitment.amount,
          status: savedCommitment.status,
          documentNumber: savedCommitment.documentNumber,
        });
        debts.push(savedCommitment);
      }

      logger.log('[ConvertSaleOrderToSaleService] Total debt commitments created:', debts.length);

      // 7. Create accounting ledger entries (linked to new SALE)
      const netAmount = newSaleTransaction.metadata?.netAmount ?? Math.round(newSaleTransaction.amount / (1 + VAT_RATE));
      const taxAmount = newSaleTransaction.metadata?.taxAmount ?? newSaleTransaction.amount - netAmount;

      const ledgerEntries = [];

      // Credit: Sales revenue
      ledgerEntries.push(
        manager.getRepository(Ledger).create({
          accountCode: AccountCodes.SALES,
          debit: 0,
          credit: netAmount,
          transactionId: newSaleTransaction.id,
          customerId: newSaleTransaction.customerId,
          description: `Venta ${invoiceNumber}`,
        }),
      );

      // Credit: VAT payable
      ledgerEntries.push(
        manager.getRepository(Ledger).create({
          accountCode: AccountCodes.VAT_PAYABLE,
          debit: 0,
          credit: taxAmount,
          transactionId: newSaleTransaction.id,
          customerId: newSaleTransaction.customerId,
          description: `IVA Venta ${invoiceNumber}`,
        }),
      );

      // Debit: Accounts receivable (one entry per payment term)
      for (const term of dto.paymentTerms) {
        // All payment terms use ACCOUNTS_RECEIVABLE
        // Payment method is determined when payment is actually received
        ledgerEntries.push(
          manager.getRepository(Ledger).create({
            accountCode: AccountCodes.ACCOUNTS_RECEIVABLE,
            debit: term.amount,
            credit: 0,
            transactionId: newSaleTransaction.id,
            customerId: newSaleTransaction.customerId,
            description: `Cta. Cte. ${invoiceNumber} - Vence ${term.dueDate}`,
          }),
        );
      }

      await manager.getRepository(Ledger).save(ledgerEntries);

      // 8. Update customer balance
      if (saleOrder.customerId) {
        await adjustCustomerBalance(manager, saleOrder.customerId, saleOrder.amount);
      }

      // 10. Attach invoice media if provided
      if (dto.invoiceMediaId) {
        const media = await manager.getRepository(Media).findOne({ where: { id: dto.invoiceMediaId } });
        if (media) {
          media.entityType = 'sale';
          media.entityId = newSaleTransaction.id;
          media.metadata = media.metadata || {};
          media.metadata.attachedAsInvoice = true;
          media.metadata.attachedAt = DateTimeUtil.nowISO();
          await manager.getRepository(Media).save(media);
        }
      }

      // 11. Emit sale.confirmed event to trigger listeners (notifications, accounting)
      const invoiceNumberForEvent = newSaleTransaction.metadata?.invoiceNumber;
      const customerName = saleOrder.customer?.person?.businessName 
        || `${saleOrder.customer?.person?.firstName || ''} ${saleOrder.customer?.person?.lastName || ''}`.trim()
        || 'Cliente';
      
      this.eventEmitter.emit('sale.confirmed', {
        userId: saleOrder.userId,
        saleId: newSaleTransaction.id,
        documentNumber: invoiceNumberForEvent,
        customerName,
        amount: newSaleTransaction.amount,
        originalDocumentNumber: saleOrder.documentNumber,
      });

      return newSaleTransaction;
    });
  }

}
