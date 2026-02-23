'use client';

import { useQuery } from '@tanstack/react-query';
import { accountingService } from '../services/accounting.service';
import type { Transaction } from '../types/accounting.types';

export function useReceivedPayments() {
  const query = useQuery<Transaction[]>({
    queryKey: ['receivedPayments'],
    queryFn: () => accountingService.getReceivedPayments(),
    initialData: [],
  });

  return {
    payments: query.data || [],
    ...query,
  };
}
