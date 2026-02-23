import { apiClient } from '@/lib/api/client';
import type {
  LedgerEntry,
  Transaction,
  AccountMovement,
} from '../types/accounting.types';

export const accountingService = {
  async getAccountsReceivable(): Promise<LedgerEntry[]> {
    // placeholder: backend endpoint to fetch accounts receivable
    return apiClient.get('/transactions/accounts-receivable');
  },

  async getReceivedPayments(): Promise<Transaction[]> {
    return apiClient.get('/transactions/received-payments');
  },

  async getGeneralLedger(): Promise<LedgerEntry[]> {
    return apiClient.get('/transactions/ledger');
  },

  async getBankTransactions(): Promise<LedgerEntry[]> {
    return apiClient.get('/transactions/bank');
  },

  async getSalespersonCash(): Promise<AccountMovement[]> {
    return apiClient.get('/transactions/salesperson-cash');
  },
};
