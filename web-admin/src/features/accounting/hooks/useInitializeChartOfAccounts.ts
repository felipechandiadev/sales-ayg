'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { initializeChartOfAccountsAction } from '../actions/initialize-accounts.action';

export function useInitializeChartOfAccounts() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => initializeChartOfAccountsAction(),
    onSuccess: () => {
      // Revalidate the chart of accounts query
      queryClient.invalidateQueries({ queryKey: ['chart-of-accounts'] });
    },
    onError: (error) => {
      console.error('Failed to initialize chart of accounts:', error);
    },
  });
}
