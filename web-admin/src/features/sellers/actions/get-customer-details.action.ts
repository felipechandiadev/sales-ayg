'use server';
import { logger } from '@/shared/utils/logger';
import { authorizationHeaders } from '@/lib/auth/server-auth';
import { SERVER_API_URL } from '@/lib/api/config';


export interface CustomerDetails {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  assignedSellers?: Array<{
    id: string;
    email?: string;
    person?: {
      firstName?: string;
      lastName?: string;
      businessName?: string;
    };
  }>;
  assignedSeller?: {
    id: string;
    email?: string;
    person?: {
      firstName?: string;
      lastName?: string;
      businessName?: string;
    };
  };
}

const BACKEND_API_URL = SERVER_API_URL;

export async function getCustomerDetailsAction(customerId: string): Promise<CustomerDetails> {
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
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    logger.debug(`[DEBUG] Customer ${customerId} details:`, JSON.stringify(data, null, 2));
    
    return data;
  } catch (error) {
    console.error('Error fetching customer details:', error);
    throw error;
  }
}
