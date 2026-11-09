'use client';

import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import type { CreditNote } from '../types/sales.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';

interface Props {
  creditNotes: CreditNote[];
}

const MOBILE_PRIORITY = ['referenceDocument', 'amount'] as const;

export function CreditNotesTable({ creditNotes }: Props) {
  const columns: DataGridColumn[] = [
    { field: 'createdAt', headerName: 'Fecha', type: 'dateTime' },
    { field: 'referenceDocument', headerName: 'Documento Ref.', width: 150 },
    { field: 'amount', headerName: 'Monto', type: 'number' },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  return (
    <DataGrid
      columns={responsiveColumns}
      rows={creditNotes}
      enableSearch
      enablePagination
    />
  );
}
