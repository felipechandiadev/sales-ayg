import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository , IsNull, FindOneOptions } from 'typeorm';
import { Account } from '../domain/account.entity';

@Injectable()
export class AccountRepository {
  constructor(
    @InjectRepository(Account)
    private readonly repo: Repository<Account>,
  ) {}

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
      where: { deletedAt: IsNull() },
      order: { code: 'ASC' },
    });
  }

  create(account: Partial<Account>): Account {
    return this.repo.create(account);
  }

  async save(account: Account): Promise<Account> {
    return this.repo.save(account);
  }

  async updateBalance(id: string, newBalance: number): Promise<Account> {
    await this.repo.update(id, { balance: newBalance });
    const updated = await this.repo.findOne({ where: { id } });
    if (!updated) throw new Error('Account not found');
    return updated;
  }

  async findOne(options: FindOneOptions<Account>): Promise<Account | null> {
    return this.repo.findOne(options);
  }
}
