'use server';

import type { Seller } from '../types/seller.types';
import { authorizationHeaders } from '@/lib/auth/server-auth';
import { SERVER_API_URL } from '@/lib/api/config';

const BACKEND_API_URL = SERVER_API_URL;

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
