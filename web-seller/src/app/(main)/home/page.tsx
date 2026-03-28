'use client';

import React from 'react';
import { Header } from '@/shared/components/Header';
import { PerformanceCard } from '@/features/home/components/PerformanceCard';
import { ProcessButton } from '@/features/home/components/ProcessButton';
import { PERFORMANCE_MOCK } from '@/lib/mocks/performance.mock';
import {
  TrendingUp,
  DollarSign,
  Wallet,
  ClipboardList,
  Users,
  BarChart3,
  ArrowDownUp,
  FileText,
  Zap,
} from 'lucide-react';

export default function HomePage() {
  return (
    <>
      <Header title="Mi Negocio" showNotifications={true} />

      <main className="p-6 space-y-8 pb-32">
        {/* Welcome Section */}
        <section className="pt-2">
          <div className="flex items-center gap-3 mb-2">
            <Zap className="w-6 h-6 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-600 uppercase tracking-widest">Resumen del Día</h2>
          </div>
        </section>

        {/* Performance Cards */}
        <section className="space-y-3 animate-slideIn">
          <PerformanceCard
            icon={DollarSign}
            label="Ventas este mes"
            value={`$${PERFORMANCE_MOCK.ventasMes.toLocaleString('es-AR')}`}
            color="blue"
          />
          <PerformanceCard
            icon={Wallet}
            label="Recaudado este mes"
            value={`$${PERFORMANCE_MOCK.recaudadoMes.toLocaleString('es-AR')}`}
            color="emerald"
          />
          <PerformanceCard
            icon={TrendingUp}
            label="Efectivo en mano"
            value={`$${PERFORMANCE_MOCK.efectivoEnMano.toLocaleString('es-AR')}`}
            color="amber"
          />
        </section>

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>

        {/* Primary Actions */}
        <section className="space-y-4">
          <h3 className="text-sm font-bold text-slate-600 uppercase tracking-widest flex items-center gap-2">
            <div className="w-1 h-4 bg-gradient-primary rounded-full"></div>
            Acciones Principales
          </h3>
          
          <div className="grid grid-cols-2 gap-3">
            <ProcessButton
              icon={ClipboardList}
              label="Nueva Venta"
              href="/nueva-venta"
              color="blue"
            />
            <ProcessButton
              icon={ArrowDownUp}
              label="Cobranza"
              href="/cobranza"
              color="emerald"
            />
            <ProcessButton
              icon={FileText}
              label="Rendición"
              href="/rendicion"
              color="orange"
            />
          </div>
        </section>

        {/* Secondary Actions */}
        <section className="space-y-4">
          <h3 className="text-sm font-bold text-slate-600 uppercase tracking-widest flex items-center gap-2">
            <div className="w-1 h-4 bg-gradient-to-r from-slate-300 to-slate-400 rounded-full"></div>
            Más Opciones
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <ProcessButton
              icon={BarChart3}
              label="Mis Ventas"
              href="/ventas"
              color="slate"
              outlined
            />
            <ProcessButton
              icon={Users}
              label="Mi Perfil"
              href="/perfil"
              color="slate"
              outlined
            />
          </div>
        </section>

        {/* Quick tip */}
        <section className="glass rounded-2xl p-4 border border-blue-200/30 bg-gradient-to-r from-blue-50/50 to-purple-50/50 backdrop-blur-sm">
          <p className="text-xs font-bold text-slate-700 leading-relaxed">
            💡 <strong>Tip:</strong> Usa atajos de teclado en tu PC para navegar más rápido entre secciones.
          </p>
        </section>
      </main>
    </>
  );
}
