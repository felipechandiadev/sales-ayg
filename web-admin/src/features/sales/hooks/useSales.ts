'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { salesService } from '../services/sales.service';
import type { Sale } from '../types/sales.types';

export function useSales() {
  const { token } = useAuth();
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const query = useQuery<Sale[]>({
    queryKey: ['sales', token],
    queryFn: () => salesService.getSales(token || undefined),
    initialData: [],
    enabled: isHydrated && !!token,
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  return {
    sales: query.data || [],
    ...query,
  };
}
