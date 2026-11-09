'use client';

import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import type { LedgerEntry } from '../types/accounting.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';
import { useUrlSortedRows } from '@/shared/hooks/useUrlSortedRows';

interface Props {
  entries: LedgerEntry[];
  loading?: boolean;
}

const MOBILE_PRIORITY = ['date', 'description', 'credit'] as const;

export function BankTransactionsTable({ entries, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'date', sortable: true, headerName: 'Fecha', type: 'date' },
    { field: 'description', sortable: true, headerName: 'Descripción', flex: 1 },
    { field: 'debit', sortable: true, headerName: 'Débito', type: 'number' },
    { field: 'credit', sortable: true, headerName: 'Crédito', type: 'number' },
    { field: 'accountCode', sortable: true, headerName: 'Cuenta', width: 120 },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  const sortedRows = useUrlSortedRows(entries, columns);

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
