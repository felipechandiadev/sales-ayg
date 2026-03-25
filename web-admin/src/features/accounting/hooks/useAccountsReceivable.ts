'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { accountingService } from '../services/accounting.service';
import type { LedgerEntry } from '../types/accounting.types';

export function useAccountsReceivable() {
  const { token } = useAuth();

  const query = useQuery<LedgerEntry[]>({
    queryKey: ['accountsReceivable', token],
    queryFn: () => accountingService.getAccountsReceivable(token || undefined),
    initialData: [],
    enabled: !!token,
  });

  return {
    entries: query.data || [],
    ...query,
  };
}
