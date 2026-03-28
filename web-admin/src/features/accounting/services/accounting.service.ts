import { apiClient } from '@/lib/api/client';
import type {
  LedgerEntry,
  Transaction,
  AccountMovement,
} from '../types/accounting.types';
import type { Account } from '../types/account.types';

export const accountingService = {
  async getAccountsReceivable(token?: string): Promise<LedgerEntry[]> {
    // placeholder: backend endpoint to fetch accounts receivable
    return apiClient.get('/transactions/accounts-receivable', token);
  },

  async getReceivedPayments(token?: string): Promise<Transaction[]> {
    return apiClient.get('/transactions/received-payments', token);
  },

  async getGeneralLedger(token?: string): Promise<LedgerEntry[]> {
    return apiClient.get('/transactions/ledger', token);
  },

  async getBankTransactions(token?: string): Promise<LedgerEntry[]> {
    return apiClient.get('/transactions/bank', token);
  },

  async getSalespersonCash(token?: string): Promise<AccountMovement[]> {
    const response = await apiClient.get<{ data: AccountMovement[]; timestamp: string }>('/transactions/salesperson-cash', token);
    return response?.data || [];
  },

  async getChartOfAccounts(): Promise<Account[]> {
    return apiClient.get('/accounting/accounts');
  },

  async initializeChartOfAccounts(): Promise<Account[]> {
    return apiClient.post('/accounting/init', {});
  },

  async getAccountBalance(accountId: string): Promise<{ accountId: string; balance: number }> {
    return apiClient.get(`/accounting/accounts/${accountId}/balance`);
  },
};
