import { apiClient } from '@/lib/api/client';
import type { Seller, UpdateSellerCommissionDTO } from '../types/seller.types';
import type { UpdatePersonalInfoDTO } from '../types/seller-detail.types';

export interface CommissionPlanOption {
  id: string;
  name: string;
}

export const sellersService = {
  async getCommissionPlans(): Promise<CommissionPlanOption[]> {
    return apiClient.get('/commission-plans');
  },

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
    return apiClient.patch(`/sellers/${id}/commission-complete`, data);
  },

  async updateSellerPersonalInfo(
    personId: string,
    data: UpdatePersonalInfoDTO,
  ): Promise<any> {
    return apiClient.patch(`/persons/${personId}`, data);
  },
};