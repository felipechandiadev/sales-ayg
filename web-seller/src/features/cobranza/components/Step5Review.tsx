'use client';

/**
 * Step 5: Review and Confirm Payment
 * Shows payment summary and allows user to confirm and process the payment
 */

import React, { useState } from 'react';
import { ChevronLeft, Loader, AlertCircle, CheckCircle } from 'lucide-react';
import { useCreatePayment } from '../hooks/useCreatePayment';
import type { DebtCommitment, PaymentFormState } from '../types/cobranza.types';

interface Step5ReviewProps {
  customer: {
    id: string;
    name: string;
  };
  commitment: DebtCommitment;
  paidAmount: number;
  paymentMethod: string;
  reference: string;
  notes: string;
  onPrevious: () => void;
  onSuccess: (result: { paymentId: string; receiptNumber?: string; remainingBalance?: number }) => void;
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  CHECK: 'Cheque',
  TRANSFER: 'Transferencia',
  CREDIT: 'Crédito',
  DEBIT: 'Débito',
  INTERNAL_CREDIT: 'Crédito Interno',
};

export function Step5Review({
  customer,
  commitment,
  paidAmount,
  paymentMethod,
  reference,
  notes,
  onPrevious,
  onSuccess,
}: Step5ReviewProps) {
  const { createPaymentAsync, isPending, error } = useCreatePayment();
  const [processError, setProcessError] = useState<string | null>(null);

  const isPartialPayment = paidAmount < commitment.amount;
  const remainingBalance = commitment.amount - paidAmount;

  const handleConfirmPayment = async () => {
    try {
      setProcessError(null);

      const result = await createPaymentAsync({
        debtCommitmentId: commitment.id,
        amount: paidAmount,
        paymentMethod: paymentMethod as any,
        reference,
        notes: notes || undefined,
        mediaIds: [],
      });

      if (result) {
        onSuccess({ paymentId: result.id, receiptNumber: result.documentNumber, remainingBalance: result.remainingBalance });
      }
    } catch (err) {
      setProcessError(
        err instanceof Error ? err.message : 'Error al procesar el pago'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">
          Revisar Pago
        </h2>
        <p className="text-slate-600 font-bold text-sm">
          Verifica la información antes de confirmar
        </p>
      </div>

      {/* Error Alert */}
      {(error || processError) && (
        <div className="p-4 bg-red-50 rounded-3xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-900">Error al procesar el pago</p>
            <p className="text-xs text-red-700">{processError || error?.message}</p>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="space-y-3">
        {/* Customer Info */}
        <div className="p-4 bg-slate-50 rounded-3xl border-2 border-slate-200">
          <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">
            Cliente
          </p>
          <p className="text-lg font-black text-slate-900">{customer.name}</p>
        </div>

        {/* Document Info */}
        <div className="p-4 bg-slate-50 rounded-3xl border-2 border-slate-200">
          <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">
            Documento
          </p>
          <p className="text-lg font-black text-slate-900">
            {commitment.transactionDocumentNumber}
          </p>
          <p className="text-xs text-slate-600 font-bold mt-1">
            Monto Original: ${commitment.amount.toLocaleString('es-CL')}
          </p>
        </div>

        {/* Payment Amount */}
        <div
          className={`p-4 rounded-3xl border-2 ${
            isPartialPayment
              ? 'bg-yellow-50 border-yellow-200'
              : 'bg-green-50 border-green-200'
          }`}
        >
          <p className="text-xs font-bold uppercase tracking-widest mb-1">
            {isPartialPayment ? 'Pago Parcial' : 'Pago Completo'}
          </p>
          <p className="text-2xl font-black text-slate-900">
            ${paidAmount.toLocaleString('es-CL')}
          </p>
          {isPartialPayment && (
            <p className="text-xs text-yellow-700 font-bold mt-1">
              Saldo Pendiente: ${remainingBalance.toLocaleString('es-CL')}
            </p>
          )}
        </div>

        {/* Payment Method and Reference */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-4 bg-slate-50 rounded-3xl border-2 border-slate-200">
            <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">
              Método
            </p>
            <p className="text-sm font-black text-slate-900">
              {PAYMENT_METHOD_LABELS[paymentMethod] || paymentMethod}
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-3xl border-2 border-slate-200">
            <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">
              Referencia
            </p>
            <p className="text-sm font-black text-slate-900">{reference}</p>
          </div>
        </div>

        {/* Notes */}
        {notes && (
          <div className="p-4 bg-blue-50 rounded-3xl border-2 border-blue-200">
            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">
              Notas
            </p>
            <p className="text-sm text-blue-900">{notes}</p>
          </div>
        )}
      </div>

      {/* Warning for Partial Payment */}
      {isPartialPayment && (
        <div className="p-4 bg-yellow-50 rounded-3xl border-2 border-yellow-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-700 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-yellow-900">Pago Parcial</p>
            <p className="text-xs text-yellow-800">
              Se creará un nuevo compromiso de pago por el saldo pendiente de $
              {remainingBalance.toLocaleString('es-CL')}
            </p>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex gap-3">
        <button
          onClick={onPrevious}
          disabled={isPending}
          className="flex-1 bg-slate-200 text-slate-900 p-4 rounded-2xl font-black uppercase tracking-widest active:scale-95 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-5 h-5" /> Atrás
        </button>
        <button
          onClick={handleConfirmPayment}
          disabled={isPending}
          className="flex-1 bg-green-600 text-white p-4 rounded-2xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPending ? (
            <>
              <Loader className="w-5 h-5 animate-spin" /> Procesando...
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5" /> Confirmar Pago
            </>
          )}
        </button>
      </div>
    </div>
  );
}
