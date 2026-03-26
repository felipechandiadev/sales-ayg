'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { salesService } from '../services/sales.service';
import type { CreditNote } from '../types/sales.types';

export function useCreditNotes() {
  const { token } = useAuth();
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const query = useQuery<CreditNote[]>({
    queryKey: ['creditNotes', token],
    queryFn: () => salesService.getCreditNotes(token || undefined),
    initialData: [],
    enabled: isHydrated && !!token,
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  return {
    creditNotes: query.data || [],
    ...query,
  };
}
