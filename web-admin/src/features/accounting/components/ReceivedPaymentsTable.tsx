'use client';

import React, { useState } from 'react';
import { DataGrid, type DataGridColumn } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import { ViewPaymentMediaDialog } from './ViewPaymentMediaDialog';
import type { Payment } from '../types/accounting.types';
import { useResponsiveColumns } from '@/shared/hooks/useResponsiveColumns';

interface Props {
  payments: Payment[];
}

const MOBILE_PRIORITY = ['documentNumber', 'amount'] as const;

export function ReceivedPaymentsTable({ payments }: Props) {
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  const handleOpenMedia = (payment: Payment) => {
    setSelectedPayment(payment);
    setMediaDialogOpen(true);
  };

  const handleCloseMedia = () => {
    setMediaDialogOpen(false);
    setSelectedPayment(null);
  };

  const ActionsCell: React.FC<{ row: Payment }> = ({ row }) => {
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
      field: 'documentNumber',
      headerName: 'N° Recibo',
      flex: 0.15,
      minWidth: 130,
    },
    {
      field: 'customerName',
      headerName: 'Cliente',
      flex: 0.25,
      minWidth: 180,
    },
    {
      field: 'amount',
      headerName: 'Monto',
      type: 'number',
      flex: 0.15,
      minWidth: 130,
      renderCell: ({ value }) => {
        if (typeof value === 'number') {
          return `$${value.toLocaleString('es-CL')}`;
        }
        return value;
      },
    },
    {
      field: 'paymentMethod',
      headerName: 'Método de Pago',
      flex: 0.2,
      minWidth: 140,
      renderCell: ({ value }) => {
        const methodMap: Record<string, string> = {
          cash: 'Efectivo',
          check: 'Cheque',
          transfer: 'Transferencia',
          card: 'Tarjeta',
          'N/A': 'N/A',
        };
        return methodMap[value as string] || value;
      },
    },
    {
      field: 'createdAt',
      headerName: 'Fecha',
      type: 'date',
      flex: 0.15,
      minWidth: 120,
      renderCell: ({ value }) => {
        if (typeof value === 'string') {
          return new Date(value).toLocaleDateString('es-CL');
        }
        return value;
      },
    },
    {
      field: 'status',
      headerName: 'Estado',
      flex: 0.1,
      minWidth: 100,
      renderCell: ({ value }) => {
        const statusMap: Record<string, string> = {
          pending: 'Pendiente',
          paid: 'Pagado',
          voided: 'Anulado',
          open: 'Abierto',
        };
        return statusMap[value as string] || value;
      },
    },
    {
      field: 'actions',
      headerName: 'Acciones',
      flex: 0.1,
      minWidth: 100,
      sortable: false,
      renderCell: (params) => <ActionsCell row={params.row} />,
    },
  ];
  const responsiveColumns = useResponsiveColumns(columns, MOBILE_PRIORITY);

  return (
    <>
      <DataGrid
        columns={responsiveColumns}
          pinActionsColumn={true}
          actionsColumnField="actions"
        rows={payments}
        enableSearch
        enablePagination
      />
      {selectedPayment && (
        <ViewPaymentMediaDialog
          isOpen={mediaDialogOpen}
          onClose={handleCloseMedia}
          media={selectedPayment.attachedMedia || []}
          documentNumber={selectedPayment.documentNumber}
        />
      )}
    </>
  );
}
