import { apiClient } from '@/lib/api/client';
import type { BankAccount } from '../types/seller-detail.types';

export const sellerBankAccountsService = {
  async updateBankAccounts(
    sellerId: string,
    accounts: BankAccount[]
  ) {
    return apiClient.patch(`/sellers/${sellerId}/bank-accounts`, {
      bankAccounts: accounts,
    });
  },
};
