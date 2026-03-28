'use client';

import React, { useState } from 'react';
import { PRODUCTOS_MOCK } from '@/lib/mocks/productos.mock';
import { CLIENTES_MOCK } from '@/lib/mocks/clientes.mock';
import { VentaWizardState } from '@/app/(main)/nueva-venta/page';
import { MessageCircle, ChevronRight } from 'lucide-react';

interface Step3Props {
  venta: VentaWizardState;
  onNotasChange: (notas: string) => void;
  onSubmit: () => void;
  onPrev: () => void;
}

export function Step3Review({
  venta,
  onNotasChange,
  onSubmit,
  onPrev,
}: Step3Props) {
  const [submitting, setSubmitting] = useState(false);

  const cliente = CLIENTES_MOCK.find(c => c.id === venta.clienteId);
  const total = venta.productos.reduce(
    (sum, p) => sum + p.cantidad * p.precioUnitario,
    0
  );

  const handleSubmit = async () => {
    setSubmitting(true);
    await onSubmit();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">Revisa tu Venta</h2>
        <p className="text-slate-600 font-bold text-sm">
          Confirma los detalles antes de enviar
        </p>
      </div>

      {/* Cliente */}
      <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6">
        <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-3">
          Cliente
        </p>
        <h3 className="text-2xl font-black text-slate-900 mb-2">
          {cliente?.nombre}
        </h3>
        <p className="text-sm text-slate-600 font-bold">
          Deuda: ${cliente?.deuda.toLocaleString('es-AR')} • Crédito: ${((cliente?.credito || 0) / 1000).toFixed(1)}k
        </p>
      </div>

      {/* Products */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">
          Productos ({venta.productos.length})
        </p>
        {venta.productos.map(ventaItem => {
          const producto = PRODUCTOS_MOCK.find(p => p.id === ventaItem.productoId);
          return (
            <div
              key={ventaItem.productoId}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between"
            >
              <div className="flex-1">
                <p className="font-black text-slate-900 mb-1">
                  {producto?.nombre}
                </p>
                <p className="text-xs text-slate-600 font-bold">
                  {ventaItem.cantidad} × ${ventaItem.precioUnitario.toLocaleString('es-AR')}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-600 font-bold">Sub Total</p>
                <p className="text-lg font-black text-blue-600">
                  ${(ventaItem.cantidad * ventaItem.precioUnitario).toLocaleString('es-AR')}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Notas */}
      <div>
        <label className="text-xs font-bold text-slate-600 uppercase tracking-widest block mb-2 px-1">
          Notas (opcional)
        </label>
        <div className="relative">
          <MessageCircle className="absolute left-4 top-4 w-5 h-5 text-slate-300 pointer-events-none" />
          <textarea
            value={venta.notas || ''}
            onChange={e => onNotasChange(e.target.value)}
            placeholder="Condiciones especiales, referencias..."
            className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm resize-none"
            rows={3}
          />
        </div>
      </div>

      {/* Total */}
      <div className="bg-blue-50 border-2 border-blue-300 rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-slate-600 uppercase tracking-widest">
            Total de Venta
          </p>
          <p className="text-4xl font-black text-blue-600">
            ${total.toLocaleString('es-AR')}
          </p>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex gap-3 fixed bottom-24 left-6 right-6 max-w-md">
        <button
          onClick={onPrev}
          className="flex-1 bg-white border-2 border-slate-200 text-slate-900 p-4 rounded-[1.5rem] font-black uppercase tracking-widest"
        >
          Atrás
        </button>
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="flex-1 bg-blue-600 text-white p-4 rounded-[1.5rem] font-black uppercase tracking-widest shadow-lg disabled:opacity-50 active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          {submitting ? 'Enviando...' : 'Confirmar Venta'} <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
