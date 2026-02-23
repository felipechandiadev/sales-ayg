'use client';

import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import type { CreditNote } from '../types/sales.types';

interface Props {
  creditNotes: CreditNote[];
  loading?: boolean;
}

export function CreditNotesTable({ creditNotes, loading }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'createdAt', headerName: 'Fecha', type: 'dateTime' },
    { field: 'referenceDocument', headerName: 'Documento Ref.', width: 150 },
    { field: 'amount', headerName: 'Monto', type: 'number' },
  ];

  return (
    <DataGrid
      columns={columns}
      rows={creditNotes}
      loading={loading}
      enableSearch
      enablePagination
    />
  );
}
