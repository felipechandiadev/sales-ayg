import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionReadService } from './transaction-read.service';
import { TransactionWriteService } from './transaction-write.service';
import { CreateSaleOrderDto } from './dto/create-sale-order.dto';
import { CreateSaleOrderWithMediaDto } from './dto/create-sale-order-with-media.dto';
import { AttachMediaToSaleOrderDto } from './dto/attach-media-to-sale-order.dto';
import { CreateSaleDto } from './dto/create-sale.dto';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VoidTransactionDto } from './dto/void-transaction.dto';
import { CreateCreditNoteDto } from './dto/create-credit-note.dto';
import { Transaction } from '../domain/transaction.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { TransactionType } from '@shared/enums/transaction.enums';
import { AttachMediaToSaleOrderService } from './attach-media-to-sale-order.service';
import { GetSaleOrderMediaService } from './get-sale-order-media.service';
import { DeleteSaleOrderMediaService } from './delete-sale-order-media.service';
import { Media } from '../../media/domain/media.entity';

/**
 * TransactionService - Main aggregator for all transaction operations
 *
 * This service acts as the primary facade for all transaction-related operations,
 * delegating to specialized read and write services. It maintains backward
 * compatibility while enabling focused use-case implementations.
 *
 * Delegators:
 * - TransactionWriteService: Handles all write operations (create, update, void)
 * - TransactionReadService: Handles all read/query operations
 *
 * Write Operations (Sales/Transactions):
 * - createSaleOrder: Create quotation/sale order
 * - createSale: Create confirmed sale with payment terms
 * - createPayment: Record customer payment
 * - voidTransaction: Reverse a transaction with accounting entries
 * - createCreditNote: Issue credit note against a sale
 * - convertQuotationToSale: Transform quotation to confirmed sale
 *
 * Read Operations:
 * - getCustomerStatement: Get ledger movements and customer balance
 * - findAll: Retrieve all transactions
 * - findByType: Filter transactions by type
 * - findOne: Get single transaction with full details
 * - getPendingDebts: Get unpaid debt commitments
 * - getPendingPaymentsSummary: Group pending debts by customer
 * - getSalesSummary: Aggregate sales totals
 * - getSalespersonCash: Get cash transactions by salesperson
 */
@Injectable()
export class TransactionService {
    constructor(
        private readonly read: TransactionReadService,
        private readonly write: TransactionWriteService,
        private readonly attachMediaService: AttachMediaToSaleOrderService,
        private readonly getMediaService: GetSaleOrderMediaService,
        private readonly deleteMediaService: DeleteSaleOrderMediaService,
        @InjectRepository(DebtCommitment)
        private readonly debtCommitmentRepo: Repository<DebtCommitment>,
    ) {}

    // ============================================================================
    // WRITE OPERATIONS - Sales & Transactions
    // ============================================================================

    /**
     * Create a sale order (quotation with NV prefix)
     * @param dto CreateSaleOrderDto with customer, amount, and payment method
     * @returns Promise<Transaction> with generated document number and type SALE_ORDER
     */
    async createSaleOrder(dto: CreateSaleOrderDto): Promise<Transaction> {
        return this.write.createSaleOrder(dto);
    }

    /**
     * Create a confirmed sale with payment terms and accounting entries
     * Validates that payment terms sum equals total amount
     * Creates accounting ledger entries for SALES, VAT_PAYABLE, and ACCOUNTS_RECEIVABLE
     * @param dto CreateSaleDto with customer, amount, and payment terms array
     * @returns Promise<Transaction> with type SALE and PENDING status
     */
    async createSale(dto: CreateSaleDto): Promise<Transaction> {
        return this.write.createSale(dto);
    }

    /**
     * Record a customer payment against a debt commitment
     * Updates debt commitment status to PAID
     * Creates ledger entries based on payment method (cash, transfer, check)
     * Reduces customer current balance
     * @param dto CreatePaymentDto with debt commitment ID, amount, and method
     * @returns Promise<Transaction> with type CUSTOMER_PAYMENT and status PAID
     */
    async createPayment(dto: CreatePaymentDto): Promise<Transaction> {
        return this.write.createPayment(dto);
    }

    /**
     * Void/reverse a transaction with full accounting reversal
     * Marks transaction as voided, updates related debt commitments
     * Creates reverse ledger entries (debit/credit swapped)
     * @param dto VoidTransactionDto with transaction ID and reason
     * @returns Promise<Transaction> with type VOID_ADJUSTMENT
     */
    async voidTransaction(dto: VoidTransactionDto): Promise<Transaction> {
        return this.write.voidTransaction(dto);
    }

    /**
     * Issue a credit note against a sale
     * Validates that credit note amount doesn't exceed original sale
     * Applies tax calculation using VAT_RATE
     * Reduces customer current balance
     * @param dto CreateCreditNoteDto with original transaction ID and amount
     * @returns Promise<Transaction> with type CREDIT_NOTE and status PAID
     */
    async createCreditNote(dto: CreateCreditNoteDto): Promise<Transaction> {
        return this.write.createCreditNote(dto);
    }

    /**
     * Convert a quotation/sale order to a confirmed sale
     * Changes status to CONFIRMED, generates new VTA document number
     * Creates debt commitments based on payment terms
     * Creates accounting ledger entries

    // ============================================================================
    // READ OPERATIONS - Queries & Reports
    // ============================================================================

    /**
     * Get customer statement with ledger movements and running balance
     * @param customerId ID of the customer
     * @returns Promise with customer info, balance, and movements array
     */
    async getCustomerStatement(customerId: string) {
        return this.read.getCustomerStatement(customerId);
    }

    // ============================================================================
    // DEBUG OPERATIONS
    // ============================================================================

    /**
     * DEBUG: Get ALL DebtCommitments without filtering
     * Used to diagnose if debt commitments are being created properly
     */
    async debugGetAllDebtCommitments() {
        return this.debtCommitmentRepo.find({
            relations: ['transaction', 'transaction.customer', 'transaction.customer.person', 'transaction.user'],
            order: { createdAt: 'DESC' },
        });
    }

    /**
     * Retrieve all transactions with customer and user relations
     * @returns Promise<Transaction[]> ordered by creation date descending
     */
    async findAll(): Promise<Transaction[]> {
        return this.read.findAll();
    }

    /**
     * Find transactions filtered by type (SALE, PAYMENT, CREDIT_NOTE, etc.)
     * Optionally filter by userId (vendedor)
     * @param type TransactionType enum value
     * @param userId Optional user ID to filter by seller
     * @returns Promise<Transaction[]> of matching transactions
     */
    async findByType(type: TransactionType, userId?: string): Promise<Transaction[]> {
        return this.read.findByType(type, userId);
    }

    /**
     * Get single transaction with full details
     * Includes customer, user, debt commitments, and ledger entries
     * Enriches metadata items with product unit information
     * @param id Transaction ID
     * @returns Promise<Transaction> with complete relations
     */
    async findOne(id: string): Promise<Transaction> {
        return this.read.findOne(id);
    }

    /**
     * Get all pending debt commitments for a customer
     * @param customerId Optional filter by customer
     * @returns Promise<DebtCommitment[]> ordered by due date
     */
    async getPendingDebts(customerId?: string) {
        return this.read.getPendingDebts(customerId);
    }

    /**
     * Get pending payments summary grouped by customer
     * Shows total pending amount and next due date per customer
     * @returns Promise with array of customer debt summaries
     */
    async getPendingPaymentsSummary() {
        return this.read.getPendingPaymentsSummary();
    }

    /**
     * Get sales summary aggregated by date
     * @param byDate Date from which to include sales
     * @param userId Optional salesperson filter
     * @returns Promise with array of {date, total} objects
     */
    async getSalesSummary(byDate: Date, userId?: string) {
        return this.read.getSalesSummary(byDate, userId);
    }

    /**
     * Get cash transactions by salesperson
     * Returns sales and payments processed in cash
     * @returns Promise with array of {id, vendor, amount, date, status}
     */
    async getSalespersonCash() {
        return this.read.getSalespersonCash();
    }

    // ============================================================================
    // MEDIA OPERATIONS - Attachments & Files
    // ============================================================================

    /**
     * Get all media attached to a sale order (images & PDFs only)
     * @param saleOrderId ID of the sale order
     * @returns Promise<Media[]> array of attached media
     */
    async getSaleOrderMedia(saleOrderId: string): Promise<Media[]> {
        return this.getMediaService.execute(saleOrderId);
    }

    /**
     * Attach media to a sale order
     * @param dto AttachMediaToSaleOrderDto with mediaId and saleOrderId
     * @returns Promise<Media[]> updated list of attached media
     */
    async attachMediaToSaleOrder(
        dto: AttachMediaToSaleOrderDto,
    ): Promise<Media[]> {
        return this.attachMediaService.execute(dto);
    }

    /**
     * Delete/remove media from a sale order
     * @param mediaId ID of the media to delete
     * @returns Promise<void>
     */
    async deleteSaleOrderMedia(mediaId: string): Promise<void> {
        return this.deleteMediaService.execute(mediaId);
    }
}
