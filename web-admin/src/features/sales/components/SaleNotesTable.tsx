'use client';

import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import type { SaleNote } from '../types/sales.types';

interface Props {
  notes: SaleNote[];
  loading?: boolean;
}

export function SaleNotesTable({ notes, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'createdAt', headerName: 'Fecha', type: 'dateTime' },
    { field: 'documentNumber', headerName: 'Documento', width: 150 },
    { field: 'customerName', headerName: 'Cliente', flex: 1 },
    { field: 'total', headerName: 'Total', type: 'number' },
    { field: 'status', headerName: 'Estado', width: 120 },
  ];

  return (
    <DataGrid
      columns={columns}
      rows={notes}
      loading={loading}
      enableSearch
      enablePagination
    />
  );
}
