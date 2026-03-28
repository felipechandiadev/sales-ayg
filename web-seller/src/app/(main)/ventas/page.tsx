'use client';

import React from 'react';
import { Header } from '@/shared/components/Header';
import { CLIENTES_MOCK } from '@/lib/mocks/clientes.mock';
import { TrendingUp, DollarSign, Eye } from 'lucide-react';

const MOCK_VENTAS = [
  {
    id: '1',
    clienteId: CLIENTES_MOCK[0].id,
    clienteNombre: CLIENTES_MOCK[0].nombre,
    monto: 45000,
    fecha: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    estado: 'completada' as const,
  },
  {
    id: '2',
    clienteId: CLIENTES_MOCK[1].id,
    clienteNombre: CLIENTES_MOCK[1].nombre,
    monto: 32500,
    fecha: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    estado: 'completada' as const,
  },
  {
    id: '3',
    clienteId: CLIENTES_MOCK[2].id,
    clienteNombre: CLIENTES_MOCK[2].nombre,
    monto: 67200,
    fecha: new Date(),
    estado: 'completada' as const,
  },
];

export default function VentasPage() {
  const totalVentas = MOCK_VENTAS.reduce((sum, v) => sum + v.monto, 0);
  const promedioVenta = totalVentas / MOCK_VENTAS.length;

  return (
    <>
      <Header title="Historial de Ventas" showBack={false} />

      <main className="p-6 space-y-8 pb-32">
        {/* Stats Section */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-6 h-6 text-blue-500" />
            <h2 className="text-sm font-bold text-slate-600 uppercase tracking-widest">Análisis de Ventas</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Total Vendido */}
            <div className="glass rounded-2xl p-5 border border-blue-200/30 backdrop-blur-sm">
              <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-2">Total Vendido</p>
              <p className="text-2xl font-black text-blue-600">${(totalVentas / 1000).toFixed(0)}k</p>
            </div>

            {/* Promedio */}
            <div className="glass rounded-2xl p-5 border border-emerald-200/30 backdrop-blur-sm">
              <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-2">Promedio</p>
              <p className="text-2xl font-black text-emerald-600">${(promedioVenta / 1000).toFixed(0)}k</p>
            </div>
          </div>
        </section>

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>

        {/* Ventas List */}
        <section>
          <h3 className="text-sm font-bold text-slate-600 uppercase tracking-widest mb-4 flex items-center gap-2">
            <div className="w-1 h-4 bg-gradient-primary rounded-full"></div>
            {MOCK_VENTAS.length} Ventas Recientes
          </h3>

          <div className="space-y-3">
            {MOCK_VENTAS.map(venta => (
              <div
                key={venta.id}
                className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 active:scale-95 hover:scale-102"
              >
                {/* Gradient Background */}
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent border border-blue-200/30"></div>
                
                {/* Shadow */}
                <div className="absolute inset-0 shadow-lg shadow-blue-500/5 group-hover:shadow-blue-500/10 rounded-2xl transition-shadow duration-300"></div>

                {/* Content */}
                <div className="relative z-10 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-slate-900 leading-tight">
                        {venta.clienteNombre}
                      </h3>
                      <p className="text-xs text-slate-600 font-bold mt-1">
                        {venta.fecha.toLocaleDateString('es-AR')}
                      </p>
                    </div>
                    <span className="bg-emerald-100/80 text-emerald-700 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest flex-shrink-0">
                      Completada
                    </span>
                  </div>

                  {/* Divider */}
                  <div className="h-px bg-gradient-to-r from-transparent via-slate-200/50 to-transparent"></div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-black text-blue-600">
                        ${(venta.monto / 1000).toFixed(0)}k
                      </span>
                    </div>
                    <button className="p-2 hover:bg-white/50 rounded-lg transition-all active:scale-95">
                      <Eye className="w-5 h-5 text-slate-400 hover:text-blue-600 transition-colors" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
