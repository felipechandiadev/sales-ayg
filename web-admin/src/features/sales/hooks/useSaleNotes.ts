'use client';

import { useQuery } from '@tanstack/react-query';
import { salesService } from '../services/sales.service';
import type { SaleNote } from '../types/sales.types';

export function useSaleNotes() {
  const query = useQuery<SaleNote[]>({
    queryKey: ['saleNotes'],
    queryFn: () => salesService.getSaleNotes(),
    initialData: [],
  });

  return {
    notes: query.data || [],
    ...query,
  };
}
