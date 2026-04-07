'use client';

import React from 'react';
import { useVentas } from '@/features/ventas/hooks/useVentas';

export default function VentasPage() {
  const { ventas, isLoading } = useVentas();

  if (isLoading) {
    return (
      <main className="p-6 pb-32">
        <div className="text-center py-8">
          <p className="text-sm text-slate-600">Cargando ventas...</p>
        </div>
      </main>
    );
  }

  return (
    <>
      <main className="p-6 space-y-6 pb-32">
        {/* Ventas List */}
        <section>
          <h3 className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-4">
            {ventas.length} Ventas del Mes
          </h3>

          {ventas.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-xs text-slate-500">No hay ventas en este mes</p>
            </div>
          ) : (
            <div className="space-y-2">
              {ventas.map(venta => {
                const fechaObj = new Date(venta.fecha);
                const fechaFormato = fechaObj.toLocaleDateString('es-AR', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                });

                return (
                  <div
                    key={venta.id}
                    className="group relative overflow-hidden rounded-lg p-3 transition-all duration-300 active:scale-95 hover:bg-slate-100"
                  >
                    {/* Gradient Background */}
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-blue-500/2 to-transparent border border-blue-200/20"></div>

                    {/* Content */}
                    <div className="relative z-10 space-y-2">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-xs text-slate-900 leading-tight">
                            {venta.clienteNombre}
                          </h3>
                          <p className="text-xs text-slate-500 font-normal mt-0.5">
                            {fechaFormato}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-blue-600 flex-shrink-0">
                          ${venta.monto.toLocaleString('es-AR')}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
