'use server';

import type { SellerDetail } from '../types/seller-detail.types';

const BACKEND_API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export async function getSellerAction(sellerId: string): Promise<SellerDetail | null> {
  try {
    console.log('[getSellerAction] Iniciando fetch para sellerId:', sellerId);
    console.log('[getSellerAction] URL:', `${BACKEND_API_URL}/sellers/${sellerId}`);
    
    const response = await fetch(`${BACKEND_API_URL}/sellers/${sellerId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // No revalidate for now - you can adjust caching strategy later
      next: { revalidate: 0 },
    });

    console.log('[getSellerAction] Response status:', response.status, response.ok);

    if (!response.ok) {
      console.error(`Failed to fetch seller ${sellerId}:`, response.status, response.statusText);
      throw new Error(`Failed to fetch seller: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('[getSellerAction] Data fetched successfully:', data);
    console.log('[getSellerAction] commissionType:', data.commissionType, 'commissionPercentage:', data.commissionPercentage);
    
    return data as SellerDetail;
  } catch (error) {
    console.error('Error fetching seller detail:', error);
    throw error;
  }
}
