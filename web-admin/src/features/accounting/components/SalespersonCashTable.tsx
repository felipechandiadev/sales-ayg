'use client';

import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import type { AccountMovement } from '../types/accounting.types';

interface Props {
  movements: AccountMovement[];
  loading?: boolean;
}

export function SalespersonCashTable({ movements, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'date', headerName: 'Fecha', type: 'date' },
    { field: 'vendor', headerName: 'Vendedor', width: 150 },
    { field: 'amount', headerName: 'Monto', type: 'number' },
    { field: 'status', headerName: 'Estado', width: 120 },
  ];

  return (
    <DataGrid
      columns={columns}
      rows={movements}
      loading={loading}
      enableSearch
      enablePagination
    />
  );
}
