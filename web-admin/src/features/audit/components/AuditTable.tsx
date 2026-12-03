'use client';

import { DataGrid, type DataGridColumn, Card } from '@felipechandiadev/ui';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';
import { DateTimeUtil } from '@/shared/utils/date-time.util';
import { auditActionLabel, type AuditLogEntry } from '../types/audit.types';
import { summarizeDetails } from '../utils/summarize-details';

interface Props {
  entries: AuditLogEntry[];
  /** Registros en todas las páginas: la tabla pagina contra el servidor. */
  totalRows: number;
}

const MOBILE_PRIORITY = ['createdAt', 'action', 'actorName'] as const;

export function AuditTable({ entries, totalRows }: Props) {
  const columns: DataGridColumn[] = [
    {
      field: 'createdAt', headerName: 'Fecha', width: 160,
      renderCell: ({ value }) => (value ? DateTimeUtil.format(value, 'dd-MM-yyyy HH:mm:ss') : '-'),
    },
    {
      field: 'actorName', headerName: 'Usuario', width: 170,
      renderCell: ({ row }) => (
        <div className="flex flex-col leading-tight py-1">
          <span className="text-sm text-gray-900">{row.actorName ?? 'Sistema'}</span>
          {row.actorRole && <span className="text-xs text-gray-500">{row.actorRole}</span>}
        </div>
      ),
    },
    {
      field: 'action', headerName: 'Acción', width: 240,
      renderCell: ({ row }) => (
        <div className="flex flex-col leading-tight py-1">
          <span className="text-sm text-gray-900">{auditActionLabel(row.action)}</span>
          <span className="text-xs text-gray-500">{row.action}</span>
        </div>
      ),
    },
    {
      field: 'entityId', headerName: 'Registro', width: 200,
      renderCell: ({ row }) => (row.entityType ? `${row.entityType} ${String(row.entityId ?? '').slice(0, 8)}` : '-'),
    },
    { field: 'detailsSummary', headerName: 'Detalle', flex: 1 },
    { field: 'ip', headerName: 'IP', width: 130 },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);
  const rows = entries.map((e) => ({ ...e, detailsSummary: summarizeDetails(e.details) }));

  return (
    <Card>
      <div className="p-4">
        <DataGrid columns={responsiveColumns} rows={rows} enablePagination totalRows={totalRows} />
      </div>
    </Card>
  );
}
