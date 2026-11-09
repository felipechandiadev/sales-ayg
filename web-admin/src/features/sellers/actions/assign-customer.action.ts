'use server';
import { logger } from '@/shared/utils/logger';
import { authorizationHeaders } from '@/lib/auth/server-auth';
import { SERVER_API_URL } from '@/lib/api/config';


const BACKEND_API_URL = SERVER_API_URL;

export async function assignCustomerAction(
  customerId: string,
  sellerId: string
): Promise<{ success: boolean; message: string }> {
  try {
    logger.debug('[assign-customer] sellerId (Seller ID):', sellerId);
    logger.debug('[assign-customer] customerId:', customerId);
    const response = await fetch(`${BACKEND_API_URL}/customers/${customerId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(await authorizationHeaders()),
      },
      body: JSON.stringify({
        assignedSellerId: sellerId,
      }),
      next: { revalidate: 0 },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData?.message || `Failed to assign customer: ${response.statusText}`);
    }

    return {
      success: true,
      message: 'Customer assigned successfully',
    };
  } catch (error) {
    console.error('Error assigning customer:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to assign customer',
    };
  }
}
