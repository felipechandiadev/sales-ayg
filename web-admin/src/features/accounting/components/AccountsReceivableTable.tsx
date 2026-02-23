'use client';

import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import type { LedgerEntry } from '../types/accounting.types';

interface Props {
  entries: LedgerEntry[];
  loading?: boolean;
}

export function AccountsReceivableTable({ entries, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'date', headerName: 'Fecha', type: 'date' },
    { field: 'description', headerName: 'Descripción', flex: 1 },
    { field: 'debit', headerName: 'Débito', type: 'number' },
    { field: 'credit', headerName: 'Crédito', type: 'number' },
    { field: 'accountCode', headerName: 'Cuenta', width: 120 },
  ];

  return (
    <DataGrid
      columns={columns}
      rows={entries}
      loading={loading}
      enableSearch
      enablePagination
    />
  );
}
