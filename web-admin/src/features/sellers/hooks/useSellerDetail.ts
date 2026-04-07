'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getSellerAction } from '../actions/getSeller.action';
import type { SellerDetail } from '../types/seller-detail.types';

export function useSellerDetail(sellerId: string | null) {
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['sellerDetail', sellerId],
    queryFn: async () => {
      if (!sellerId) return null;
      
      // Call Server Action which communicates with backend at http://localhost:3020
      return getSellerAction(sellerId);
    },
    enabled: !!sellerId,
    staleTime: 0, // Cambiar a 0 para invalidar inmediatamente después de cambios
  });

  const invalidateSellerDetail = async () => {
    await queryClient.invalidateQueries({
      queryKey: ['sellerDetail', sellerId],
    });
  };

  return {
    seller: data || null,
    isLoading,
    error,
    refetch,
    invalidate: invalidateSellerDetail,
  };
}
