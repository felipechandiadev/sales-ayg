'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';

interface SaleItem {
  id: string;
  documentNumber: string;
  amount: number;
  netAmount: number;
  taxAmount: number;
  itemsCount: number;
  customerName: string;
  createdAt: string;
  status: string;
}

export async function getSellerSalesAction(
  sellerId: string,
  from?: string,
  to?: string
): Promise<SaleItem[]> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !session.user.accessToken) {
    throw new Error('Usuario no autenticado');
  }

  const backendUrl = process.env.BACKEND_API_URL;
  if (!backendUrl) {
    throw new Error('BACKEND_API_URL no está configurado');
  }

  try {
    // Build query params
    const params = new URLSearchParams();
    params.append('userId', sellerId);
    if (from) params.append('from', from);
    if (to) params.append('to', to);

    const response = await fetch(`${backendUrl}/transactions/sales?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.accessToken}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[getSellerSalesAction] Backend error:', {
        status: response.status,
        error: errorData,
      });
      throw new Error(
        errorData?.message || `Error al obtener ventas del vendedor (${response.status})`
      );
    }

    const result = await response.json();
    const sales = result.data || result || [];

    // Map to consistent structure
    return sales.map((sale: any) => ({
      id: sale.id,
      documentNumber: sale.documentNumber,
      amount: sale.amount,
      netAmount: sale.netAmount || 0,
      taxAmount: sale.taxAmount || 0,
      itemsCount: sale.itemsCount || 0,
      customerName: sale.customerName || 'Cliente desconocido',
      createdAt: sale.createdAt,
      status: sale.status,
    }));
  } catch (error) {
    console.error('[getSellerSalesAction] Fatal error:', error);
    throw error instanceof Error
      ? error
      : new Error('Error desconocido al obtener ventas del vendedor');
  }
}
