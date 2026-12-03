import React from 'react';
import { DataGrid, type DataGridColumn, type DataGridProps } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';
import type { Customer } from '../types/customer.types';

/** Fila de cliente que muestra la tabla. */
export type CustomerRow = Customer;

export interface CustomerDataGridProps extends Omit<DataGridProps, 'columns'> {
  onCreate?: () => void;
  onViewDetail?: (row: CustomerRow) => void;
  onEdit?: (row: CustomerRow) => void;
  onDelete?: (row: CustomerRow) => void;
}

const MOBILE_PRIORITY = ['name', 'currentBalance'] as const;

export const CustomerDataGrid: React.FC<CustomerDataGridProps> = ({
  onCreate,
  onViewDetail,
  onEdit,
  onDelete,
  ...props
}) => {
  const columns: DataGridColumn[] = [
    {
      field: 'name',
      sortable: true,
      headerName: 'Cliente',
      flex: 1.5,
      valueGetter: (params) => {
        const person = params.row.person;
        if (!person) return '';
        if (person.type === 'COMPANY') {
          return person.businessName || '';
        }
        return `${person.firstName || ''} ${person.lastName || ''}`.trim();
      },
    },
    {
      field: 'documentNumber',
      sortable: true,
      headerName: 'RUT/DNI',
      width: 140,
      valueGetter: (params) => params.row.person?.documentNumber || '',
    },
    {
      field: 'email',
      sortable: true,
      headerName: 'Email',
      flex: 1.2,
      valueGetter: (params) => params.row.person?.email || '',
    },
    {
      field: 'phone',
      sortable: true,
      headerName: 'Teléfono',
      width: 130,
      valueGetter: (params) => params.row.person?.phone || '',
    },
    {
      field: 'currentBalance',
      sortable: true,
      headerName: 'Deuda',
      width: 120,
      type: 'number',
      renderCell: ({ value }) => `$${Number(value || 0).toLocaleString('es-CL')}`,
      valueGetter: (params) => params.row.currentBalance || 0,
    },
    {
      field: 'creditLimit',
      sortable: true,
      headerName: 'Límite Crédito',
      width: 150,
      type: 'number',
      renderCell: ({ value }) => `$${Number(value || 0).toLocaleString('es-CL')}`,
      valueGetter: (params) => params.row.creditLimit || 0,
    },
    {
      field: 'paymentTermsDays',
      sortable: true,
      headerName: 'Plazo (días)',
      width: 120,
      valueGetter: (params) => params.row.paymentTermsDays || 0,
    },
    {
      field: 'actions',
      headerName: 'Acciones',
      sortable: false,
      filterable: false,
      width: 130,
      actionComponent: ({ row }) => (
        <div className="flex gap-2">
          <IconButton
            icon="Ellipsis"
            variant="basicSecondary"
            size="sm"
            onClick={() => onViewDetail?.(row)}
            ariaLabel="Ver detalle"
          />
          <IconButton
            icon="Pencil" ariaLabel="Editar cliente"
            variant="basicSecondary"
            size="sm"
            onClick={() => onEdit?.(row)}
          />
          <IconButton
            icon="Trash2" ariaLabel="Eliminar cliente"
            variant="basicSecondary"
            size="sm"
            onClick={() => onDelete?.(row)}
          />
        </div>
      ),
    },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  return (
    <div className="w-full">
      <DataGrid columns={responsiveColumns}
          pinActionsColumn={true}
          actionsColumnField="actions" onAddClick={onCreate} {...props} />
    </div>
  );
};

export default CustomerDataGrid;
