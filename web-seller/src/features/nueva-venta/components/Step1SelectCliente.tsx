'use client';

import React from 'react';
import { useClientes } from '@/features/clientes/hooks/useClientes';
import { CheckCircle, ChevronRight, AlertCircle } from 'lucide-react';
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
  const { data: clientes, isLoading, error } = useClientes();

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

      {isLoading && (
        <div className="p-6 bg-slate-50 rounded-3xl text-center">
          <p className="text-slate-600 font-bold">Cargando clientes...</p>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 rounded-3xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-900">Error al cargar clientes</p>
            <p className="text-xs text-red-700">{error.message}</p>
          </div>
        </div>
      )}

      {!isLoading && !error && clientes.length === 0 && (
        <div className="p-6 bg-slate-50 rounded-3xl text-center">
          <p className="text-slate-600 font-bold">No tienes clientes asignados</p>
        </div>
      )}

      {!isLoading && !error && clientes.length > 0 && (
        <div className="space-y-3">
          {clientes.map(cliente => (
            <div
              key={cliente.id}
              className={`w-full p-5 rounded-3xl border-2 transition-all ${
                venta.clienteId === cliente.id
                  ? 'bg-blue-50 border-blue-300'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <button
                onClick={() => onClienteSelect(cliente.id)}
                className="w-full text-left"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-black text-slate-900 mb-1">
                      {cliente.nombre}
                    </h3>
                    <p className="text-xs text-slate-600 font-bold">
                      Deuda: ${cliente.deuda.toLocaleString('es-CL')}
                    </p>
                  </div>
                  {venta.clienteId === cliente.id && (
                    <CheckCircle className="w-6 h-6 text-blue-600 shrink-0" />
                  )}
                </div>
              </button>

              {venta.clienteId === cliente.id && (
                <button
                  onClick={onNext}
                  className="w-full bg-blue-600 text-white p-4 rounded-2xl font-black uppercase tracking-widest mt-4 shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 text-sm"
                >
                  Continuar <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
