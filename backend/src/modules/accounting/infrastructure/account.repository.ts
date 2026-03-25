import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from '../domain/account.entity';

@Injectable()
export class AccountRepository extends Repository<Account> {
  constructor(
    @InjectRepository(Account)
    private readonly repo: Repository<Account>,
  ) {
    super(repo.target, repo.manager, repo.queryRunner);
  }

  async findByCode(code: string): Promise<Account | null> {
    return this.repo.findOne({ where: { code } });
  }

  async findByType(type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'): Promise<Account[]> {
    return this.repo.find({
      where: { type },
      order: { code: 'ASC' },
    });
  }

  async findActive(): Promise<Account[]> {
    return this.repo.find({
      where: { deletedAt: null as any },
      order: { code: 'ASC' },
    });
  }

  async updateBalance(id: string, newBalance: number): Promise<Account> {
    await this.repo.update(id, { balance: newBalance });
    const updated = await this.findOne({ where: { id } });
    if (!updated) throw new Error('Account not found');
    return updated;
  }
}
