'use client';

import { useQuery } from '@tanstack/react-query';
import { getChartOfAccountsAction, getAccountBalanceAction } from '../actions/chart-of-accounts.action';
import { logger } from '@/shared/utils/logger';

export function useChartOfAccounts() {
  return useQuery({
    queryKey: ['chart-of-accounts'],
    queryFn: async () => {
      logger.debug('[useChartOfAccounts] Starting fetch...');
      try {
        const result = await getChartOfAccountsAction();
        logger.debug('[useChartOfAccounts] Success! Received', result?.length || 0, 'accounts');
        return result;
      } catch (error) {
        console.error('[useChartOfAccounts] Error:', error);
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
    queryFn: () => {
      logger.debug('[useAccountBalance] Fetching balance for', accountId);
      return getAccountBalanceAction(accountId);
    },
    staleTime: 1 * 60 * 1000, // 1 minute
    retry: 2,
  });
}
