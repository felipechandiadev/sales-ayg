import { apiClient } from '@/lib/api/client';
import type { Seller, UpdateSellerCommissionDTO } from '../types/seller.types';
import type { UpdatePersonalInfoDTO } from '../types/seller-detail.types';

export const sellersService = {
  async getSellers(limit?: number, offset?: number): Promise<Seller[]> {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    if (offset) params.append('offset', offset.toString());
    
    const query = params.toString();
    const endpoint = query ? `/sellers?${query}` : '/sellers';
    return apiClient.get(endpoint);
  },

  async updateSellerCommission(
    id: string,
    data: UpdateSellerCommissionDTO,
  ): Promise<Seller> {
    console.log('[sellersService] updateSellerCommission - Iniciando...')
    console.log('[sellersService] id:', id);
    console.log('[sellersService] data:', data);
    console.log('[sellersService] endpoint:', `/sellers/${id}/commission-complete`);
    
    try {
      const response = await apiClient.patch(`/sellers/${id}/commission-complete`, data);
      console.log('[sellersService] Response exitoso:', response);
      return response;
    } catch (error) {
      console.error('[sellersService] Error en PATCH:', error);
      throw error;
    }
  },

  async updateSellerPersonalInfo(
    personId: string,
    data: UpdatePersonalInfoDTO,
  ): Promise<any> {
    return apiClient.patch(`/persons/${personId}`, data);
  },
};