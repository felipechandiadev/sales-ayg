'use client';

import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import type { Sale } from '../types/sales.types';

interface Props {
  sales: Sale[];
  loading?: boolean;
}

export function SalesTable({ sales, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'createdAt', headerName: 'Fecha', type: 'dateTime' },
    { field: 'documentNumber', headerName: 'Documento', width: 150 },
    { field: 'customerName', headerName: 'Cliente', flex: 1 },
    { field: 'amount', headerName: 'Monto', type: 'number' },
  ];

  return (
    <DataGrid
      columns={columns}
      rows={sales}
      loading={loading}
      enableSearch
      enablePagination
    />
  );
}
