'use server';

import type { Seller, UpdateSellerCommissionDTO } from '../types/seller.types';
import { authorizationHeaders } from '@/lib/auth/server-auth';

const BACKEND_API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export async function getSellersAction(
  limit?: number,
  offset?: number
): Promise<Seller[]> {
  try {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    if (offset) params.append('offset', offset.toString());

    const query = params.toString();
    const endpoint = query ? `/sellers?${query}` : '/sellers';

    const response = await fetch(`${BACKEND_API_URL}${endpoint}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(await authorizationHeaders()),
      },
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      console.error(`Failed to fetch sellers:`, response.status);
      throw new Error(`Failed to fetch sellers: ${response.statusText}`);
    }

    return response.json();
  } catch (error) {
    console.error('Error fetching sellers:', error);
    throw error;
  }
}

export async function updateSellerCommissionAction(
  sellerId: string,
  data: UpdateSellerCommissionDTO
): Promise<Seller> {
  try {
    const response = await fetch(`${BACKEND_API_URL}/sellers/${sellerId}/commission`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(await authorizationHeaders()),
      },
      body: JSON.stringify(data),
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      console.error(`Failed to update seller commission:`, response.status);
      throw new Error(`Failed to update commission: ${response.statusText}`);
    }

    return response.json();
  } catch (error) {
    console.error('Error updating seller commission:', error);
    throw error;
  }
}
