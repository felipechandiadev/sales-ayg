'use client';

import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import { Card } from '@/shared/components/ui/Card';
import type { AccountReceivable } from '../types/accounting.types';

interface Props {
  items: AccountReceivable[];
  loading?: boolean;
}

export function AccountsReceivableTable({ items, loading }: Props) {
  console.log('[AccountsReceivableTable] Received items:', {
    itemCount: items?.length || 0,
    items: items,
    firstItem: items?.[0],
    firstItemKeys: items?.[0] ? Object.keys(items[0]) : null,
    firstItemJSON: items?.[0] ? JSON.stringify(items[0], null, 2) : null,
  });

  const columns: DataGridColumn[] = [
    { field: 'customerName', headerName: 'Cliente', flex: 1 },
    { field: 'totalPending', headerName: 'Monto', type: 'number', width: 120 },
    { field: 'nextDue', headerName: 'Vence', type: 'date', width: 120 },
    { field: 'paymentMethod', headerName: 'Método', width: 100 },
    { field: 'status', headerName: 'Estado', width: 100 },
  ];

  // Calculate totals - sum all individual commitments
  const totalPending = items.reduce((sum, item) => sum + (item.totalPending || 0), 0);
  const uniqueCustomers = new Set(items.map(item => item.customerId)).size;
  
  // Show count of commitments, not customers
  const commitmentsCount = items.length;

  // Ensure items have proper formatting for DataGrid (id is already set by backend)
  const processedItems = items.map(item => ({
    ...item,
    // DataGrid expects 'id' field - already provided by backend
  }));

  console.log('[AccountsReceivableTable] Processed items for DataGrid:', {
    count: processedItems.length,
    firstProcessed: processedItems[0],
    columns: columns.map(c => c.field),
  });

  // Header actions with summary stats
  const headerActions = (
    <div className="flex gap-4">
      <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 rounded-lg border border-blue-200">
        <div>
          <p className="text-xs text-gray-600">Total Pendiente</p>
          <p className="text-lg font-bold text-blue-700">
            ${totalPending.toLocaleString('es-CL', { maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 px-3 py-2 bg-purple-50 rounded-lg border border-purple-200">
        <div>
          <p className="text-xs text-gray-600">Compromisos Pendientes</p>
          <div className="flex items-baseline gap-1">
            <p className="text-lg font-bold text-purple-700">{commitmentsCount}</p>
            <p className="text-xs text-gray-500">({uniqueCustomers} cliente{uniqueCustomers !== 1 ? 's' : ''})</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full">
      <Card>
        <div className="p-4">
          <DataGrid
            columns={columns}
            rows={processedItems}
            loading={loading}
            enableSearch
            enablePagination
            headerActions={headerActions}
          />
        </div>
      </Card>
    </div>
  );
}
