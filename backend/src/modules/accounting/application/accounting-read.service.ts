import { Injectable } from '@nestjs/common';
import { Account } from '../domain/account.entity';
import { JournalEntry } from '../domain/journal-entry.entity';
import { GetAccountBalanceService } from './get-account-balance.service';
import { GetAllAccountsService } from './get-all-accounts.service';
import { GetEntryByReferenceService } from './get-entry-by-reference.service';
import { GetLedgerEntriesService } from './get-ledger-entries.service';

/**
 * AccountingReadService - Delegator for all read operations on accounting
 *
 * This service acts as a facade that delegates to individual read use-case services.
 * Following the Single Responsibility Principle, each method delegates to a
 * specialized service implementing that specific use case.
 *
 * Use case services:
 * - GetAccountBalanceService: Get balance of a specific account
 * - GetAllAccountsService: Get all active accounts
 * - GetEntryByReferenceService: Get entries by transaction reference
 * - GetLedgerEntriesService: Get ledger entries with filtering and running balance
 */
@Injectable()
export class AccountingReadService {
  constructor(
    private readonly getAccountBalanceService: GetAccountBalanceService,
    private readonly getAllAccountsService: GetAllAccountsService,
    private readonly getEntryByReferenceService: GetEntryByReferenceService,
    private readonly getLedgerEntriesService: GetLedgerEntriesService,
  ) {}

  async getAccountBalance(accountId: string): Promise<number> {
    return this.getAccountBalanceService.execute(accountId);
  }

  async getAllAccounts(): Promise<Account[]> {
    return this.getAllAccountsService.execute();
  }

  async getEntryByReference(referenceType: string, referenceId: string): Promise<JournalEntry[]> {
    return this.getEntryByReferenceService.execute(referenceType, referenceId);
  }

  async getLedgerEntries(accountCode?: string, fromDate?: Date, toDate?: Date) {
    return this.getLedgerEntriesService.execute(accountCode, fromDate, toDate);
  }
}
