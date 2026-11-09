'use client';

import React, { useState } from 'react';
import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import { Badge } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import { ViewSaleOrderMediaDialog } from '@/features/sales/components/ViewSaleOrderMediaDialog';
import type { Sale } from '../types/accounting.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';

interface Props {
  sales: Sale[];
  total?: number;
  page?: number;
  limit?: number;
}

// Mapeo de estados con traducción y colores
const statusMap: Record<string, { label: string; variant: any }> = {
  CONFIRMED: { label: 'Procesada', variant: 'secondary' },
  PENDING: { label: 'Pendiente', variant: 'warning' },
  PAID: { label: 'Pagada', variant: 'success' },
  VOIDED: { label: 'Anulada', variant: 'error' },
  ARCHIVED: { label: 'Archivada', variant: 'secondary' },
  confirmed: { label: 'Procesada', variant: 'secondary' },
  pending: { label: 'Pendiente', variant: 'warning' },
  paid: { label: 'Pagada', variant: 'success' },
  cancelled: { label: 'Cancelada', variant: 'error' },
  completed: { label: 'Completada', variant: 'success' },
  partial: { label: 'Pago Parcial', variant: 'warning' },
};

const getStatusBadge = (status: string) => {
  const config = statusMap[status] || { label: status, variant: 'secondary' };
  return config;
};

const MOBILE_PRIORITY = ['documentNumber', 'customerName', 'amount'] as const;

export function SalesTable({ sales, total = 0, page = 1, limit = 25 }: Props) {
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
      field: 'invoiceFolio',
      headerName: 'Folio Factura',
      width: 130,
      sortable: true,
      renderCell: ({ value }) => value || '-',
    },
    {
      field: 'documentNumber',
      headerName: 'Folio Venta',
      width: 130,
      sortable: true,
    },
    {
      field: 'saleOrderDocumentNumber',
      headerName: 'Folio Nota',
      width: 130,
      sortable: true,
      renderCell: ({ value }) => value || '-',
    },
    {
      field: 'customerName',
      headerName: 'Cliente',
      width: 250,
      sortable: true,
      renderCell: ({ value }) => value || '-',
    },
    {
      field: 'sellerName',
      headerName: 'Vendedor',
      width: 180,
      sortable: true,
      renderCell: ({ value }) => value || '-',
    },
    {
      field: 'netAmount',
      headerName: 'Neto',
      type: 'number',
      width: 120,
      sortable: true,
      renderCell: ({ value }) => {
        if (typeof value === 'number') {
          return `$${value.toLocaleString('es-CL')}`;
        }
        return value;
      },
    },
    {
      field: 'taxAmount',
      headerName: 'IVA',
      type: 'number',
      width: 120,
      sortable: true,
      renderCell: ({ value }) => {
        if (typeof value === 'number') {
          return `$${value.toLocaleString('es-CL')}`;
        }
        return value;
      },
    },
    {
      field: 'amount',
      headerName: 'Total',
      type: 'number',
      width: 120,
      sortable: true,
      renderCell: ({ value }) => {
        if (typeof value === 'number') {
          return `$${value.toLocaleString('es-CL')}`;
        }
        return value;
      },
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
          totalRows={total}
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
