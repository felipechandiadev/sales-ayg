import { apiClient } from '@/lib/api/client';
import type { SaleNote, Sale, CreditNote } from '../types/sales.types';

export const salesService = {
  async getSaleNotes(): Promise<SaleNote[]> {
    return apiClient.get('/transactions/sale-orders');
  },
  async getSales(): Promise<Sale[]> {
    return apiClient.get('/transactions/sales');
  },
  async getCreditNotes(): Promise<CreditNote[]> {
    return apiClient.get('/transactions/credit-notes');
  },
};
