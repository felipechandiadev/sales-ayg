'use client';

/**
 * usePendingCommitments Hook
 * Fetches pending commitments for a specific customer
 */

import { useQuery } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { paymentsService } from '../services/payments.service';
import type { DebtCommitment } from '../types/cobranza.types';

export function usePendingCommitments(customerId?: string) {
  const { data: session } = useSession();
  const token = session?.user?.accessToken as string;

  const { data, isLoading, error, refetch } = useQuery<DebtCommitment[]>({
    queryKey: ['pendingCommitments', customerId],
    queryFn: async () => {
      if (!customerId || !token) {
        return [];
      }
      return await paymentsService.getPendingCommitmentsByCustomer(customerId, token);
    },
    enabled: !!customerId && !!token,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  return {
    commitments: data || [],
    isLoading,
    error: error as Error | null,
    refetch,
  };
}
