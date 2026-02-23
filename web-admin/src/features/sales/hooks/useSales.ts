'use client';

import { useQuery } from '@tanstack/react-query';
import { salesService } from '../services/sales.service';
import type { Sale } from '../types/sales.types';

export function useSales() {
  const query = useQuery<Sale[]>({
    queryKey: ['sales'],
    queryFn: () => salesService.getSales(),
    initialData: [],
  });

  return {
    sales: query.data || [],
    ...query,
  };
}
