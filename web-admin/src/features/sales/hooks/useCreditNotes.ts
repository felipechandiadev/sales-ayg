'use client';

import { useQuery } from '@tanstack/react-query';
import { salesService } from '../services/sales.service';
import type { CreditNote } from '../types/sales.types';

export function useCreditNotes() {
  const query = useQuery<CreditNote[]>({
    queryKey: ['creditNotes'],
    queryFn: () => salesService.getCreditNotes(),
    initialData: [],
  });

  return {
    creditNotes: query.data || [],
    ...query,
  };
}
