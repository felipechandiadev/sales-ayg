'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { accountingService } from '../services/accounting.service';
import type { Transaction } from '../types/accounting.types';

export function useReceivedPayments() {
  const { token } = useAuth();

  const query = useQuery<Transaction[]>({
    queryKey: ['receivedPayments', token],
    queryFn: () => accountingService.getReceivedPayments(token || undefined),
    initialData: [],
    enabled: !!token,
  });

  return {
    payments: query.data || [],
    ...query,
  };
}
