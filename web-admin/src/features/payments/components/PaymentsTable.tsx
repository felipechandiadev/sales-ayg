"use client";

import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import type { Payment } from '../types/payment.types';
import { formatCurrency, formatDateTime } from '../utils/payment.utils';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';
import { useUrlSortedRows } from '@/shared/hooks/useUrlSortedRows';

interface PaymentsTableProps {
  rows: Payment[];
  onSearchChange: (value: string) => void;
  onCreate: () => void;
}

const MOBILE_PRIORITY = ['supplier', 'amount'] as const;

export function PaymentsTable({ rows, onSearchChange, onCreate }: PaymentsTableProps) {
  const columns: DataGridColumn[] = [
    {
      field: 'supplier', sortable: true,
      headerName: 'Proveedor',
      flex: 1,
    },
    {
      field: 'amount', sortable: true,
      headerName: 'Monto',
      width: 170,
      align: 'right',
      valueGetter: ({ row }) => formatCurrency(row.amount),
    },
    {
      field: 'paymentDate', sortable: true,
      headerName: 'Fecha de pago',
      width: 170,
      valueGetter: ({ row }) => formatDateTime(row.paymentDate),
    },
    {
      field: 'createdAt', sortable: true,
      headerName: 'Registrado',
      width: 170,
      valueGetter: ({ row }) => formatDateTime(row.createdAt),
    },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  const sortedRows = useUrlSortedRows(rows, columns);

  return (
    <DataGrid
      title="Pagos a Proveedores"
      columns={responsiveColumns}
      rows={sortedRows}
      onSearchChange={onSearchChange}
      onAddClick={onCreate}
    />
  );
}

export default PaymentsTable;
