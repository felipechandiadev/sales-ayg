'use client';

import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import type { CreditNote } from '../types/sales.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';
import { useUrlSortedRows } from '@/shared/hooks/useUrlSortedRows';
import { DateTimeUtil } from '@/shared/utils/date-time.util';

interface Props {
  creditNotes: CreditNote[];
  /** Notas en todas las páginas: la tabla pagina contra el servidor. */
  totalRows?: number;
}

const MOBILE_PRIORITY = ['referenceDocument', 'amount'] as const;

export function CreditNotesTable({ creditNotes, totalRows }: Props) {
  const columns: DataGridColumn[] = [
    {
      field: 'createdAt',
      sortable: true,
      headerName: 'Fecha',
      type: 'dateTime',
      renderCell: ({ value }) => (value ? DateTimeUtil.format(value, 'dd-MM-yyyy') : '-'),
    },
    { field: 'referenceDocument', sortable: true, headerName: 'Documento Ref.', width: 150 },
    { field: 'amount', sortable: true, headerName: 'Monto', type: 'number' },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  const sortedRows = useUrlSortedRows(creditNotes, columns);

  return (
    <DataGrid
      columns={responsiveColumns}
      rows={sortedRows}
      enableSearch
      enablePagination
      totalRows={totalRows}
    />
  );
}
