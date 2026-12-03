import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from './domain/account.entity';
import { JournalEntry } from './domain/journal-entry.entity';
import { InitializePlanOfAccountsService } from './application/initialize-plan-of-accounts.service';
import { CreateJournalEntryService } from './application/create-journal-entry.service';
import { ReverseEntriesService } from './application/reverse-entries.service';
import { GetAccountBalanceService } from './application/get-account-balance.service';
import { GetAllAccountsService } from './application/get-all-accounts.service';
import { GetEntryByReferenceService } from './application/get-entry-by-reference.service';
import { GetLedgerEntriesService } from './application/get-ledger-entries.service';
import { AccountRepository } from './infrastructure/account.repository';
import { JournalEntryRepository } from './infrastructure/journal-entry.repository';
import { AccountingController } from './presentation/accounting.controller';
import { TransactionModule } from '../transaction/transaction.module';
import { Ledger } from '../transaction/domain/ledger.entity';

/**
 * AccountingModule
 *
 * Feature module for accounting/double-entry bookkeeping.
 * Implements Feature-Based DDD with individual services per use case.
 *
 * Write Services (Journal Entry Management):
 * - InitializePlanOfAccountsService
 * - CreateJournalEntryService
 * - ReverseEntriesService
 *
 * Read Services (Accounting Queries):
 * - GetAccountBalanceService
 * - GetAllAccountsService
 * - GetEntryByReferenceService
 * - GetLedgerEntriesService
 */
@Module({
  imports: [TypeOrmModule.forFeature([Account, JournalEntry, Ledger]), TransactionModule],
  providers: [
    // Write use case services
    InitializePlanOfAccountsService,
    CreateJournalEntryService,
    ReverseEntriesService,
    // Read use case services
    GetAccountBalanceService,
    GetAllAccountsService,
    GetEntryByReferenceService,
    GetLedgerEntriesService,
    // Infrastructure
    AccountRepository,
    JournalEntryRepository,
  ],
  controllers: [AccountingController],
  exports: [
    // Write use case services
    InitializePlanOfAccountsService,
    CreateJournalEntryService,
    ReverseEntriesService,
    // Read use case services
    GetAccountBalanceService,
    GetAllAccountsService,
    GetEntryByReferenceService,
    GetLedgerEntriesService,
  ],
})
export class AccountingModule {}
