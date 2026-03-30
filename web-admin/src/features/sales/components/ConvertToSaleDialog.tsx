'use client';

import React, { useState, useRef } from 'react';
import Dialog from '@/shared/components/ui/Dialog/Dialog';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import { Button } from '@/shared/components/ui/Button/Button';
import { Card } from '@/shared/components/ui/Card/Card';
import type { SaleNote } from '../types/sales.types';
import { convertSaleNoteToSaleAction } from '../actions/convert-sale-note-to-sale.action';

interface ConvertToSaleDialogProps {
  open: boolean;
  onClose: () => void;
  saleNote: SaleNote | null;
  onSuccess?: () => void;
}

export function ConvertToSaleDialog({ 
  open, 
  onClose, 
  saleNote,
  onSuccess 
}: ConvertToSaleDialogProps) {
  const [folioNumber, setFolioNumber] = useState('');
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type (PDF or image)
      const validTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
      if (!validTypes.includes(file.type)) {
        setError('El archivo debe ser PDF o imagen (PNG, JPG)');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('El archivo no debe exceder 5MB');
        return;
      }
      
      setInvoiceFile(file);
      setError(null);
    }
  };

  const handleConvert = async () => {
    if (!saleNote) return;
    
    if (!folioNumber.trim()) {
      setError('El folio de la factura es requerido');
      return;
    }

    if (!invoiceFile) {
      setError('Se debe adjuntar la factura (PDF o imagen)');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Create FormData to send file
      const formData = new FormData();
      formData.append('saleNoteId', saleNote.id);
      formData.append('folioNumber', folioNumber);
      formData.append('invoiceFile', invoiceFile);

      // Call the action
      const result = await convertSaleNoteToSaleAction(formData);

      if (result.success) {
        setFolioNumber('');
        setInvoiceFile(null);
        onClose();
        onSuccess?.();
      } else {
        setError(result.error || 'Error al convertir la nota de venta');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setFolioNumber('');
      setInvoiceFile(null);
      setError(null);
      onClose();
    }
  };

  if (!saleNote) return null;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Convertir Nota de Venta a Venta Confirmada"
      maxWidth="sm"
    >
      <div className="space-y-4">
        {/* Sale Note Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-2">
          <p className="text-sm font-semibold text-blue-900">Detalles de la Nota de Venta:</p>
          <p className="text-sm text-blue-800">
            <span className="font-medium">N° Documento:</span> {saleNote.documentNumber}
          </p>
          <p className="text-sm text-blue-800">
            <span className="font-medium">Cliente:</span> {saleNote.customerName}
          </p>
          <p className="text-sm text-blue-800">
            <span className="font-medium">Monto:</span> ${saleNote.amount?.toLocaleString('es-CL') || saleNote.total?.toLocaleString('es-CL')}
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-800">❌ {error}</p>
          </div>
        )}

        {/* Folio Input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Folio de Factura *
          </label>
          <TextField
            label=""
            value={folioNumber}
            onChange={(e) => {
              setFolioNumber(e.target.value);
              setError(null);
            }}
            placeholder="Ej: FAC-2026-001234"
            disabled={loading}
          />
        </div>

        {/* Invoice File Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Adjuntar Factura (PDF o Imagen) *
          </label>
          <div className="border border-dashed border-gray-300 rounded-lg p-3">
            <input
              type="file"
              onChange={handleFileChange}
              accept=".pdf,.png,.jpg,.jpeg"
              disabled={loading}
              className="w-full text-sm"
            />
            {invoiceFile && (
              <p className="text-sm text-green-700 mt-2">
                ✓ Archivo seleccionado: {invoiceFile.name}
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4">
          <Button
            variant="outlined"
            onClick={handleClose}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button
            variant="primary"
            onClick={handleConvert}
            disabled={loading || !folioNumber.trim() || !invoiceFile}
          >
            {loading ? 'Procesando...' : 'Confirmar Venta'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
