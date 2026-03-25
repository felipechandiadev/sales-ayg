import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JournalEntry } from '../domain/journal-entry.entity';

@Injectable()
export class JournalEntryRepository extends Repository<JournalEntry> {
  constructor(
    @InjectRepository(JournalEntry)
    private readonly repo: Repository<JournalEntry>,
  ) {
    super(repo.target, repo.manager, repo.queryRunner);
  }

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
}
