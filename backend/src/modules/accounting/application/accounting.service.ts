import { Injectable } from '@nestjs/common';
import { AccountingWriteService } from './accounting-write.service';
import { AccountingReadService } from './accounting-read.service';
import { CreateJournalEntryDto } from './dto/create-journal-entry.dto';
import { Account } from '../domain/account.entity';
import { JournalEntry } from '../domain/journal-entry.entity';

/**
 * AccountingService - Main aggregator for all accounting operations
 *
 * This service acts as the primary facade for all accounting-related operations,
 * delegating to specialized read and write services. It maintains backward
 * compatibility while enabling focused use-case implementations.
 *
 * Delegators:
 * - AccountingWriteService: Handles all write operations (create, reverse)
 * - AccountingReadService: Handles all read/query operations
 *
 * Write Operations (Journal Entry Management):
 * - initializePlanOfAccounts: Create default chart of accounts
 * - createJournalEntry: Create individual journal entry
 * - createSaleEntries: Create entries for sale transaction (3 entries)
 * - createPaymentEntries: Create entries for payment (2 entries)
 * - reverseEntries: Reverse/void entries for a transaction
 *
 * Read Operations (Accounting Queries):
 * - getAccountBalance: Get current balance of an account
 * - getAllAccounts: Get all active accounts in chart
 * - getEntryByReference: Get entries by transaction reference
 * - getLedgerEntries: Get ledger movements with filtersand running balance
 */
@Injectable()
export class AccountingService {
  constructor(
    private readonly writeService: AccountingWriteService,
    private readonly readService: AccountingReadService,
  ) {}

  // ============================================================================
  // WRITE OPERATIONS - Journal Entry Management
  // ============================================================================

  /**
   * Initialize the chart of accounts with standard accounting structure
   * Creates ASSET, LIABILITY, EQUITY, REVENUE, and EXPENSE accounts
   * @returns Promise<Account[]> with created accounts
   */
  async initializePlanOfAccounts(): Promise<Account[]> {
    return this.writeService.initializePlanOfAccounts();
  }

  /**
   * Create a single journal entry with double-entry bookkeeping validation
   * Validates that debits equal credits, updates account balance
   * @param dto CreateJournalEntryDto with account, debit/credit amounts, description
   * @returns Promise<JournalEntry> with created entry
   */
  async createJournalEntry(dto: CreateJournalEntryDto): Promise<JournalEntry> {
    return this.writeService.createJournalEntry(dto);
  }

  /**
   * Create accounting entries for a sale transaction
   * Generates three entries: AR debit, Revenue credit, IVA credit
   * @param saleId ID of the sale transaction
   * @param customerId ID of the customer
   * @param amount Sale amount (without IVA)
   * @param ivaAmount IVA amount (19%)
   * @returns Promise<JournalEntry[]> with three created entries
   */
  async createSaleEntries(
    saleId: string,
    customerId: string,
    amount: number,
    ivaAmount: number,
  ): Promise<JournalEntry[]> {
    return this.writeService.createSaleEntries(saleId, customerId, amount, ivaAmount);
  }

  /**
   * Create accounting entries for a customer payment
   * Generates two entries: Cash debit, AR credit
   * @param paymentId ID of the payment transaction
   * @param customerId ID of the customer making payment
   * @param amount Payment amount
   * @returns Promise<JournalEntry[]> with two created entries
   */
  async createPaymentEntries(paymentId: string, customerId: string, amount: number): Promise<JournalEntry[]> {
    return this.writeService.createPaymentEntries(paymentId, customerId, amount);
  }

  /**
   * Reverse/void accounting entries for a transaction
   * Soft-deletes entries and reverses account balance changes
   * @param referenceId ID of the transaction to reverse
   * @returns Promise<void>
   */
  async reverseEntries(referenceId: string): Promise<void> {
    return this.writeService.reverseEntries(referenceId);
  }

  // ============================================================================
  // READ OPERATIONS - Accounting Queries & Reports
  // ============================================================================

  /**
   * Get the current balance of a specific account
   * @param accountId ID of the account
   * @returns Promise<number> with current balance
   */
  async getAccountBalance(accountId: string): Promise<number> {
    return this.readService.getAccountBalance(accountId);
  }

  /**
   * Get all active accounts in the chart of accounts
   * @returns Promise<Account[]> with all active accounts
   */
  async getAllAccounts(): Promise<Account[]> {
    return this.readService.getAllAccounts();
  }

  /**
   * Get journal entries associated with a specific transaction reference
   * @param referenceType Type of reference (SALE, PAYMENT, etc.)
   * @param referenceId ID of the transaction
   * @returns Promise<JournalEntry[]> with matching entries
   */
  async getEntryByReference(referenceType: string, referenceId: string): Promise<JournalEntry[]> {
    return this.readService.getEntryByReference(referenceType, referenceId);
  }

  /**
   * Get ledger entries with optional filtering by account and date range
   * Calculates running balance and totals for reporting
   * @param accountCode Optional account code to filter by
   * @param fromDate Optional start date for filtering
   * @param toDate Optional end date for filtering
   * @returns Promise with entries array, totals, and count
   */
  async getLedgerEntries(accountCode?: string, fromDate?: Date, toDate?: Date): Promise<any> {
    return this.readService.getLedgerEntries(accountCode, fromDate, toDate);
  }
}
