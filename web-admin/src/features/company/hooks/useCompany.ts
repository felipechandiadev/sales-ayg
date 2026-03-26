'use client';

import { useQuery } from '@tanstack/react-query';
import { getCompanyAction } from '../actions/company.action';
import type { Company } from '../types/company.types';

export function useCompany() {
  const { data, isLoading, error, isError } = useQuery({
    queryKey: ['company'],
    queryFn: async () => {
      return getCompanyAction();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  return {
    company: data || null,
    isLoading,
    isError,
    error,
  };
}
