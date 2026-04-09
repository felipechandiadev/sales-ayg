'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

/**
 * Hook to export sale orders to Excel
 * Uses the export action with current URL parameters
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

      console.log('[useExportSalesNotesExcel] Exporting with params:', {
        sortField,
        sort,
        search,
        filters,
      });

      // Call the server action
      await exportSaleOrdersToExcelAction(sortField, sort, search, filters);

      console.log('[useExportSalesNotesExcel] Export completed successfully');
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
