'use client';

import { useQuery } from '@tanstack/react-query';
import { accountingService } from '../services/accounting.service';
import type { LedgerEntry } from '../types/accounting.types';

export function useAccountsReceivable() {
  const query = useQuery<LedgerEntry[]>({
    queryKey: ['accountsReceivable'],
    queryFn: () => accountingService.getAccountsReceivable(),
    initialData: [],
  });

  return {
    entries: query.data || [],
    ...query,
  };
}
