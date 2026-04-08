'use client';

import React, { useState, useMemo } from 'react';
import { X, Plus, Trash2, FileUp } from 'lucide-react';
import Dialog from '@/shared/components/ui/Dialog/Dialog';
import { Button } from '@/shared/components/ui/Button/Button';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import Alert from '@/shared/components/ui/Alert/Alert';
import type { SaleNote } from '../types/sales.types';
import { useConvertSaleOrder } from '../hooks/useConvertSaleOrder';

export interface ConvertSaleOrderToSaleDialogProps {
  isOpen: boolean;
  saleOrder: SaleNote | null;
  onClose: () => void;
  onSuccess: (invoiceNumber: string) => void;
}

interface PaymentTermRow {
  id: string;
  dueDate: string;
  amount: number;
  paymentMethod: 'CASH' | 'TRANSFER' | 'CHECK' | 'DEBIT' | 'CREDIT' | 'INTERNAL_CREDIT';
  metadata?: Record<string, any>;
}

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Efectivo' },
  { value: 'TRANSFER', label: 'Transferencia' },
  { value: 'CHECK', label: 'Cheque' },
  { value: 'DEBIT', label: 'Débito' },
  { value: 'CREDIT', label: 'Crédito' },
  { value: 'INTERNAL_CREDIT', label: 'Crédito Interno' },
];

export function ConvertSaleOrderToSaleDialog({
  isOpen,
  saleOrder,
  onClose,
  onSuccess,
}: ConvertSaleOrderToSaleDialogProps) {
  const { convert, isPending, error } = useConvertSaleOrder();
  const [paymentTerms, setPaymentTerms] = useState<PaymentTermRow[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  // Auto-initialize payment terms on dialog open
  React.useEffect(() => {
    if (isOpen && saleOrder && paymentTerms.length === 0) {
      // Add one default term covering full amount
      const today = new Date().toISOString().split('T')[0];
      const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      setPaymentTerms([
        {
          id: '1',
          dueDate: nextMonth,
          amount: saleOrder.amount ?? 0,
          paymentMethod: 'TRANSFER',
        },
      ]);
    }
  }, [isOpen, saleOrder]);

  // Validation: sum of payment terms
  const totalPaymentTerms = useMemo(
    () => paymentTerms.reduce((sum, term) => sum + term.amount, 0),
    [paymentTerms]
  );

  const isValidTerms = saleOrder && Math.abs(totalPaymentTerms - (saleOrder.amount ?? 0)) < 0.01;
  const isValidForm = isValidTerms && paymentTerms.length > 0;

  const handleAddTerm = () => {
    const newId = String(Math.max(0, ...paymentTerms.map(t => parseInt(t.id)))) + 1;
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    setPaymentTerms([
      ...paymentTerms,
      {
        id: newId,
        dueDate: nextMonth,
        amount: 0,
        paymentMethod: 'TRANSFER',
      },
    ]);
  };

  const handleRemoveTerm = (id: string) => {
    if (paymentTerms.length > 1) {
      setPaymentTerms(paymentTerms.filter(t => t.id !== id));
    } else {
      setFormError('Debe haber al menos un término de pago');
    }
  };

  const handleTermChange = (id: string, field: keyof PaymentTermRow, value: any) => {
    setPaymentTerms(
      paymentTerms.map(term =>
        term.id === id ? { ...term, [field]: value } : term
      )
    );
    setFormError(null);
  };

  const handleAutoSplit = () => {
    if (!saleOrder || paymentTerms.length === 0) return;
    
    const amountPerTerm = (saleOrder.amount ?? 0) / paymentTerms.length;
    const newTerms = paymentTerms.map((term, index) => ({
      ...term,
      amount: index === paymentTerms.length - 1 
        ? (saleOrder.amount ?? 0) - (amountPerTerm * (paymentTerms.length - 1))
        : amountPerTerm,
    }));
    
    setPaymentTerms(newTerms);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setFormError(null);
    } else if (selectedFile) {
      setFormError('Solo se permiten archivos PDF');
    }
  };

  const handleSubmit = async () => {
    if (!isValidForm) {
      setFormError('Verifica los términos de pago');
      return;
    }

    if (!invoiceNumber.trim()) {
      setFormError('El Folio de Factura es requerido');
      return;
    }

    if (!saleOrder) {
      setFormError('Nota de venta no seleccionada');
      return;
    }

    try {
      const result = await convert({
        saleOrderId: saleOrder.id,
        invoiceNumber: invoiceNumber.trim(),
        paymentTerms: paymentTerms.map(term => ({
          dueDate: term.dueDate,
          amount: term.amount,
          paymentMethod: term.paymentMethod,
        })),
        file,
      });

      onSuccess(result);
      handleClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error al generar factura');
    }
  };

  const handleClose = () => {
    setPaymentTerms([]);
    setFile(null);
    setInvoiceNumber('');
    setFormError(null);
    onClose();
  };

  if (!saleOrder) return null;

  // Validate sale order status - only OPEN can be converted
  const canConvert = saleOrder.status === 'OPEN';

  return (
    <Dialog open={isOpen} onClose={handleClose} title="Generar Venta" size="lg">
      <div className="space-y-6">
        {/* Status validation alert */}
        {!canConvert && (
          <Alert variant="error">
            Esta nota de venta no puede ser convertida. Solo se pueden convertir notas en estado "Pendiente" (OPEN).
          </Alert>
        )}

        {/* Información de Nota de Venta */}
        <div className="bg-gray-50 rounded-lg p-4 space-y-2">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">Cliente</p>
              <p className="font-medium">{saleOrder.customerName}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Número Nota</p>
              <p className="font-medium">{saleOrder.documentNumber}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Monto Total</p>
              <p className="font-medium text-lg text-blue-600">
                ${(saleOrder.amount ?? 0).toLocaleString('es-CL')}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Estado</p>
              <span className="inline-block px-3 py-1 rounded-full text-sm font-medium bg-amber-100 text-amber-800">
                {saleOrder.status === 'OPEN' ? 'Pendiente' : saleOrder.status}
              </span>
            </div>
          </div>
        </div>

        {/* Errores */}
        {formError && <Alert variant="error">{formError}</Alert>}
        {error && <Alert variant="error">{error}</Alert>}

        {/* Folio de Factura */}
        <div>
          <label className="text-sm font-medium text-gray-900">Folio Factura *</label>
          <input
            type="text"
            placeholder="Ej: VTA-000123"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value.toUpperCase())}
            disabled={isPending}
            className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Términos de Pago */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Términos de pago</h3>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleAutoSplit}
              disabled={paymentTerms.length === 0 || isPending}
            >
              Dividir por igual
            </Button>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {paymentTerms.map((term, index) => (
              <div key={term.id} className="flex gap-2 items-end">
                <div className="flex-1">
                  <label className="text-xs text-gray-600">Fecha Vencimiento</label>
                  <input
                    type="date"
                    value={term.dueDate}
                    onChange={(e) => handleTermChange(term.id, 'dueDate', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    disabled={isPending}
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-gray-600">Monto</label>
                  <input
                    type="number"
                    step="1"
                    value={term.amount}
                    onChange={(e) => handleTermChange(term.id, 'amount', parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    disabled={isPending}
                  />
                </div>
                <div className="flex-1">
                  <label className="text-xs text-gray-600">Método Pago</label>
                  <select
                    value={term.paymentMethod}
                    onChange={(e) => handleTermChange(term.id, 'paymentMethod', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    disabled={isPending}
                  >
                    {PAYMENT_METHODS.map(m => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => handleRemoveTerm(term.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-md"
                  disabled={isPending || paymentTerms.length === 1}
                  title="Eliminar término"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>

          {/* Add Row Button */}
          <button
            onClick={handleAddTerm}
            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 disabled:text-gray-400"
            disabled={isPending}
          >
            <Plus size={16} />
            Agregar término
          </button>

          {/* Validation Message */}
          <div className={`text-sm font-medium ${isValidTerms ? 'text-green-600' : 'text-red-600'}`}>
            Total términos: ${totalPaymentTerms.toLocaleString('es-CL')}
            {!isValidTerms && ` (Debe ser ${(saleOrder.amount ?? 0).toLocaleString('es-CL')})`}
          </div>
        </div>

        {/* Invoice File Upload */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900">Adjuntar Factura (PDF) - Opcional</label>
          <div className="relative border-2 border-dashed border-gray-300 rounded-lg p-4 hover:border-blue-400 transition">
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileSelect}
              disabled={isPending}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="flex items-center justify-center gap-2 text-gray-600 pointer-events-none">
              <FileUp size={20} />
              <div className="text-sm">
                {file ? (
                  <span className="text-green-600 font-medium">{file.name}</span>
                ) : (
                  <span>Arrastra archivo o haz clic para seleccionar</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 justify-end pt-4 border-t">
          <Button variant="secondary" onClick={handleClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            disabled={!isValidForm || isPending || !invoiceNumber.trim() || !canConvert}
            onClick={handleSubmit}
            className={isPending ? 'opacity-75 cursor-wait' : ''}
          >
            {isPending ? 'Generando...' : 'Generar Venta'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
