import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { AccountRepository } from '../infrastructure/account.repository';
import { JournalEntryRepository } from '../infrastructure/journal-entry.repository';
import { CreateJournalEntryDto } from './dto/create-journal-entry.dto';
import { JournalEntry } from '../domain/journal-entry.entity';

/**
 * CreateJournalEntryService
 *
 * Use case: Create a single journal entry with double-entry bookkeeping validation.
 * Validates that debits equal credits, updates account balance.
 *
 * @implements execute
 */
@Injectable()
export class CreateJournalEntryService {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly journalEntryRepository: JournalEntryRepository,
  ) {}

  async execute(dto: CreateJournalEntryDto): Promise<JournalEntry> {
    if (dto.debit !== dto.credit) {
      throw new BadRequestException('Débitos y Créditos deben ser iguales');
    }

    const account = await this.accountRepository.findOne({
      where: { id: dto.accountId },
    });
    if (!account) throw new NotFoundException('Account not found');

    const entry = this.journalEntryRepository.create({
      ...dto,
      account,
    });
    const saved = await this.journalEntryRepository.save(entry);

    const newBalance = account.balance + (dto.debit - dto.credit);
    await this.accountRepository.updateBalance(account.id, newBalance);

    return saved;
  }
}
