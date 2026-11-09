import React from 'react';
import { DataGrid, type DataGridColumn, type DataGridProps } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';

export interface CustomerDataGridProps extends Omit<DataGridProps, 'columns'> {
  onCreate?: () => void;
  onViewDetail?: (row: any) => void;
  onEdit?: (row: any) => void;
  onDelete?: (row: any) => void;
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
      headerName: 'RUT/DNI',
      width: 140,
      valueGetter: (params) => params.row.person?.documentNumber || '',
    },
    {
      field: 'email',
      headerName: 'Email',
      flex: 1.2,
      valueGetter: (params) => params.row.person?.email || '',
    },
    {
      field: 'phone',
      headerName: 'Teléfono',
      width: 130,
      valueGetter: (params) => params.row.person?.phone || '',
    },
    {
      field: 'currentBalance',
      headerName: 'Deuda',
      width: 120,
      type: 'number',
      renderType: 'currency',
      valueGetter: (params) => params.row.currentBalance || 0,
    },
    {
      field: 'creditLimit',
      headerName: 'Límite Crédito',
      width: 150,
      type: 'number',
      renderType: 'currency',
      valueGetter: (params) => params.row.creditLimit || 0,
    },
    {
      field: 'paymentTermsDays',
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
            icon="Pencil"
            variant="basicSecondary"
            size="sm"
            onClick={() => onEdit?.(row)}
          />
          <IconButton
            icon="Trash2"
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
