'use client';

import { useQuery } from '@tanstack/react-query';
import { getCustomerSummaryAction } from '../actions/getCustomerSummary.action';

export function useCustomerSummary(customerId: string | null) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['customerSummary', customerId],
    queryFn: () => getCustomerSummaryAction(customerId as string),
    enabled: !!customerId,
    staleTime: 60 * 1000,
  });

  return { summary: data ?? null, isLoading, error: error as Error | null };
}
