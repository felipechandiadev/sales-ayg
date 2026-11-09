'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { logger } from '@/shared/utils/logger';

/**
 * Hook to export sale orders to Excel
 * Uses the export action with current URL parameters
 * Handles the download on the client side
 */
export function useExportSalesNotesExcel() {
  const searchParams = useSearchParams();

  const handleExport = useCallback(async () => {
    try {
      // Dynamically import the action (Server Action)
      const { exportSaleOrdersToExcelAction } = await import(
        '../actions/export-sales-notes-excel.action'
      );

      // Get current filter params from URL
      const sortField = searchParams.get('sortField') || undefined;
      const sort = (searchParams.get('sort') as 'asc' | 'desc') || undefined;
      const search = searchParams.get('search') || undefined;
      const filters = searchParams.get('filters') || undefined;

      logger.debug('[useExportSalesNotesExcel] Exporting with params:', {
        sortField,
        sort,
        search,
        filters,
      });

      // Call the server action to fetch the Excel file (returns ArrayBuffer)
      const arrayBuffer = await exportSaleOrdersToExcelAction(
        sortField,
        sort,
        search,
        filters,
      );

      logger.debug('[useExportSalesNotesExcel] Received Excel buffer:', arrayBuffer.byteLength, 'bytes');

      // Handle the download on the client side
      const blob = new Blob([arrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `notas-de-venta-${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);

      logger.debug('[useExportSalesNotesExcel] Export completed successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido';
      console.error('[useExportSalesNotesExcel] Export failed:', message);
      // Re-throw so the caller can handle it (e.g., show an alert)
      throw error;
    }
  }, [searchParams]);

  return {
    handleExport,
  };
}
