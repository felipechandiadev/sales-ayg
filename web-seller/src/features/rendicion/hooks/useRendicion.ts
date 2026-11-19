'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { rendicionService, type CashBalance, type CashSettlement } from '../services/rendicion.service';

export function useCashBalance() {
  const { token } = useAuth();
  return useQuery<CashBalance>({
    queryKey: ['cashBalance', token],
    queryFn: () => rendicionService.getBalance(token as string),
    enabled: !!token,
    staleTime: 1000 * 30,
  });
}

export function useMySettlements() {
  const { token } = useAuth();
  return useQuery<CashSettlement[]>({
    queryKey: ['cashSettlements', token],
    queryFn: () => rendicionService.getMine(token as string),
    enabled: !!token,
    staleTime: 1000 * 30,
  });
}

export function useCreateSettlement() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  return useMutation<CashSettlement, Error, { amount: number; notes?: string }>({
    mutationFn: (payload) => rendicionService.create(token as string, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cashBalance'] });
      queryClient.invalidateQueries({ queryKey: ['cashSettlements'] });
    },
  });
}
