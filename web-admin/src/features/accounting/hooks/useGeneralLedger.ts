'use client';

import { useQuery } from '@tanstack/react-query';
import { accountingService } from '../services/accounting.service';
import type { LedgerEntry } from '../types/accounting.types';

export function useGeneralLedger() {
  const query = useQuery<LedgerEntry[]>({
    queryKey: ['generalLedger'],
    queryFn: () => accountingService.getGeneralLedger(),
    initialData: [],
  });

  return {
    entries: query.data || [],
    ...query,
  };
}
