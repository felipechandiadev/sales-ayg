import { Injectable } from '@nestjs/common';
import { CreateJournalEntryDto } from './dto/create-journal-entry.dto';
import { Account } from '../domain/account.entity';
import { JournalEntry } from '../domain/journal-entry.entity';
import { InitializePlanOfAccountsService } from './initialize-plan-of-accounts.service';
import { CreateJournalEntryService } from './create-journal-entry.service';
import { CreateSaleEntriesService } from './create-sale-entries.service';
import { CreatePaymentEntriesService } from './create-payment-entries.service';
import { ReverseEntriesService } from './reverse-entries.service';

/**
 * AccountingWriteService - Delegator for all write operations on accounting
 *
 * This service acts as a facade that delegates to individual use-case services.
 * Following the Single Responsibility Principle, each method delegates to a
 * specialized service implementing that specific use case.
 *
 * Use case services:
 * - InitializePlanOfAccountsService: Initialize default chart of accounts
 * - CreateJournalEntryService: Create individual journal entry
 * - CreateSaleEntriesService: Create accounting entries for sales
 * - CreatePaymentEntriesService: Create accounting entries for payments
 * - ReverseEntriesService: Reverse/void accounting entries
 */
@Injectable()
export class AccountingWriteService {
  constructor(
    private readonly initializePlanOfAccountsService: InitializePlanOfAccountsService,
    private readonly createJournalEntryService: CreateJournalEntryService,
    private readonly createSaleEntriesService: CreateSaleEntriesService,
    private readonly createPaymentEntriesService: CreatePaymentEntriesService,
    private readonly reverseEntriesService: ReverseEntriesService,
  ) {}

  async initializePlanOfAccounts(): Promise<Account[]> {
    return this.initializePlanOfAccountsService.execute();
  }

  async createJournalEntry(dto: CreateJournalEntryDto): Promise<JournalEntry> {
    return this.createJournalEntryService.execute(dto);
  }

  async createSaleEntries(
    saleId: string,
    customerId: string,
    amount: number,
    ivaAmount: number,
  ): Promise<JournalEntry[]> {
    return this.createSaleEntriesService.execute(saleId, customerId, amount, ivaAmount);
  }

  async createPaymentEntries(
    paymentId: string,
    customerId: string,
    amount: number,
  ): Promise<JournalEntry[]> {
    return this.createPaymentEntriesService.execute(paymentId, customerId, amount);
  }

  async reverseEntries(referenceId: string): Promise<void> {
    return this.reverseEntriesService.execute(referenceId);
  }
}
