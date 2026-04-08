'use client';

/**
 * Step 3: Payment Information
 * Allows user to enter payment amount, method, reference, and notes
 */

import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, AlertCircle } from 'lucide-react';
import type { PaymentMethod } from '../types/cobranza.types';

interface Step3PaymentInfoProps {
  commitmentAmount: number;
  transactionDocumentNumber: string;
  formData: {
    paymentAmount: number;
    paymentMethod: PaymentMethod;
    reference: string;
    notes: string;
  };
  onFormChange: (data: {
    paymentAmount: number;
    paymentMethod: PaymentMethod;
    reference: string;
    notes: string;
  }) => void;
  onNext: () => void;
  onPrevious: () => void;
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'CASH', label: 'Efectivo' },
  { value: 'CHECK', label: 'Cheque' },
  { value: 'TRANSFER', label: 'Transferencia' },
  { value: 'CREDIT', label: 'Crédito' },
  { value: 'DEBIT', label: 'Débito' },
  { value: 'INTERNAL_CREDIT', label: 'Crédito Interno' },
];

export function Step3PaymentInfo({
  commitmentAmount,
  transactionDocumentNumber,
  formData,
  onFormChange,
  onNext,
  onPrevious,
}: Step3PaymentInfoProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPartialPayment, setIsPartialPayment] = useState(
    formData.paymentAmount < commitmentAmount
  );

  useEffect(() => {
    // If payment amount changes to less than commitment amount, mark as partial
    setIsPartialPayment(formData.paymentAmount < commitmentAmount);
  }, [formData.paymentAmount, commitmentAmount]);

  const handlePaymentAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value) || 0;
    if (value > 0 && value <= commitmentAmount * 2) {
      // Allow up to 2x in case of overpayment
      onFormChange({
        ...formData,
        paymentAmount: value,
      });
      // Clear error if amount is valid
      if (errors.paymentAmount) {
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors.paymentAmount;
          return newErrors;
        });
      }
    }
  };

  const handleMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onFormChange({
      ...formData,
      paymentMethod: e.target.value as PaymentMethod,
    });
  };

  const handleReferenceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFormChange({
      ...formData,
      reference: e.target.value,
    });
  };

  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onFormChange({
      ...formData,
      notes: e.target.value,
    });
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (formData.paymentAmount <= 0) {
      newErrors.paymentAmount = 'El monto debe ser mayor a 0';
    }
    if (formData.paymentAmount > commitmentAmount * 1.1) {
      // Allow 10% overpayment tolerance
      newErrors.paymentAmount = `El monto no puede exceder $${(commitmentAmount * 1.1).toLocaleString('es-CL')}`;
    }
    if (!formData.paymentMethod) {
      newErrors.paymentMethod = 'Selecciona un método de pago';
    }
    if (!formData.reference.trim()) {
      newErrors.reference = 'Ingresa la referencia del pago';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateForm()) {
      onNext();
    }
  };

  const remainingBalance = commitmentAmount - formData.paymentAmount;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">
          Información de Pago
        </h2>
        <p className="text-slate-600 font-bold text-sm">
          Documento: <span className="text-blue-600">{transactionDocumentNumber}</span>
        </p>
        <p className="text-slate-600 font-bold text-sm">
          Monto Total: ${commitmentAmount.toLocaleString('es-CL')}
        </p>
      </div>

      <div className="space-y-4 p-5 bg-blue-50 rounded-3xl border-2 border-blue-200">
        {/* Payment Amount */}
        <div>
          <label className="block text-sm font-black text-slate-900 mb-2">
            Monto a Pagar*
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-600 font-black">
              $
            </span>
            <input
              type="number"
              value={formData.paymentAmount || ''}
              onChange={handlePaymentAmountChange}
              placeholder="0"
              className="w-full pl-8 pr-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all font-bold text-slate-900 placeholder-slate-400"
            />
          </div>
          {errors.paymentAmount && (
            <p className="text-xs text-red-600 font-bold mt-1">
              {errors.paymentAmount}
            </p>
          )}

          {/* Balance Info */}
          <div className="mt-3 text-xs font-bold space-y-1">
            {isPartialPayment ? (
              <p className="text-yellow-700 bg-yellow-50 p-2 rounded-xl">
                ⚠️ Pago Parcial: Saldo Pendiente ${remainingBalance.toLocaleString('es-CL')}
              </p>
            ) : (
              <p className="text-green-700 bg-green-50 p-2 rounded-xl">
                ✓ Pago Completo
              </p>
            )}
          </div>
        </div>

        {/* Payment Method */}
        <div>
          <label className="block text-sm font-black text-slate-900 mb-2">
            Método de Pago*
          </label>
          <select
            value={formData.paymentMethod}
            onChange={handleMethodChange}
            className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all font-bold text-slate-900"
          >
            <option value="">Selecciona un método...</option>
            {PAYMENT_METHODS.map(method => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </select>
          {errors.paymentMethod && (
            <p className="text-xs text-red-600 font-bold mt-1">
              {errors.paymentMethod}
            </p>
          )}
        </div>

        {/* Reference */}
        <div>
          <label className="block text-sm font-black text-slate-900 mb-2">
            Referencia
            <span className="text-xs text-slate-500 font-normal">
              {' '}
              ({formData.paymentMethod === 'CHECK'
                ? 'N° Cheque'
                : formData.paymentMethod === 'TRANSFER'
                  ? 'N° Transferencia'
                  : 'Referencia'})
            </span>
            *
          </label>
          <input
            type="text"
            value={formData.reference}
            onChange={handleReferenceChange}
            placeholder="Ej: 12345678 o TX123456789"
            className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all font-bold text-slate-900 placeholder-slate-400"
          />
          {errors.reference && (
            <p className="text-xs text-red-600 font-bold mt-1">
              {errors.reference}
            </p>
          )}
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-black text-slate-900 mb-2">
            Notas Adicionales
          </label>
          <textarea
            value={formData.notes}
            onChange={handleNotesChange}
            placeholder="Agrega cualquier nota importante..."
            rows={3}
            className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all font-bold text-slate-900 placeholder-slate-400 resize-none"
          />
        </div>
      </div>

      {/* Navigation */}
      <div className="flex gap-3">
        <button
          onClick={onPrevious}
          className="flex-1 bg-slate-200 text-slate-900 p-4 rounded-2xl font-black uppercase tracking-widest active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
        >
          <ChevronLeft className="w-5 h-5" /> Atrás
        </button>
        <button
          onClick={handleNext}
          className="flex-1 bg-blue-600 text-white p-4 rounded-2xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
        >
          Continuar <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
