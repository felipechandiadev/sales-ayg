'use client';

import { useQuery } from '@tanstack/react-query';
import { accountingService } from '../services/accounting.service';
import type { AccountMovement } from '../types/accounting.types';

export function useSalespersonCash() {
  const query = useQuery<AccountMovement[]>({
    queryKey: ['salespersonCash'],
    queryFn: () => accountingService.getSalespersonCash(),
    initialData: [],
  });

  return {
    movements: query.data || [],
    ...query,
  };
}
