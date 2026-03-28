import { Injectable } from '@nestjs/common';
import { JournalEntryRepository } from '../infrastructure/journal-entry.repository';
import { JournalEntry } from '../domain/journal-entry.entity';

/**
 * GetEntryByReferenceService
 *
 * Use case: Retrieve journal entries associated with a specific transaction reference.
 * Returns all entries created for a particular sale, payment, or other transaction.
 *
 * @implements execute
 */
@Injectable()
export class GetEntryByReferenceService {
  constructor(private readonly journalEntryRepository: JournalEntryRepository) {}

  async execute(referenceType: string, referenceId: string): Promise<JournalEntry[]> {
    return this.journalEntryRepository.findByReference(referenceType, referenceId);
  }
}
