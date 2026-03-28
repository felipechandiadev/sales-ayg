'use client';

import React from 'react';
import { CLIENTES_MOCK } from '@/lib/mocks/clientes.mock';
import { CheckCircle, ChevronRight } from 'lucide-react';
import { VentaWizardState } from '@/app/(main)/nueva-venta/page';

interface Step1Props {
  venta: VentaWizardState;
  onClienteSelect: (clienteId: string) => void;
  onNext: () => void;
}

export function Step1SelectCliente({
  venta,
  onClienteSelect,
  onNext,
}: Step1Props) {
  const selectedCliente = CLIENTES_MOCK.find(c => c.id === venta.clienteId);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">
          Selecciona un Cliente
        </h2>
        <p className="text-slate-600 font-bold text-sm">
          Elige el cliente para esta venta
        </p>
      </div>

      <div className="space-y-3">
        {CLIENTES_MOCK.map(cliente => (
          <button
            key={cliente.id}
            onClick={() => onClienteSelect(cliente.id)}
            className={`w-full p-5 rounded-3xl border-2 transition-all text-left ${
              venta.clienteId === cliente.id
                ? 'bg-blue-50 border-blue-300'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-lg font-black text-slate-900 mb-1">
                  {cliente.nombre}
                </h3>
                <p className="text-xs text-slate-600 font-bold">
                  Deuda: ${cliente.deuda.toLocaleString('es-AR')} • Crédito: ${(cliente.credito / 1000).toFixed(1)}k
                </p>
              </div>
              {venta.clienteId === cliente.id && (
                <CheckCircle className="w-6 h-6 text-blue-600 shrink-0" />
              )}
            </div>
          </button>
        ))}
      </div>

      <button
        onClick={onNext}
        disabled={!venta.clienteId}
        className="w-full bg-blue-600 text-white p-6 rounded-[2rem] font-black uppercase tracking-widest shadow-xl disabled:opacity-50 active:scale-95 transition-all flex items-center justify-center gap-2"
      >
        Continuar <ChevronRight className="w-5 h-5" />
      </button>
    </div>
  );
}
