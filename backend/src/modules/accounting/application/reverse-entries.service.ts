import { Injectable } from '@nestjs/common';
import { AccountRepository } from '../infrastructure/account.repository';
import { JournalEntryRepository } from '../infrastructure/journal-entry.repository';

/**
 * ReverseEntriesService
 *
 * Use case: Reverse/void accounting entries for a transaction.
 * Soft-deletes entries and updates account balances accordingly.
 * Used when transactions are cancelled or voided.
 *
 * @implements execute
 */
@Injectable()
export class ReverseEntriesService {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly journalEntryRepository: JournalEntryRepository,
  ) {}

  async execute(referenceId: string): Promise<void> {
    const entries = await this.journalEntryRepository.findByReference('SALE', referenceId);
    for (const entry of entries) {
      await this.journalEntryRepository.softDelete(entry.id);
      const account = entry.account;
      const newBalance = account.balance - (entry.debit - entry.credit);
      await this.accountRepository.updateBalance(account.id, newBalance);
    }
  }
}
