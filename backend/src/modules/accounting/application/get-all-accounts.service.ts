import { Injectable } from '@nestjs/common';
import { AccountRepository } from '../infrastructure/account.repository';
import { Account } from '../domain/account.entity';

/**
 * GetAllAccountsService
 *
 * Use case: Retrieve all active accounts in the chart of accounts.
 * Returns complete list of accounting accounts for reports and analysis.
 *
 * @implements execute
 */
@Injectable()
export class GetAllAccountsService {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(): Promise<Account[]> {
    return this.accountRepository.findActive();
  }
}
