'use client';

import React, { useState } from 'react';
import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import { Button } from '@/shared/components/ui/Button/Button';
import PrintDialog from '@/shared/components/ui/PrintDialog';
import SaleNotePrint from './SaleNotePrint';
import type { SaleNote } from '../types/sales.types';

interface Props {
  notes: SaleNote[];
  showBorder?: boolean;
}

export function SaleNotesTable({ notes, showBorder = false }: Props) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<SaleNote | null>(null);

  const handleOpen = (note: SaleNote) => {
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
          setOpen(true);
          return;
        }

        const payload = await res.json();
        const detail = payload.data ?? payload;
        setSelected(detail as SaleNote);
      } catch (e) {
        console.error('Error fetching transaction detail', e);
        setSelected(note);
      } finally {
        setOpen(true);
      }
    })();
  };

  const handleClose = () => {
    setOpen(false);
    setSelected(null);
  };

  const PrintAction: React.FC<{ row: SaleNote }> = ({ row }) => (
    <div className="flex gap-2 items-center">
      <Button size="sm" variant="secondary" onClick={() => handleOpen(row)}>
        Imprimir
      </Button>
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
    { field: 'actions', headerName: 'Acciones', width: 140, actionComponent: (PrintAction as any) },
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

      <PrintDialog open={open} onClose={handleClose} title="Nota de Venta" fileName={`nota-${selected?.documentNumber ?? ''}`}>
        <SaleNotePrint note={selected} />
      </PrintDialog>
    </>
  );
}
