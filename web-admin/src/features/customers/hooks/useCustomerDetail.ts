'use client';

import { useQuery } from '@tanstack/react-query';
import { getCustomerAction } from '../actions/getCustomer.action';
import type { CustomerDetail } from '../types/customer-detail.types';

export function useCustomerDetail(customerId: string | null) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['customerDetail', customerId],
    queryFn: async () => {
      if (!customerId) return null;
      
      // Call Server Action which communicates with backend at http://localhost:3021
      return getCustomerAction(customerId);
    },
    enabled: !!customerId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  return {
    customer: data || null,
    isLoading,
    error,
  };
}
