'use client';

import { useQuery } from '@tanstack/react-query';
import { accountingService } from '../services/accounting.service';
import type { LedgerEntry } from '../types/accounting.types';

export function useBankTransactions() {
  const query = useQuery<LedgerEntry[]>({
    queryKey: ['bankTransactions'],
    queryFn: () => accountingService.getBankTransactions(),
    initialData: [],
  });

  return {
    entries: query.data || [],
    ...query,
  };
}
