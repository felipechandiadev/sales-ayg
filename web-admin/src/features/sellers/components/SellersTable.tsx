"use client";

import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid';
import IconButton from '@/shared/components/ui/IconButton/IconButton';
import type { Seller } from '../types/seller.types';
import { formatCommissionPercentage, formatDateTime, getSellerDisplayName } from '../utils/seller.utils';

interface SellersTableProps {
  rows: Seller[];
  onSearchChange: (value: string) => void;
  onEditCommission: (seller: Seller) => void;
  onViewDetail: (seller: Seller) => void;
}

export function SellersTable({ rows, onSearchChange, onEditCommission, onViewDetail }: SellersTableProps) {
  const columns: DataGridColumn[] = [
    {
      field: 'name',
      headerName: 'Nombre',
      flex: 1,
      valueGetter: ({ row }) => getSellerDisplayName(row.user),
    },
    {
      field: 'userName',
      headerName: 'Usuario',
      width: 180,
      valueGetter: ({ row }) => row.user?.userName ?? '-',
    },
    {
      field: 'mail',
      headerName: 'Correo',
      flex: 1,
      valueGetter: ({ row }) => row.user?.mail ?? '-',
    },
    {
      field: 'commissionPercentage',
      headerName: 'Comision',
      width: 130,
      align: 'right',
      valueGetter: ({ row }) => formatCommissionPercentage(row.commissionPercentage),
    },
    {
      field: 'updatedAt',
      headerName: 'Actualizado',
      width: 170,
      valueGetter: ({ row }) => formatDateTime(row.updatedAt),
    },
    {
      field: 'actions',
      headerName: 'Acciones',
      width: 140,
      sortable: false,
      filterable: false,
      actionComponent: ({ row }) => (
        <div className="flex gap-2">
          <IconButton
            icon="more_horiz"
            variant="basicSecondary"
            size="sm"
            onClick={() => onViewDetail(row)}
            ariaLabel="Ver detalle"
          />
          <IconButton
            icon="edit"
            variant="basicSecondary"
            size="sm"
            onClick={() => onEditCommission(row)}
            ariaLabel="Editar comisión"
          />
        </div>
      ),
    },
  ];

  return (
    <DataGrid
      title="Vendedores"
      columns={columns}
      rows={rows}
      onSearchChange={onSearchChange}
    />
  );
}