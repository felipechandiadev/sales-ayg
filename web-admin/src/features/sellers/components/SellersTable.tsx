"use client";

import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import type { Seller } from '../types/seller.types';
import { formatCommissionPercentage, formatDateTime, getSellerDisplayName } from '../utils/seller.utils';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';

interface SellersTableProps {
  rows: Seller[];
  onSearchChange: (value: string) => void;
  onEditCommission: (seller: Seller) => void;
  onViewDetail: (seller: Seller) => void;
}

const MOBILE_PRIORITY = ['name', 'commissionPercentage'] as const;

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
            icon="Ellipsis"
            variant="basicSecondary"
            size="sm"
            onClick={() => onViewDetail(row)}
            ariaLabel="Ver detalle"
          />
          <IconButton
            icon="Pencil"
            variant="basicSecondary"
            size="sm"
            onClick={() => onEditCommission(row)}
            ariaLabel="Editar comisión"
          />
        </div>
      ),
    },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  return (
    <DataGrid
      title="Vendedores"
      columns={responsiveColumns}
          pinActionsColumn={true}
          actionsColumnField="actions"
      rows={rows}
      onSearchChange={onSearchChange}
    />
  );
}