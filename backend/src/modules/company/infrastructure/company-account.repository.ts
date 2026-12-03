import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository, FindOneOptions, FindManyOptions } from 'typeorm';
import { CompanyAccount } from '../domain/company-account.entity';

@Injectable()
export class CompanyAccountRepository {
  constructor(
    @InjectRepository(CompanyAccount)
    private readonly repo: Repository<CompanyAccount>,
  ) {}

  /**
   * Find all accounts for a specific company (excluding soft-deleted)
   */
  async findByCompanyId(companyId: string): Promise<CompanyAccount[]> {
    return this.repo.find({
      where: {
        companyId,
        deletedAt: IsNull(),
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  /**
   * Find a single account by id and companyId (excluding soft-deleted)
   */
  async findByIdAndCompany(
    accountId: string,
    companyId: string
  ): Promise<CompanyAccount | null> {
    return this.repo.findOne({
      where: {
        id: accountId,
        companyId,
        deletedAt: IsNull(),
      },
    });
  }

  /**
   * Find active accounts for a company
   */
  async findActiveByCompanyId(companyId: string): Promise<CompanyAccount[]> {
    return this.repo.find({
      where: {
        companyId,
        isActive: true,
        deletedAt: IsNull(),
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  /**
   * Check if account number already exists for a company
   */
  async existsByAccountNumber(
    accountNumber: string,
    companyId: string,
    excludeAccountId?: string
  ): Promise<boolean> {
    const query = this.repo.createQueryBuilder('ca')
      .where('ca.accountNumber = :accountNumber', { accountNumber })
      .andWhere('ca.companyId = :companyId', { companyId })
      .andWhere('ca.deletedAt IS NULL');

    if (excludeAccountId) {
      query.andWhere('ca.id != :excludeAccountId', { excludeAccountId });
    }

    const count = await query.getCount();
    return count > 0;
  }

  create(account: Partial<CompanyAccount>): CompanyAccount {
    return this.repo.create(account);
  }

  async save(account: CompanyAccount): Promise<CompanyAccount> {
    return this.repo.save(account);
  }

  async findOne(options: FindOneOptions<CompanyAccount>): Promise<CompanyAccount | null> {
    return this.repo.findOne(options);
  }

  async find(options: FindManyOptions<CompanyAccount>): Promise<CompanyAccount[]> {
    return this.repo.find(options);
  }
}
