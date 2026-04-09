'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';

const API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

/**
 * Export sale orders to Excel file
 * Applies filters, search, and sorting but no pagination (all matching records)
 */
export async function exportSaleOrdersToExcelAction(
  sortField?: string,
  sort?: 'asc' | 'desc',
  search?: string,
  filters?: string,
): Promise<void> {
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

    console.log('[exportSaleOrdersToExcel] Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[exportSaleOrdersToExcel] Error response:', errorText);
      throw new Error(`Error al descargar Excel: ${response.status} ${errorText}`);
    }

    // Get the blob from response
    const blob = await response.blob();

    // Create a temporary URL and trigger download
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `notas-de-venta-${new Date().toISOString().split('T')[0]}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(downloadUrl);

    console.log('[exportSaleOrdersToExcel] Export successful');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    console.error('[exportSaleOrdersToExcel] Export failed:', message);
    throw error;
  }
}
