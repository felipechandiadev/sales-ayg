'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { salesService } from '../services/sales.service';
import type { SaleNote } from '../types/sales.types';

export function useSaleNotes() {
  const { token } = useAuth();
  const [isHydrated, setIsHydrated] = useState(false);

  // Wait for Zustand store to hydrate from localStorage
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const query = useQuery<SaleNote[]>({
    queryKey: ['saleNotes', token],
    queryFn: () => salesService.getSaleNotes(token || undefined),
    initialData: [],
    // Only enable query after hydration is complete AND token is available
    enabled: isHydrated && !!token,
    staleTime: 1000 * 10, // 10 seconds - refetch frequently for new data
    retry: 1,
  });

  return {
    notes: query.data || [],
    ...query,
  };
}
