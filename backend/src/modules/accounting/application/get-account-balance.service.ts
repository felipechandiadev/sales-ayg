import { Injectable } from '@nestjs/common';
import { AccountRepository } from '../infrastructure/account.repository';

/**
 * GetAccountBalanceService
 *
 * Use case: Retrieve the current balance of an account.
 * Returns the account's current balance from the repository.
 *
 * @implements execute
 */
@Injectable()
export class GetAccountBalanceService {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(accountId: string): Promise<number> {
    const account = await this.accountRepository.findOne({ where: { id: accountId } });
    return account?.balance || 0;
  }
}
