'use client';

import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import type { LedgerEntry } from '../types/accounting.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';

interface Props {
  entries: LedgerEntry[];
  loading?: boolean;
}

const MOBILE_PRIORITY = ['date', 'description', 'credit'] as const;

export function BankTransactionsTable({ entries, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'date', headerName: 'Fecha', type: 'date' },
    { field: 'description', headerName: 'Descripción', flex: 1 },
    { field: 'debit', headerName: 'Débito', type: 'number' },
    { field: 'credit', headerName: 'Crédito', type: 'number' },
    { field: 'accountCode', headerName: 'Cuenta', width: 120 },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  return (
    <DataGrid
      columns={responsiveColumns}
      rows={entries}
      loading={loading}
      enableSearch
      enablePagination
    />
  );
}
