'use client';

import React, { useState } from 'react';
import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import { Button } from '@/shared/components/ui/Button/Button';
import IconButton from '@/shared/components/ui/IconButton/IconButton';
import PrintDialog from '@/shared/components/ui/PrintDialog';
import { ConvertToSaleDialog } from './ConvertToSaleDialog';
import SaleNotePrint from './SaleNotePrint';
import type { SaleNote } from '../types/sales.types';

interface Props {
  notes: SaleNote[];
  showBorder?: boolean;
  onConvertSuccess?: () => void;
}

export function SaleNotesTable({ notes, showBorder = false, onConvertSuccess }: Props) {
  const [printOpen, setPrintOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [selected, setSelected] = useState<SaleNote | null>(null);

  const handleOpenPrint = (note: SaleNote) => {
    // Fetch full transaction details (including metadata.items) from server proxy
    (async () => {
      try {
        const res = await fetch('/api/transactions/detail', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: note.id }),
        });

        if (!res.ok) {
          const t = await res.text();
          console.error('Failed to fetch transaction detail', t);
          setSelected(note);
          setPrintOpen(true);
          return;
        }

        const payload = await res.json();
        const detail = payload.data ?? payload;
        setSelected(detail as SaleNote);
      } catch (e) {
        console.error('Error fetching transaction detail', e);
        setSelected(note);
      } finally {
        setPrintOpen(true);
      }
    })();
  };

  const handleOpenConvert = (note: SaleNote) => {
    setSelected(note);
    setConvertOpen(true);
  };

  const handleClosePrint = () => {
    setPrintOpen(false);
    setSelected(null);
  };

  const handleCloseConvert = () => {
    setConvertOpen(false);
    setSelected(null);
  };

  const handleConvertSuccess = () => {
    setConvertOpen(false);
    setSelected(null);
    onConvertSuccess?.();
  };

  const PrintAction: React.FC<{ row: SaleNote }> = ({ row }) => (
    <div className="flex gap-2 items-center">
      <IconButton
        icon="print"
        variant="basicSecondary"
        size="sm"
        onClick={() => handleOpenPrint(row)}
        ariaLabel="Imprimir"
      />
      <IconButton
        icon="check_circle"
        variant="basicSecondary"
        size="sm"
        onClick={() => handleOpenConvert(row)}
        ariaLabel="Confirmar venta"
        className="text-green-600 hover:text-green-700"
      />
    </div>
  );

  const columns: DataGridColumn[] = [
    { field: 'createdAt', headerName: 'Fecha', type: 'dateTime' },
    { field: 'documentNumber', headerName: 'Documento', width: 150 },
    { field: 'customerName', headerName: 'Cliente', flex: 1 },
    { field: 'itemsCount', headerName: 'Ítems', width: 90, renderCell: ({ row, value }) => row?.itemsCount ?? value ?? 0 },
    { field: 'netAmount', headerName: 'Neto', width: 140, type: 'number', renderCell: ({ row, value }) => {
      const v = row?.netAmount ?? value ?? 0;
      try { return Number(v).toLocaleString('es-CL'); } catch { return v; }
    } },
    { field: 'taxAmount', headerName: 'IVA', width: 140, type: 'number', renderCell: ({ row, value }) => {
      const v = row?.taxAmount ?? value ?? 0;
      try { return Number(v).toLocaleString('es-CL'); } catch { return v; }
    } },
    { field: 'total', headerName: 'Total', type: 'number', renderCell: ({ row, value }) => {
      const v = row?.amount ?? value ?? 0;
      try { return Number(v).toLocaleString('es-CL'); } catch { return v; }
    } },
    { field: 'actions', headerName: 'Acciones', width: 180, actionComponent: (PrintAction as any) },
  ];

  return (
    <>
      <div>
        <DataGrid
          columns={columns}
          rows={notes}
          enableSearch
          enablePagination
          showBorder={showBorder}
          height={'80vh'}
        />
      </div>

      <PrintDialog open={printOpen} onClose={handleClosePrint} title="Nota de Venta" fileName={`nota-${selected?.documentNumber ?? ''}`}>
        <SaleNotePrint note={selected} />
      </PrintDialog>

      <ConvertToSaleDialog
        open={convertOpen}
        onClose={handleCloseConvert}
        saleNote={selected}
        onSuccess={handleConvertSuccess}
      />
    </>
  );
}
