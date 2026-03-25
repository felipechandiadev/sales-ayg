"use client";

import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid';
import type { Payment } from '../types/payment.types';
import { formatCurrency, formatDateTime } from '../utils/payment.utils';

interface PaymentsTableProps {
  rows: Payment[];
  onSearchChange: (value: string) => void;
  onCreate: () => void;
}

export function PaymentsTable({ rows, onSearchChange, onCreate }: PaymentsTableProps) {
  const columns: DataGridColumn[] = [
    {
      field: 'supplier',
      headerName: 'Proveedor',
      flex: 1,
    },
    {
      field: 'amount',
      headerName: 'Monto',
      width: 170,
      align: 'right',
      valueGetter: ({ row }) => formatCurrency(row.amount),
    },
    {
      field: 'paymentDate',
      headerName: 'Fecha de pago',
      width: 170,
      valueGetter: ({ row }) => formatDateTime(row.paymentDate),
    },
    {
      field: 'createdAt',
      headerName: 'Registrado',
      width: 170,
      valueGetter: ({ row }) => formatDateTime(row.createdAt),
    },
  ];

  return (
    <DataGrid
      title="Pagos a Proveedores"
      columns={columns}
      rows={rows}
      onSearchChange={onSearchChange}
      onAddClick={onCreate}
    />
  );
}

export default PaymentsTable;
