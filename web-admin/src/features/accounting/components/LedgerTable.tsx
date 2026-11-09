'use client';

import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import { Card } from '@felipechandiadev/ui';
import type { LedgerEntry, LedgerTotals } from '../types/accounting.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';

interface Props {
  entries: LedgerEntry[];
  totals?: LedgerTotals;
  loading?: boolean;
}

const MOBILE_PRIORITY = ['createdAt', 'description', 'runningBalance'] as const;

export function LedgerTable({ entries, totals, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'createdAt', headerName: 'Fecha', type: 'date', width: 120 },
    {
      field: 'accountCode',
      headerName: 'Cuenta',
      width: 220,
      renderCell: ({ row }) => (
        <div className="flex flex-col leading-tight py-1">
          <span className="font-medium text-xs text-gray-500">{row.accountCode}</span>
          <span className="text-sm text-gray-900">{row.accountName ?? row.accountCode}</span>
        </div>
      ),
    },
    { field: 'description', headerName: 'Descripción', flex: 1 },
    { field: 'debit', headerName: 'Débito', type: 'number', width: 120 },
    { field: 'credit', headerName: 'Crédito', type: 'number', width: 120 },
    { field: 'runningBalance', headerName: 'Saldo', type: 'number', width: 120 },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  // Ensure entries have proper field names for the DataGrid
  const processedEntries = entries.map(entry => ({
    ...entry,
    id: entry.id,
    createdAt: entry.createdAt || entry.date || new Date().toISOString(),
  }));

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
            rows={processedEntries}
            loading={loading}
            enableSearch
            enablePagination
          />
        </div>
      </Card>
    </div>
  );
}
