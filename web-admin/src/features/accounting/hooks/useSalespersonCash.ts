'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { accountingService } from '../services/accounting.service';
import type { AccountMovement } from '../types/accounting.types';

export function useSalespersonCash() {
  const { token } = useAuth();

  const query = useQuery<AccountMovement[]>({
    queryKey: ['salespersonCash', token],
    queryFn: () => accountingService.getSalespersonCash(token || undefined),
    initialData: [],
    enabled: !!token,
  });

  return {
    movements: Array.isArray(query.data) ? query.data : [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
