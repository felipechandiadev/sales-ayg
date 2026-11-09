'use client';

import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import type { AccountMovement } from '../types/accounting.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';
import { useUrlSortedRows } from '@/shared/hooks/useUrlSortedRows';

interface Props {
  movements: AccountMovement[];
  loading?: boolean;
}

const MOBILE_PRIORITY = ['vendor', 'amount', 'status'] as const;

export function SalespersonCashTable({ movements, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'date', sortable: true, headerName: 'Fecha', type: 'date' },
    { field: 'vendor', sortable: true, headerName: 'Vendedor', width: 150 },
    { field: 'amount', sortable: true, headerName: 'Monto', type: 'number' },
    { field: 'status', sortable: true, headerName: 'Estado', width: 120 },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  const sortedRows = useUrlSortedRows(movements, columns);

  return (
    <DataGrid
      columns={responsiveColumns}
      rows={sortedRows}
      loading={loading}
      enableSearch
      enablePagination
    />
  );
}
