'use client';

import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import { Badge, BadgeVariant } from '@felipechandiadev/ui';
import type { AccountReceivable } from '../types/accounting.types';
import { logger } from '@/shared/utils/logger';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';
import { useUrlSortedRows } from '@/shared/hooks/useUrlSortedRows';
import { DateTimeUtil } from '@/shared/utils/date-time.util';

interface Props {
  items: AccountReceivable[];
  /** Compromisos en todas las páginas: la tabla pagina contra el servidor. */
  totalRows?: number;
  loading?: boolean;
}

const statusMap: Record<string, { label: string; variant: BadgeVariant }> = {
  PENDING: { label: 'Pendiente', variant: 'warning' },
  PARTIALLY_PAID: { label: 'Parcial', variant: 'info' },
  PAID: { label: 'Pagado', variant: 'success' },
  VOIDED: { label: 'Anulado', variant: 'error' },
};

const MOBILE_PRIORITY = ['customerName', 'totalPending', 'status'] as const;

export function AccountsReceivableTable({ items, totalRows, loading }: Props) {
  logger.debug('[AccountsReceivableTable] Received items:', {
    itemCount: items?.length || 0,
    items: items,
    firstItem: items?.[0],
    firstItemKeys: items?.[0] ? Object.keys(items[0]) : null,
    firstItemJSON: items?.[0] ? JSON.stringify(items[0], null, 2) : null,
  });

  const columns: DataGridColumn[] = [
    { 
      field: 'documentNumber', sortable: true, 
      headerName: 'Folio', 
      width: 140,
      renderCell: (params) => {
        const docNum = params.value as string;
        if (!docNum) {
          // Fallback al ID corto si no hay documentNumber (datos antiguos)
          const id = params.row?.id as string;
          return <span className="font-mono text-xs text-info font-bold">{id?.slice(-8).toUpperCase()}</span>;
        }
        return <span className="font-mono text-xs text-info font-bold">{docNum}</span>;
      }
    },
    { field: 'saleFolio', sortable: true, headerName: 'Folio Venta', width: 130 },
    { field: 'customerName', sortable: true, headerName: 'Cliente', width: 250 },
    { field: 'sellerName', sortable: true, headerName: 'Vendedor', width: 160 },
    {
      field: 'totalPending', sortable: true, headerName: 'Monto', type: 'number', width: 120,
      renderCell: ({ value }) => `$${Number(value || 0).toLocaleString('es-CL')}`,
    },
    {
      field: 'nextDue', sortable: true, headerName: 'Vence', type: 'date', width: 120,
      renderCell: ({ value }) => (value ? DateTimeUtil.format(value, 'dd-MM-yyyy') : '-'),
    },
    {
      field: 'status', sortable: true,
      headerName: 'Estado',
      width: 120,
      renderCell: (params) => {
        const val = params.value as string;
        const config = statusMap[val] || { label: val, variant: 'secondary' };
        return <Badge variant={config.variant}>{config.label}</Badge>;
      },
    },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  // Calculate totals - sum all individual commitments
  const totalPending = items.reduce((sum, item) => sum + (item.totalPending || 0), 0);
  const uniqueCustomers = new Set(items.map(item => item.customerId)).size;
  
  // Show count of commitments, not customers
  const commitmentsCount = items.length;

  // Ensure items have proper formatting for DataGrid (id is already set by backend)
  const processedItems = items.map(item => ({
    ...item,
    // DataGrid expects 'id' field - already provided by backend
  }));

  logger.debug('[AccountsReceivableTable] Processed items for DataGrid:', {
    count: processedItems.length,
    firstProcessed: processedItems[0],
    columns: columns.map(c => c.field),
  });

  // Header actions with summary stats
  const headerActions = (
    <div className="flex gap-8">
      <div className="flex items-center gap-3">
        <div>
          <p className="text-xs text-gray-600 font-medium">Total Pendiente</p>
          <p className="text-xl font-semibold text-foreground">
            ${totalPending.toLocaleString('es-CL', { maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div>
          <p className="text-xs text-gray-600 font-medium">Compromisos Pendientes</p>
          <div className="flex items-baseline gap-2">
            <p className="text-xl font-semibold text-foreground">{commitmentsCount}</p>
            <p className="text-xs text-gray-500">({uniqueCustomers} cliente{uniqueCustomers !== 1 ? 's' : ''})</p>
          </div>
        </div>
      </div>
    </div>
  );

  const sortedRows = useUrlSortedRows(processedItems, columns);

  return (
    <div className="w-full">
      <DataGrid
            columns={responsiveColumns}
            rows={sortedRows}
            loading={loading}
            enableSearch
            enablePagination
            totalRows={totalRows}
            height={'80vh'}
            headerActions={headerActions}
          />
    </div>
  );
}
