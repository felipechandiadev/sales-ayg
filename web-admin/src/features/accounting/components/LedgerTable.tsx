'use client';

import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import { Card } from '@felipechandiadev/ui';
import type { LedgerEntry, LedgerTotals } from '../types/accounting.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';
import { useUrlSortedRows } from '@/shared/hooks/useUrlSortedRows';
import { DateTimeUtil } from '@/shared/utils/date-time.util';

const formatClp = (value: unknown): string =>
  value === null || value === undefined ? '-' : `$${Number(value).toLocaleString('es-CL')}`;

interface Props {
  entries: LedgerEntry[];
  totals?: LedgerTotals;
  /** Movimientos en todas las páginas: la tabla pagina contra el servidor. */
  totalRows?: number;
  loading?: boolean;
}

const MOBILE_PRIORITY = ['createdAt', 'description', 'runningBalance'] as const;

export function LedgerTable({ entries, totals, totalRows, loading }: Props) {
  const columns: DataGridColumn[] = [
    {
      field: 'createdAt', sortable: true, headerName: 'Fecha', type: 'date', width: 120,
      renderCell: ({ value }) => (value ? DateTimeUtil.format(value, 'dd-MM-yyyy') : '-'),
    },
    {
      field: 'accountCode', sortable: true,
      headerName: 'Cuenta',
      width: 220,
      renderCell: ({ row }) => (
        <div className="flex flex-col leading-tight py-1">
          <span className="font-medium text-xs text-gray-500">{row.accountCode}</span>
          <span className="text-sm text-gray-900">{row.accountName ?? row.accountCode}</span>
        </div>
      ),
    },
    { field: 'description', sortable: true, headerName: 'Descripción', flex: 1 },
    { field: 'debit', sortable: true, headerName: 'Débito', type: 'number', width: 120, renderCell: ({ value }) => formatClp(value) },
    { field: 'credit', sortable: true, headerName: 'Crédito', type: 'number', width: 120, renderCell: ({ value }) => formatClp(value) },
    { field: 'runningBalance', sortable: true, headerName: 'Saldo', type: 'number', width: 120, renderCell: ({ value }) => formatClp(value) },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  // Ensure entries have proper field names for the DataGrid
  const processedEntries = entries.map(entry => ({
    ...entry,
    id: entry.id,
    createdAt: entry.createdAt || entry.date || new Date().toISOString(),
  }));

  const sortedRows = useUrlSortedRows(processedEntries, columns);

  return (
    <div className="w-full space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <div className="p-4">
            <p className="text-sm text-gray-500">Total Débitos</p>
            <p className="text-2xl font-bold">
              {totals?.totalDebit?.toLocaleString('es-CL', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </Card>
        <Card>
          <div className="p-4">
            <p className="text-sm text-gray-500">Total Créditos</p>
            <p className="text-2xl font-bold">
              {totals?.totalCredit?.toLocaleString('es-CL', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </Card>
        <Card>
          <div className="p-4">
            <p className="text-sm text-gray-500">Diferencia</p>
            <p className="text-2xl font-bold">
              {((totals?.totalDebit || 0) - (totals?.totalCredit || 0)).toLocaleString('es-CL', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </Card>
      </div>
      
      <Card>
        <div className="p-4">
          <DataGrid
            columns={responsiveColumns}
            rows={sortedRows}
            loading={loading}
            enableSearch
            enablePagination
            totalRows={totalRows}
          />
        </div>
      </Card>
    </div>
  );
}
