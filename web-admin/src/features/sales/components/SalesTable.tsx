'use client';

import React, { useState } from 'react';
import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import { Badge } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import { ViewSaleOrderMediaDialog } from './ViewSaleOrderMediaDialog';
import type { Sale } from '../types/sales.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';

interface Props {
  sales: Sale[];
}

// Mapeo de estados con traducción y colores (idéntico al de SaleNotesTable)
const statusMap: Record<string, { label: string; variant: any }> = {
  OPEN: { label: 'Pendiente', variant: 'warning' },
  CONFIRMED: { label: 'Procesada', variant: 'success' },
  PENDING: { label: 'Pendiente', variant: 'warning' },
  PAID: { label: 'Pagada', variant: 'success' },
  VOIDED: { label: 'Anulada', variant: 'error' },
  ARCHIVED: { label: 'Archivada', variant: 'secondary' },
};

const getStatusBadge = (status: string) => {
  const config = statusMap[status] || { label: status, variant: 'secondary' };
  return config;
};

const MOBILE_PRIORITY = ['documentNumber', 'customerName', 'amount'] as const;

export function SalesTable({ sales }: Props) {
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false);
  const [selectedMediaSale, setSelectedMediaSale] = useState<Sale | null>(null);

  const handleOpenMedia = (sale: Sale) => {
    setSelectedMediaSale(sale);
    setMediaDialogOpen(true);
  };

  const handleCloseMedia = () => {
    setMediaDialogOpen(false);
    setSelectedMediaSale(null);
  };

  const ActionsCell: React.FC<{ row: Sale }> = ({ row }) => {
    const hasMedia = (row?.mediaCount ?? 0) > 0;

    return (
      <div className="flex gap-2 items-center">
        <IconButton
          icon="Paperclip"
          variant="basicSecondary"
          size="sm"
          disabled={!hasMedia}
          onClick={() => handleOpenMedia(row)}
          ariaLabel={`Ver archivos adjuntos (${row?.mediaCount ?? 0})`}
          title={hasMedia ? `${row?.mediaCount ?? 0} archivo(s) adjunto(s)` : 'Sin adjuntos'}
        />
      </div>
    );
  };

  const columns: DataGridColumn[] = [
    {
      field: 'createdAt',
      headerName: 'Fecha',
      width: 180,
      sortable: true,
      renderCell: ({ value }) => {
        if (!value) return '-';
        const date = new Date(value);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
      },
    },
    {
      field: 'documentNumber',
      headerName: 'Documento',
      width: 150,
      sortable: true,
    },
    {
      field: 'status',
      headerName: 'Estado',
      width: 140,
      sortable: true,
      renderCell: ({ value }) => {
        const statusConfig = getStatusBadge(value);
        return <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>;
      },
    },
    {
      field: 'customerName',
      headerName: 'Cliente',
      flex: 1,
      sortable: true,
    },
    {
      field: 'amount',
      headerName: 'Monto',
      width: 130,
      sortable: true,
      renderCell: ({ value }) => {
        try {
          return `$${Number(value).toLocaleString('es-CL')}`;
        } catch {
          return `$${value}`;
        }
      },
    },
    {
      field: 'actions',
      headerName: '',
      width: 80,
      sticky: true,
      actionComponent: (ActionsCell as any),
    },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  return (
    <>
      <div>
        <DataGrid
          columns={responsiveColumns}
          rows={sales}
          enableSearch
          enablePagination
          height={'80vh'}
          pinActionsColumn={true}
          actionsColumnField="actions"
        />
      </div>

      {selectedMediaSale && (
        <ViewSaleOrderMediaDialog
          isOpen={mediaDialogOpen}
          onClose={handleCloseMedia}
          media={selectedMediaSale.attachedMedia || []}
          documentNumber={selectedMediaSale.documentNumber}
        />
      )}
    </>
  );
}
