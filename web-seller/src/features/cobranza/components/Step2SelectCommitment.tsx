'use client';

/**
 * Step 2: Select Commitment to Pay
 * Shows pending commitments for the selected customer and allows selection
 */

import React, { useMemo } from 'react';
import { usePendingCommitments } from '../hooks/usePendingCommitments';
import { CheckCircle, ChevronRight, AlertCircle, Loader } from 'lucide-react';
import type { DebtCommitment } from '../types/cobranza.types';

interface Step2SelectCommitmentProps {
  customerId: string;
  customerName: string;
  selectedCommitmentId?: string;
  onCommitmentSelect: (commitment: DebtCommitment) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export function Step2SelectCommitment({
  customerId,
  customerName,
  selectedCommitmentId,
  onCommitmentSelect,
  onNext,
  onPrevious,
}: Step2SelectCommitmentProps) {
  const { commitments, isLoading, error } = usePendingCommitments(customerId);

  const selectedCommitment = useMemo(
    () => commitments.find(c => c.id === selectedCommitmentId),
    [commitments, selectedCommitmentId]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">
          Selecciona el Compromiso de Pago
        </h2>
        <p className="text-slate-600 font-bold text-sm">
          Cliente: <span className="text-blue-600">{customerName}</span>
        </p>
      </div>

      {isLoading && (
        <div className="p-6 bg-slate-50 rounded-3xl text-center">
          <Loader className="w-6 h-6 text-blue-600 mx-auto mb-2 animate-spin" />
          <p className="text-slate-600 font-bold">
            Cargando compromisos de pago...
          </p>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 rounded-3xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-900">
              Error al cargar compromisos
            </p>
            <p className="text-xs text-red-700">{error.message}</p>
          </div>
        </div>
      )}

      {!isLoading && !error && commitments.length === 0 && (
        <div className="p-6 bg-slate-50 rounded-3xl text-center">
          <p className="text-slate-600 font-bold">
            Este cliente no tiene compromisos de pago pendientes
          </p>
        </div>
      )}

      {!isLoading && !error && commitments.length > 0 && (
        <div className="space-y-4">
          {/* Commitments List */}
          <div className="space-y-3">
            {commitments.map(commitment => (
              <div
                key={commitment.id}
                className={`w-full p-5 rounded-3xl border-2 transition-all ${
                  selectedCommitmentId === commitment.id
                    ? 'bg-blue-50 border-blue-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <button
                  onClick={() => onCommitmentSelect(commitment)}
                  className="w-full text-left"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="text-sm font-black text-slate-900 mb-1">
                        Documento: {commitment.transactionDocumentNumber}
                      </h3>
                      <p className="text-xs text-slate-600 font-bold">
                        Monto: ${commitment.amount.toLocaleString('es-CL')}
                      </p>
                    </div>
                    {selectedCommitmentId === commitment.id && (
                      <CheckCircle className="w-6 h-6 text-blue-600 shrink-0" />
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-slate-600 font-bold">Vencimiento:</p>
                      <p className="text-slate-900 font-black">
                        {new Date(commitment.dueDate).toLocaleDateString(
                          'es-CL'
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-600 font-bold">Estado:</p>
                      <p
                        className={`font-black uppercase tracking-widest ${
                          commitment.status === 'PENDING'
                            ? 'text-red-600'
                            : 'text-yellow-600'
                        }`}
                      >
                        {commitment.status === 'PENDING'
                          ? 'Pendiente'
                          : 'Parcial'}
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            ))}
          </div>

          {/* Navigation Buttons */}
          {selectedCommitment && (
            <div className="flex gap-3 pt-4">
              <button
                onClick={onPrevious}
                className="flex-1 bg-slate-200 text-slate-900 p-4 rounded-2xl font-black uppercase tracking-widest active:scale-95 transition-all text-sm"
              >
                Atrás
              </button>
              <button
                onClick={onNext}
                className="flex-1 bg-blue-600 text-white p-4 rounded-2xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
              >
                Continuar <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Back Button - always visible */}
      {!selectedCommitment && (
        <button
          onClick={onPrevious}
          className="w-full bg-slate-200 text-slate-900 p-4 rounded-2xl font-black uppercase tracking-widest active:scale-95 transition-all text-sm"
        >
          Atrás
        </button>
      )}
    </div>
  );
}
