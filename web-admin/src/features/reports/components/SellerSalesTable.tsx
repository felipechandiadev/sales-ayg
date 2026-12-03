'use client';
import type { BadgeVariant } from '@felipechandiadev/ui';

import React from 'react';
import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import { Badge } from '@felipechandiadev/ui';
import type { SaleNote } from '@/features/sales/types/sales.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';
import { useUrlSortedRows } from '@/shared/hooks/useUrlSortedRows';

interface SellerSalesTableProps {
  sales: SaleNote[];
  sellerName: string;
  showBorder?: boolean;
}

// Mapeo de estados con traducción y colores
const statusMap: Record<string, { label: string; variant: BadgeVariant }> = {
  OPEN: { label: 'Pendiente', variant: 'warning' },
  CONFIRMED: { label: 'Procesada', variant: 'success' },
  PENDING: { label: 'Pendiente', variant: 'warning' },
  PAID: { label: 'Pagada', variant: 'success' },
  VOIDED: { label: 'Anulada', variant: 'error' },
  ARCHIVED: { label: 'Archivada', variant: 'secondary' },
};

const getStatusBadge = (status: string) => {
  const config = statusMap[status] || { label: status, variant: 'secondary' };
  return config;
};

const MOBILE_PRIORITY = ['documentNumber', 'customerName', 'amount'] as const;

export function SellerSalesTable({ sales, sellerName, showBorder = false }: SellerSalesTableProps) {
  const columns: DataGridColumn[] = [
    { 
      field: 'createdAt', sortable: true, 
      headerName: 'Fecha', 
      width: 180, 
      renderCell: ({ value }) => {
        if (!value) return '-';
        const date = new Date(value);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
      }
    },
    { field: 'documentNumber', sortable: true, headerName: 'Folio', width: 120 },
    { 
      field: 'status', sortable: true, 
      headerName: 'Estado', 
      width: 140, 
      renderCell: ({ value }) => {
        const statusConfig = getStatusBadge(value);
        return <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>;
      }
    },
    { field: 'customerName', sortable: true, headerName: 'Cliente', flex: 1 },
    { 
      field: 'itemsCount', sortable: true, 
      headerName: 'Ítems', 
      width: 80, 
      renderCell: ({ row, value }) => row?.itemsCount ?? value ?? 0 
    },
    { 
      field: 'netAmount', sortable: true, 
      headerName: 'Neto', 
      width: 130, 
      renderCell: ({ row, value }) => {
        const v = row?.netAmount ?? value ?? 0;
        try { return Number(v).toLocaleString('es-CL'); } catch { return v; }
      } 
    },
    { 
      field: 'taxAmount', sortable: true, 
      headerName: 'IVA', 
      width: 130, 
      renderCell: ({ row, value }) => {
        const v = row?.taxAmount ?? value ?? 0;
        try { return Number(v).toLocaleString('es-CL'); } catch { return v; }
      } 
    },
    { 
      field: 'amount', sortable: true, 
      headerName: 'Total', 
      width: 130, 
      renderCell: ({ row, value }) => {
        const v = row?.amount ?? row?.total ?? value ?? 0;
        try { return Number(v).toLocaleString('es-CL'); } catch { return v; }
      } 
    },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);
  // orden por defecto: fecha descendente; el usuario puede ordenar por cualquier columna desde la cabecera
  const newestFirst = [...sales].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const sortedRows = useUrlSortedRows(newestFirst, columns);

  // Calculate totals
  const totals = {
    count: sales.length,
    netAmount: sales.reduce((sum, s) => sum + (s.netAmount || 0), 0),
    taxAmount: sales.reduce((sum, s) => sum + (s.taxAmount || 0), 0),
    totalAmount: sales.reduce((sum, s) => sum + (s.amount || 0), 0),
  };

  return (
    <div className="space-y-4">
      {/* Header with seller name */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h2 className="text-lg font-black text-slate-900">
          Ventas de: <span className="text-blue-600">{sellerName}</span>
        </h2>
        <p className="text-sm text-slate-600 font-bold mt-1">
          Total: {totals.count} venta{totals.count !== 1 ? 's' : ''} • 
          Monto: ${totals.totalAmount.toLocaleString('es-CL')}
        </p>
      </div>

      {/* DataGrid */}
      <div>
        <DataGrid
          columns={responsiveColumns}
          rows={sortedRows}
          enableSearch
          enablePagination
          showBorder={showBorder}
          height={'70vh'}
        />
      </div>

      {/* Summary Footer */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
        <div className="grid grid-cols-4 gap-4">
          <div>
            <p className="text-xs font-bold text-slate-600 uppercase">Total Neto</p>
            <p className="text-xl font-black text-slate-900">
              ${totals.netAmount.toLocaleString('es-CL')}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-600 uppercase">Total IVA</p>
            <p className="text-xl font-black text-slate-900">
              ${totals.taxAmount.toLocaleString('es-CL')}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-600 uppercase">Total General</p>
            <p className="text-xl font-black text-blue-600">
              ${totals.totalAmount.toLocaleString('es-CL')}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-600 uppercase">Cantidad</p>
            <p className="text-xl font-black text-slate-900">{totals.count}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
