import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JournalEntry } from '../domain/journal-entry.entity';

@Injectable()
export class JournalEntryRepository {
  constructor(
    @InjectRepository(JournalEntry)
    private readonly repo: Repository<JournalEntry>,
  ) {}

  async findByReference(
    referenceType: string,
    referenceId: string,
  ): Promise<JournalEntry[]> {
    return this.repo.find({
      where: { referenceType, referenceId },
      relations: ['account'],
      order: { createdAt: 'DESC' },
    });
  }

  async findAllEntries(): Promise<JournalEntry[]> {
    return this.repo.find({
      relations: ['account'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByAccount(accountId: string): Promise<JournalEntry[]> {
    return this.repo.find({
      where: { account: { id: accountId } },
      order: { createdAt: 'DESC' },
    });
  }

  create(entry: Partial<JournalEntry>): JournalEntry {
    return this.repo.create(entry);
  }

  async save(entry: JournalEntry): Promise<JournalEntry> {
    return this.repo.save(entry);
  }

  async softDelete(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }
}
