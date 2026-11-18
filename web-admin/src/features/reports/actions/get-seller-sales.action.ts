'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';
import { SERVER_API_URL } from '@/lib/api/config';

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

  const backendUrl = SERVER_API_URL;

  try {
    // /transactions/sales is paginated (25 by default, 100 at most): walk every page,
    // otherwise a seller with many sales would get a truncated report with wrong totals.
    const PAGE_SIZE = 100;
    const MAX_PAGES = 50;
    const sales: any[] = [];

    for (let page = 1; page <= MAX_PAGES; page++) {
      const params = new URLSearchParams();
      params.append('userId', sellerId);
      params.append('page', String(page));
      params.append('limit', String(PAGE_SIZE));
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
      const rows: any[] = Array.isArray(result) ? result : result.data || [];
      sales.push(...rows);

      const total = Array.isArray(result) ? rows.length : Number(result.total) || rows.length;
      if (rows.length === 0 || sales.length >= total) break;
    }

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
