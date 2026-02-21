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
    {
      field: 'firstName',
      headerName: 'Nombre',
      flex: 1,
      valueGetter: (params) => params.row.person?.firstName || '',
    },
    {
      field: 'lastName',
      headerName: 'Apellido',
      flex: 1,
      valueGetter: (params) => params.row.person?.lastName || '',
    },
    {
      field: 'documentNumber',
      headerName: 'DNI',
      width: 120,
      valueGetter: (params) =>
        params.row.person?.documentNumber || params.row.person?.dni || '',
    },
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
        <DataGrid columns={columns} 
        onAddClick={onCreate} {...props} 
        />
        </div>
  );
};

export default CustomerDataGrid;
