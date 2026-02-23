'use client';

import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import type { Transaction } from '../types/accounting.types';

interface Props {
  payments: Transaction[];
  loading?: boolean;
}

export function ReceivedPaymentsTable({ payments, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'createdAt', headerName: 'Fecha', type: 'dateTime' },
    { field: 'documentNumber', headerName: 'Documento', width: 150 },
    { field: 'type', headerName: 'Tipo', width: 120 },
    { field: 'amount', headerName: 'Monto', type: 'number' },
  ];

  return (
    <DataGrid
      columns={columns}
      rows={payments}
      loading={loading}
      enableSearch
      enablePagination
    />
  );
}
