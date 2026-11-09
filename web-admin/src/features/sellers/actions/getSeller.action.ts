'use server';

import type { SellerDetail } from '../types/seller-detail.types';
import { authorizationHeaders } from '@/lib/auth/server-auth';

const BACKEND_API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export async function getSellerAction(sellerId: string): Promise<SellerDetail | null> {
  try {
    const response = await fetch(`${BACKEND_API_URL}/sellers/${sellerId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(await authorizationHeaders()),
      },
      // No revalidate for now - you can adjust caching strategy later
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      console.error(`Failed to fetch seller ${sellerId}:`, response.status, response.statusText);
      throw new Error(`Failed to fetch seller: ${response.statusText}`);
    }

    const data = await response.json();
    return data as SellerDetail;
  } catch (error) {
    console.error('Error fetching seller detail:', error);
    throw error;
  }
}
