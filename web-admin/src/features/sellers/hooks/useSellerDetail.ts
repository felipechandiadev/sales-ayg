'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getSellerAction } from '../actions/getSeller.action';
import type { SellerDetail } from '../types/seller-detail.types';

export function useSellerDetail(sellerId: string | null) {
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['sellerDetail', sellerId],
    queryFn: async () => {
      if (!sellerId) {
        console.log('[useSellerDetail] queryFn - sellerId es null, retornando null');
        return null;
      }
      
      console.log('[useSellerDetail] queryFn - Fetching seller:', sellerId);
      // Call Server Action which communicates with backend at http://localhost:3021
      const result = await getSellerAction(sellerId);
      console.log('[useSellerDetail] queryFn - Data received:', result);
      return result;
    },
    enabled: !!sellerId,
    staleTime: 0, // Cambiar a 0 para invalidar inmediatamente después de cambios
  });

  const invalidateSellerDetail = async () => {
    console.log('[useSellerDetail] invalidateSellerDetail - Iniciando...');
    console.log('[useSellerDetail] sellerId para invalidar:', sellerId);
    console.log('[useSellerDetail] queryKey:', ['sellerDetail', sellerId]);
    
    await queryClient.invalidateQueries({
      queryKey: ['sellerDetail', sellerId],
    });
    
    console.log('[useSellerDetail] Cache invalidado, React Query auto-refetcheará...');
  };

  return {
    seller: data || null,
    isLoading,
    error,
    refetch,
    invalidate: invalidateSellerDetail,
  };
}
