'use server';

import type { CustomerDetail } from '../types/customer-detail.types';
import { authorizationHeaders } from '@/lib/auth/server-auth';

const BACKEND_API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export async function getCustomerAction(customerId: string): Promise<CustomerDetail | null> {
  try {
    const response = await fetch(`${BACKEND_API_URL}/customers/${customerId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(await authorizationHeaders()),
      },
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      console.error(`Failed to fetch customer ${customerId}:`, response.status, response.statusText);
      throw new Error(`Failed to fetch customer: ${response.statusText}`);
    }

    const data = await response.json();
    return data as CustomerDetail;
  } catch (error) {
    console.error('Error fetching customer detail:', error);
    throw error;
  }
}
