'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import { logger } from '@/shared/utils/logger';
import { SERVER_API_URL } from '@/lib/api/config';

/**
 * Server Action to void/cancel a sale note (soft delete)
 * Changes status to VOIDED and logs the operation
 */
export async function voidSaleNoteAction(saleNoteId: string): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  const backendUrl = SERVER_API_URL;
  
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return {
        success: false,
        error: 'No session',
      };
    }

    const token = (session.user as any).accessToken;
    if (!token) {
      return {
        success: false,
        error: 'No access token',
      };
    }

    logger.debug('[voidSaleNoteAction] Voiding sale note:', {
      saleNoteId,
      backendUrl,
    });

    // Call backend endpoint to void the transaction (controller expects POST /transactions/void with transactionId in body)
    const response = await fetch(
      `${backendUrl}/transactions/void`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          transactionId: saleNoteId,
          reason: 'Cancelada por vendedor',
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      console.error('[voidSaleNoteAction] Backend error:', response.status, errorData);
      return {
        success: false,
        error: `Error: ${response.status}`,
      };
    }

    const data = await response.json();
    logger.debug('[voidSaleNoteAction] Success:', data);

    return {
      success: true,
      message: 'Nota de venta anulada',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    console.error('[voidSaleNoteAction] Error:', message);
    return {
      success: false,
      error: message,
    };
  }
}
