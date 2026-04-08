'use client';

/**
 * Success Payment Modal
 * Shows after successful payment processing
 */

import React from 'react';
import { CheckCircle, Download, Home } from 'lucide-react';
import type { SuccessPaymentState } from '../types/cobranza.types';

interface SuccessPaymentProps {
  payment: SuccessPaymentState;
  onClose: () => void;
  onDownloadReceipt: () => void;
}

export function SuccessPayment({
  payment,
  onClose,
  onDownloadReceipt,
}: SuccessPaymentProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-4xl shadow-2xl max-w-sm w-full p-6 space-y-6 animate-in fade-in zoom-in">
        {/* Success Icon */}
        <div className="flex justify-center">
          <div className="p-4 bg-green-100 rounded-full">
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>
        </div>

        {/* Title */}
        <div className="text-center">
          <h2 className="text-2xl font-black text-slate-900 mb-2">
            ¡Pago Registrado!
          </h2>
          <p className="text-slate-600 font-bold text-sm">
            El pago ha sido procesado exitosamente
          </p>
        </div>

        {/* Details Cards */}
        <div className="space-y-3">
          {/* Amount */}
          <div className="p-4 bg-green-50 rounded-3xl border-2 border-green-200">
            <p className="text-xs font-bold text-green-700 uppercase tracking-widest mb-1">
              Monto Pagado
            </p>
            <p className="text-2xl font-black text-green-900">
              ${payment.amount.toLocaleString('es-CL')}
            </p>
          </div>

          {/* Customer and Document */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 rounded-2xl border-2 border-slate-200">
              <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">
                Cliente
              </p>
              <p className="text-sm font-black text-slate-900 truncate">
                {payment.customerName}
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border-2 border-slate-200">
              <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">
                Documento
              </p>
              <p className="text-sm font-black text-slate-900 truncate">
                {payment.transactionDocumentNumber}
              </p>
            </div>
          </div>

          {/* Partial Payment Warning */}
          {payment.isPartialPayment && payment.remainingBalance && (
            <div className="p-4 bg-yellow-50 rounded-3xl border-2 border-yellow-200">
              <p className="text-xs font-bold text-yellow-700 uppercase tracking-widest mb-1">
                Saldo Pendiente
              </p>
              <p className="text-lg font-black text-yellow-900">
                ${payment.remainingBalance.toLocaleString('es-CL')}
              </p>
              <p className="text-xs text-yellow-800 font-bold mt-1">
                Se creó un nuevo compromiso de pago
              </p>
            </div>
          )}

          {/* Payment ID */}
          <div className="p-3 bg-slate-100 rounded-2xl border-2 border-slate-300">
            <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">
              ID de Pago
            </p>
            <p className="text-xs font-black text-slate-900 font-mono break-all">
              {payment.paymentId}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onDownloadReceipt}
            className="p-4 rounded-2xl border-2 border-blue-300 bg-blue-50 text-blue-900 font-black uppercase text-sm tracking-widest hover:bg-blue-100 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Download className="w-5 h-5" /> Recibo
          </button>

          <button
            onClick={onClose}
            className="p-4 rounded-2xl bg-green-600 text-white font-black uppercase text-sm tracking-widest shadow-lg hover:bg-green-700 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Home className="w-5 h-5" /> Inicio
          </button>
        </div>

        {/* Footer message */}
        <p className="text-xs text-slate-500 text-center font-bold">
          Se ha enviado una notificación al administrador con los detalles del pago
        </p>
      </div>
    </div>
  );
}
