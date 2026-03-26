'use client';

import { useQuery } from '@tanstack/react-query';
import { getChartOfAccountsAction, getAccountBalanceAction } from '../actions/chart-of-accounts.action';

export function useChartOfAccounts() {
  return useQuery({
    queryKey: ['chart-of-accounts'],
    queryFn: async () => {
      try {
        return await getChartOfAccountsAction();
      } catch (error) {
        console.error('Error in useChartOfAccounts:', error);
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  });
}

export function useAccountBalance(accountId: string) {
  return useQuery({
    queryKey: ['account-balance', accountId],
    queryFn: () => getAccountBalanceAction(accountId),
    staleTime: 1 * 60 * 1000, // 1 minute
    retry: 2,
  });
}
