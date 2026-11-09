'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import { logger } from '@/shared/utils/logger';

const API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

/**
 * Export sale orders to Excel file (server-side validation and fetch)
 * Returns the blob data that the client will download
 */
export async function exportSaleOrdersToExcelAction(
  sortField?: string,
  sort?: 'asc' | 'desc',
  search?: string,
  filters?: string,
): Promise<ArrayBuffer> {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !(session.user as any)?.accessToken) {
      throw new Error('No autenticado - Token no disponible');
    }

    const url = new URL(`${API_URL}/transactions/sale-orders/export/excel`);
    if (sortField) url.searchParams.set('sortField', sortField);
    if (sort) url.searchParams.set('sort', sort);
    if (search) url.searchParams.set('search', search);
    if (filters) url.searchParams.set('filters', filters);

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${(session.user as any).accessToken}`,
      },
      cache: 'no-store',
    });

    logger.debug('[exportSaleOrdersToExcel] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[exportSaleOrdersToExcel] Error response:', errorText);
      throw new Error(`Error al descargar Excel: ${response.status} ${errorText}`);
    }

    // Return ArrayBuffer (can be serialized over the wire)
    const arrayBuffer = await response.arrayBuffer();
    logger.debug('[exportSaleOrdersToExcel] Fetched Excel file, bytes:', arrayBuffer.byteLength);
    return arrayBuffer;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    console.error('[exportSaleOrdersToExcel] Export failed:', message);
    throw error;
  }
}
