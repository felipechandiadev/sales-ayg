import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LedgerRepository } from '../../transaction/infrastructure/ledger.repository';
import { Account } from '../domain/account.entity';
import { DateTimeUtil } from '@shared/utils/date-time.util';

interface LedgerEntryWithBalance {
  [key: string]: any;
  runningBalance: number;
}

interface LedgerEntriesResult {
  entries: LedgerEntryWithBalance[];
  totals: {
    totalDebit: number;
    totalCredit: number;
  };
  count: number;
}

/**
 * GetLedgerEntriesService
 *
 * Use case: Retrieve ledger entries with optional filtering by account code and date range.
 * Calculates running balance and totals for accounting reports.
 * All dates are handled in Santiago, Chile timezone.
 *
 * @implements execute
 */
@Injectable()
export class GetLedgerEntriesService {
  constructor(
    private readonly ledgerRepository: LedgerRepository,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
  ) {}

  async execute(
    accountCode?: string,
    fromDate?: Date,
    toDate?: Date,
  ): Promise<LedgerEntriesResult> {
    let entries: any[] = [];

    // Fetch entries based on filters
    if (accountCode) {
      entries = await this.ledgerRepository.findByAccount(accountCode);
    } else {
      entries = await this.ledgerRepository.findAll();
    }

    // Filter by date range if provided
    if (fromDate || toDate) {
      entries = entries.filter((entry) => {
        if (fromDate && DateTimeUtil.isBefore(entry.createdAt, fromDate)) return false;
        if (toDate && DateTimeUtil.isAfter(entry.createdAt, toDate)) return false;
        return true;
      });
    }

    // Build a map of accountCode -> accountName for enrichment
    const allAccounts = await this.accountRepo.find({ select: ['code', 'name'] });
    const accountNameMap = new Map(allAccounts.map((a) => [a.code, a.name]));

    // Calculate running balance and add to entries
    let runningBalance = 0;
    const withBalance = entries.map((entry) => {
      const amount = (entry.debit || 0) - (entry.credit || 0);
      runningBalance += amount;
      return {
        ...entry,
        accountName: accountNameMap.get(entry.accountCode) ?? null,
        runningBalance,
      };
    });

    // Calculate totals
    const totals = {
      totalDebit: entries.reduce((sum, e) => sum + (e.debit || 0), 0),
      totalCredit: entries.reduce((sum, e) => sum + (e.credit || 0), 0),
    };

    return {
      entries: withBalance,
      totals,
      count: withBalance.length,
    };
  }
}
