'use client';

import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getSellersAction } from '../actions/sellers.action';
import type { Seller } from '../types/seller.types';

export function useSellers() {
  const searchParams = useSearchParams();
  const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : undefined;
  const offset = searchParams.get('offset') ? parseInt(searchParams.get('offset')!, 10) : undefined;

  const query = useQuery<Seller[]>({
    queryKey: ['sellers', limit, offset],
    queryFn: () => getSellersAction(limit, offset),
    initialData: [],
  });

  return {
    sellers: query.data ?? [],
    ...query,
  };
}