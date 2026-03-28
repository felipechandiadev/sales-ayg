'use client';

import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import { Card } from '@/shared/components/ui/Card';
import type { AccountReceivable } from '../types/accounting.types';

interface Props {
  items: AccountReceivable[];
  loading?: boolean;
}

export function AccountsReceivableTable({ items, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'customerName', headerName: 'Cliente', flex: 1 },
    { field: 'totalPending', headerName: 'Monto Pendiente', type: 'number', width: 150 },
    { field: 'nextDue', headerName: 'Próximo Vencimiento', type: 'date', width: 150 },
  ];

  // Calculate totals
  const totalPending = items.reduce((sum, item) => sum + (item.totalPending || 0), 0);
  const customersCount = items.length;

  // Ensure items have proper formatting for DataGrid
  const processedItems = items.map(item => ({
    ...item,
    id: item.customerId,
  }));

  return (
    <div className="w-full space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <div className="p-4">
            <p className="text-sm text-gray-500">Total Pendiente</p>
            <p className="text-2xl font-bold">
              {totalPending.toLocaleString('es-CL', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </Card>
        <Card>
          <div className="p-4">
            <p className="text-sm text-gray-500">Clientes con Deuda</p>
            <p className="text-2xl font-bold">{customersCount}</p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="p-4">
          <DataGrid
            columns={columns}
            rows={processedItems}
            loading={loading}
            enableSearch
            enablePagination
          />
        </div>
      </Card>
    </div>
  );
}
