'use client';

import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import type { Sale } from '../types/accounting.types';

interface Props {
  sales: Sale[];
}

export function SalesTable({ sales }: Props) {
  const columns: DataGridColumn[] = [
    {
      field: 'invoiceFolio',
      headerName: 'Folio Factura',
      flex: 0.1,
      minWidth: 100,
      renderCell: ({ value }) => {
        return value || '-';
      },
    },
    {
      field: 'documentNumber',
      headerName: 'Folio Venta',
      flex: 0.12,
      minWidth: 120,
    },
    {
      field: 'customerName',
      headerName: 'Cliente',
      flex: 0.2,
      minWidth: 160,
    },
    {
      field: 'sellerName',
      headerName: 'Vendedor',
      flex: 0.15,
      minWidth: 130,
    },
    {
      field: 'itemsCount',
      headerName: 'N° Items',
      type: 'number',
      flex: 0.08,
      minWidth: 80,
    },
    {
      field: 'netAmount',
      headerName: 'Neto',
      type: 'number',
      flex: 0.1,
      minWidth: 100,
      renderCell: ({ value }) => {
        if (typeof value === 'number') {
          return `$${value.toLocaleString('es-CL')}`;
        }
        return value;
      },
    },
    {
      field: 'taxAmount',
      headerName: 'IVA',
      type: 'number',
      flex: 0.1,
      minWidth: 90,
      renderCell: ({ value }) => {
        if (typeof value === 'number') {
          return `$${value.toLocaleString('es-CL')}`;
        }
        return value;
      },
    },
    {
      field: 'amount',
      headerName: 'Total',
      type: 'number',
      flex: 0.11,
      minWidth: 100,
      renderCell: ({ value }) => {
        if (typeof value === 'number') {
          return `$${value.toLocaleString('es-CL')}`;
        }
        return value;
      },
    },
    {
      field: 'createdAt',
      headerName: 'Fecha',
      type: 'date',
      flex: 0.11,
      minWidth: 100,
      renderCell: ({ value }) => {
        if (typeof value === 'string') {
          return new Date(value).toLocaleDateString('es-CL');
        }
        return value;
      },
    },
    {
      field: 'status',
      headerName: 'Estado',
      flex: 0.06,
      minWidth: 90,
      renderCell: ({ value }) => {
        const statusMap: Record<string, string> = {
          confirmed: 'Confirmada',
          pending: 'Pendiente',
          cancelled: 'Cancelada',
          completed: 'Completada',
        };
        return statusMap[value as string] || value;
      },
    },
  ];

  return (
    <div className="h-[85vh]">
      <DataGrid
        columns={columns}
        rows={sales}
        enableSearch
        enablePagination
      />
    </div>
  );
}
