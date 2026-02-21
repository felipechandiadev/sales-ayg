import React from 'react';
import DataGrid, { DataGridColumn, DataGridProps } from '@/shared/components/ui/DataGrid';
import IconButton from '@/shared/components/ui/IconButton/IconButton';

export interface CustomerDataGridProps extends Omit<DataGridProps, 'columns'> {
  onCreate?: () => void;
  onEdit?: (row: any) => void;
  onDelete?: (row: any) => void;
}

export const CustomerDataGrid: React.FC<CustomerDataGridProps> = ({
  onCreate,
  onEdit,
  onDelete,
  ...props
}) => {
  const columns: DataGridColumn[] = [
    { field: 'firstName', headerName: 'Nombre', flex: 1 },
    { field: 'lastName', headerName: 'Apellido', flex: 1 },
    { field: 'documentNumber', headerName: 'DNI', width: 120 },
    { field: 'currentBalance', headerName: 'Saldo', type: 'number', renderType: 'currency' },
    {
      field: 'actions',
      headerName: 'Acciones',
      sortable: false,
      filterable: false,
      actionComponent: ({ row }) => (
        <>
          <IconButton
            icon="edit"
            variant="basicSecondary"
            size="sm"
            onClick={() => onEdit?.(row)}
          />
          <IconButton
            icon="delete"
            variant="basicSecondary"
            size="sm"
            onClick={() => onDelete?.(row)}
          />
        </>
      ),
    },
  ];

  return (
    <div className="w-full">
      <div className="flex justify-between mb-4">
        {onCreate && (
          <IconButton icon="add" variant="ghost" onClick={onCreate} />
        )}
      </div>
      <DataGrid columns={columns} {...props} />
    </div>
  );
};

export default CustomerDataGrid;
