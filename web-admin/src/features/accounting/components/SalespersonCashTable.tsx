'use client';

import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import type { AccountMovement } from '../types/accounting.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';

interface Props {
  movements: AccountMovement[];
  loading?: boolean;
}

const MOBILE_PRIORITY = ['vendor', 'amount', 'status'] as const;

export function SalespersonCashTable({ movements, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'date', headerName: 'Fecha', type: 'date' },
    { field: 'vendor', headerName: 'Vendedor', width: 150 },
    { field: 'amount', headerName: 'Monto', type: 'number' },
    { field: 'status', headerName: 'Estado', width: 120 },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  return (
    <DataGrid
      columns={responsiveColumns}
      rows={movements}
      loading={loading}
      enableSearch
      enablePagination
    />
  );
}
