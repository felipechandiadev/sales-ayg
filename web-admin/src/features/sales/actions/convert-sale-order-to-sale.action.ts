'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';

interface ConvertPayload {
  saleOrderId: string;
  invoiceNumber: string;
  paymentTerms: Array<{
    dueDate: string;
    amount: number;
    paymentMethod: 'CASH' | 'TRANSFER' | 'CHECK' | 'DEBIT' | 'CREDIT' | 'INTERNAL_CREDIT';
  }>;
  file?: File | null;
}

/**
 * Server Action to convert a sale order to a sale (invoice)
 * Handles file upload and backend API call
 */
export async function convertSaleOrderToSaleAction(payload: ConvertPayload): Promise<{
  invoiceNumber: string;
  transactionId: string;
  success: boolean;
}> {
  const backendUrl = process.env.BACKEND_API_URL || 'http://localhost:3020';
  
  try {
    // Step 1: Upload invoice file if provided
    let invoiceMediaId: string | undefined;
    
    if (payload.file) {
      console.log('[convertSaleOrderToSaleAction] Uploading invoice file:', {
        fileName: payload.file.name,
        size: payload.file.size,
      });

      const formData = new FormData();
      formData.append('file', payload.file);
      formData.append('entityType', 'temporary'); // Will be bound after sale creation
      formData.append('entityId', 'pending');

      const uploadResponse = await fetch(`${backendUrl}/media/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${(await getSessionToken())}`,
        },
        body: formData,
      });

      if (!uploadResponse.ok) {
        throw new Error(`File upload failed: ${uploadResponse.status}`);
      }

      const uploadData = await uploadResponse.json();
      invoiceMediaId = uploadData.id;
      
      console.log('[convertSaleOrderToSaleAction] File uploaded:', {
        mediaId: invoiceMediaId,
      });
    }

    // Step 2: Call backend convert endpoint
    console.log('[convertSaleOrderToSaleAction] Converting sale order:', {
      saleOrderId: payload.saleOrderId,
      invoiceNumber: payload.invoiceNumber,
      paymentTermsCount: payload.paymentTerms.length,
      invoiceMediaId,
    });

    const token = await getSessionToken();
    const convertResponse = await fetch(
      `${backendUrl}/transactions/sale-orders/${payload.saleOrderId}/convert-to-sale`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          saleOrderId: payload.saleOrderId,
          invoiceFolio: payload.invoiceNumber,
          paymentTerms: payload.paymentTerms,
          invoiceMediaId,
        }),
      }
    );

    if (!convertResponse.ok) {
      const errorData = await convertResponse.json().catch(() => ({
        message: convertResponse.statusText,
      }));
      console.error('[convertSaleOrderToSaleAction] Conversion failed:', {
        status: convertResponse.status,
        error: errorData,
      });
      throw new Error(errorData.message || `Conversion failed: ${convertResponse.status}`);
    }

    const result = await convertResponse.json();
    
    console.log('[convertSaleOrderToSaleAction] Conversion successful:', {
      transactionId: result.transactionId,
      invoiceNumber: result.invoiceNumber,
    });

    return {
      invoiceNumber: result.invoiceNumber,
      transactionId: result.transactionId,
      success: true,
    };
  } catch (error) {
    console.error('[convertSaleOrderToSaleAction] Error:', error);
    throw error;
  }
}

/**
 * Helper to get session token from NextAuth
 */
async function getSessionToken(): Promise<string> {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    throw new Error('No session found. Please login first.');
  }

  const accessToken = (session.user as any).accessToken;
  if (!accessToken) {
    throw new Error('No access token in session');
  }

  return accessToken;
}
