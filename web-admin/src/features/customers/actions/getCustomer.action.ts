'use server';

import type { CustomerDetail } from '../types/customer-detail.types';
import { authorizationHeaders } from '@/lib/auth/server-auth';
import { SERVER_API_URL } from '@/lib/api/config';

const BACKEND_API_URL = SERVER_API_URL;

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
