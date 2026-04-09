'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import DataGrid, { DataGridColumn } from '@/shared/components/ui/DataGrid/DataGrid';
import PrintDialog from '@/shared/components/ui/PrintDialog';
import Badge from '@/shared/components/ui/Badge/Badge';
import Alert from '@/shared/components/ui/Alert/Alert';
import DeleteBaseForm from '@/shared/components/ui/BaseForm/DeleteBaseForm';
import SaleNotePrint from './SaleNotePrint';
import IconButton from '@/shared/components/ui/IconButton/IconButton';
import { ViewSaleOrderMediaDialog } from './ViewSaleOrderMediaDialog';
import { ConvertSaleOrderToSaleDialog } from './ConvertSaleOrderToSaleDialog';
import { voidSaleNoteAction } from '../actions/void-sale-note.action';
import { useExportSalesNotesExcel } from '../hooks/useExportSalesNotesExcel';
import type { SaleNote } from '../types/sales.types';

interface Props {
  notes: SaleNote[];
  total?: number;
  page?: number;
  limit?: number;
  showBorder?: boolean;
  onConvertSuccess?: () => void;
}

// Mapeo de estados con traducción y colores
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

export function SaleNotesTable({ notes, total = 0, page = 1, limit = 25, showBorder = false, onConvertSuccess }: Props) {
  const queryClient = useQueryClient();
  const { handleExport: exportToExcel } = useExportSalesNotesExcel();
  const [printOpen, setPrintOpen] = useState(false);
  const [selected, setSelected] = useState<SaleNote | null>(null);
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false);
  const [selectedMediaNote, setSelectedMediaNote] = useState<SaleNote | null>(null);
  const [convertDialogOpen, setConvertDialogOpen] = useState(false);
  const [selectedForConvert, setSelectedForConvert] = useState<SaleNote | null>(null);
  
  // Estado para diálogo de confirmación de anulación
  const [voidDialogOpen, setVoidDialogOpen] = useState(false);
  const [selectedForVoid, setSelectedForVoid] = useState<SaleNote | null>(null);
  const [voidLoading, setVoidLoading] = useState(false);
  const [voidErrors, setVoidErrors] = useState<string[]>([]);
  const [voidSuccess, setVoidSuccess] = useState<string | null>(null);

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

  const handleClosePrint = () => {
    setPrintOpen(false);
    setSelected(null);
  };

  const handleOpenMedia = (note: SaleNote) => {
    setSelectedMediaNote(note);
    setMediaDialogOpen(true);
  };

  const handleCloseMedia = () => {
    setMediaDialogOpen(false);
    setSelectedMediaNote(null);
  };

  const handleOpenConvertDialog = (note: SaleNote) => {
    // Only allow conversion if not already converted (status is not CONFIRMED)
    if (note.status === 'CONFIRMED' || note.status === 'PAID') {
      console.warn('Cannot convert already converted sale order');
      return;
    }
    setSelectedForConvert(note);
    setConvertDialogOpen(true);
  };

  const handleCloseConvertDialog = () => {
    setConvertDialogOpen(false);
    setSelectedForConvert(null);
  };

  const handleOpenVoidDialog = (note: SaleNote) => {
    setSelectedForVoid(note);
    setVoidDialogOpen(true);
    setVoidErrors([]);
  };

  const handleCloseVoidDialog = () => {
    setVoidDialogOpen(false);
    setSelectedForVoid(null);
    setVoidErrors([]);
    setVoidLoading(false);
  };

  const handleConfirmVoid = async () => {
    if (!selectedForVoid) return;

    setVoidLoading(true);
    setVoidErrors([]);

    try {
      const result = await voidSaleNoteAction(selectedForVoid.id);
      
      if (result.success) {
        setVoidSuccess(result.message || `Nota de venta ${selectedForVoid.documentNumber} anulada`);
        // Refetch the sale notes table
        queryClient.invalidateQueries({ queryKey: ['sale-notes'] });
        // Cerrar diálogo después de éxito
        handleCloseVoidDialog();
        // Clear success message after 3 seconds
        setTimeout(() => setVoidSuccess(null), 3000);
      } else {
        setVoidErrors([result.error || 'Error al anular la nota']);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido';
      setVoidErrors([message]);
    } finally {
      setVoidLoading(false);
    }
  };

  const handleConvertSuccess = (invoiceNumber: string) => {
    console.log('[SaleNotesTable] Conversion successful:', invoiceNumber);
    // Refetch the sale notes table
    queryClient.invalidateQueries({ queryKey: ['sale-notes'] });
    // Call parent callback if provided
    onConvertSuccess?.();
  };

  const handleExportExcel = async () => {
    try {
      console.log('[SaleNotesTable] Starting Excel export...');
      await exportToExcel();
      console.log('[SaleNotesTable] Excel export completed');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido';
      console.error('[SaleNotesTable] Excel export failed:', message);
      // Optionally show an error toast/alert here if needed
      // For now, errors are logged to console
    }
  };

  const PrintAction: React.FC<{ row: SaleNote }> = ({ row }) => {
    const isConverted = row.status === 'CONFIRMED' || row.status === 'PAID';
    const isVoided = row.status === 'VOIDED';
    const isProcessed = isConverted || isVoided;
    
    return (
      <div className="flex gap-2 items-center">
        <IconButton
          icon="attachment"
          variant="basicSecondary"
          size="sm"
          disabled={(row?.mediaCount ?? 0) === 0}
          onClick={() => handleOpenMedia(row)}
          ariaLabel={`Ver archivos adjuntos (${row?.mediaCount ?? 0})`}
          title={`${row?.mediaCount ?? 0} archivo(s) adjunto(s)`}
        />
        <IconButton
          icon="print"
          variant="basicSecondary"
          size="sm"
          onClick={() => handleOpenPrint(row)}
          ariaLabel="Imprimir"
        />
        <IconButton
          icon="check"
          variant="basicSecondary"
          size="sm"
          disabled={isConverted}
          onClick={() => handleOpenConvertDialog(row)}
          ariaLabel="Generar Factura"
          title={isConverted ? 'Ya convertida' : 'Generar Factura'}
        />
        <IconButton
          icon="delete"
          variant="basicSecondary"
          size="sm"
          disabled={isProcessed}
          onClick={() => handleOpenVoidDialog(row)}
          ariaLabel="Anular nota"
          title={isProcessed ? 'No se puede anular' : 'Anular nota de venta'}
        />
      </div>
    );
  };

  const columns: DataGridColumn[] = [
    { field: 'createdAt', headerName: 'Fecha', width: 180, sortable: true, renderCell: ({ value }) => {
      if (!value) return '-';
      const date = new Date(value);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
    }},
    { field: 'documentNumber', headerName: 'Folio', width: 120, sortable: true },
    { field: 'invoiceFolio', headerName: 'Folio Factura', width: 130, sortable: true, renderCell: ({ value }) => value || '-' },
    { field: 'status', headerName: 'Estado', width: 140, renderCell: ({ value }) => {
      const statusConfig = getStatusBadge(value);
      return <Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>;
    }},
    { field: 'customerName', headerName: 'Cliente', width: 240, sortable: true },
    { field: 'sellerName', headerName: 'Vendedor', width: 210, sortable: true, renderCell: ({ value }) => value || '-' },
    { field: 'netAmount', headerName: 'Neto', width: 130, sortable: true, renderCell: ({ row, value }) => {
      const v = row?.netAmount ?? value ?? 0;
      try { return `$${Number(v).toLocaleString('es-CL')}`; } catch { return `$${v}`; }
    } },
    { field: 'taxAmount', headerName: 'IVA', width: 130, sortable: true, renderCell: ({ row, value }) => {
      const v = row?.taxAmount ?? value ?? 0;
      try { return `$${Number(v).toLocaleString('es-CL')}`; } catch { return `$${v}`; }
    } },
    { field: 'amount', headerName: 'Total', width: 130, sortable: true, renderCell: ({ row, value }) => {
      const v = row?.amount ?? row?.total ?? value ?? 0;
      try { return `$${Number(v).toLocaleString('es-CL')}`; } catch { return `$${v}`; }
    } },
    { field: 'actions', headerName: '', width: 220, sticky: true, actionComponent: (PrintAction as any) },
  ];

  return (
    <>
      <div>
        {voidSuccess && <Alert variant="success">{voidSuccess}</Alert>}
        
        <DataGrid
          columns={columns}
          rows={notes}
          totalRows={total}
          enableSearch
          enablePagination
          showBorder={showBorder}
          height={'80vh'}
          pinActionsColumn={true}
          actionsColumnField="actions"
          onExportExcel={handleExportExcel}
        />
      </div>

      <PrintDialog open={printOpen} onClose={handleClosePrint} title="Nota de Venta" fileName={`nota-${selected?.documentNumber ?? ''}`}>
        <SaleNotePrint note={selected} />
      </PrintDialog>

      {selectedMediaNote && (
        <ViewSaleOrderMediaDialog
          isOpen={mediaDialogOpen}
          onClose={handleCloseMedia}
          media={selectedMediaNote.attachedMedia || []}
          documentNumber={selectedMediaNote.documentNumber}
        />
      )}

      {selectedForConvert && (
        <ConvertSaleOrderToSaleDialog
          isOpen={convertDialogOpen}
          saleOrder={selectedForConvert}
          onClose={handleCloseConvertDialog}
          onSuccess={handleConvertSuccess}
        />
      )}

      {/* Diálogo de confirmación para anular nota de venta */}
      {voidDialogOpen && selectedForVoid && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <DeleteBaseForm
              title="Anular Nota de Venta"
              subtitle={`Folio: ${selectedForVoid.documentNumber}`}
              message={`¿Estás seguro que deseas anular la nota de venta ${selectedForVoid.documentNumber}? Esta acción no se puede deshacer.`}
              onSubmit={handleConfirmVoid}
              onCancel={handleCloseVoidDialog}
              isSubmitting={voidLoading}
              submitLabel="Anular"
              cancelButton={true}
              cancelButtonText="Cancelar"
              errors={voidErrors}
            />
          </div>
        </div>
      )}
    </>
  );
}
