'use client';

import { useQuery } from '@tanstack/react-query';
import { getSellerAction } from '../actions/getSeller.action';
import type { SellerDetail } from '../types/seller-detail.types';

export function useSellerDetail(sellerId: string | null) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['sellerDetail', sellerId],
    queryFn: async () => {
      if (!sellerId) return null;
      
      // Call Server Action which communicates with backend at http://localhost:3021
      return getSellerAction(sellerId);
    },
    enabled: !!sellerId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  return {
    seller: data || null,
    isLoading,
    error,
  };
}
