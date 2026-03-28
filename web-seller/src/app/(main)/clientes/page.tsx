'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Header } from '@/shared/components/Header';
import { ClientesList } from '@/features/clientes/components/ClientesList';
import { Plus, Users, TrendingUp } from 'lucide-react';
import { CLIENTES_MOCK } from '@/lib/mocks/clientes.mock';

export default function ClientesPage() {
  const [clientes, setClientes] = useState(CLIENTES_MOCK);

  // Stats
  const activos = clientes.filter(c => c.estado === 'activo').length;
  const alertas = clientes.filter(c => c.estado === 'alerta').length;
  const bloqueados = clientes.filter(c => c.estado === 'bloqueado').length;
  const deudaTotal = clientes.reduce((sum, c) => sum + c.deuda, 0);

  return (
    <>
      <Header title="Clientes" showBack={false} />

      <main className="p-6 space-y-8 pb-32">
        {/* Header Section */}
        <section className="space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <Users className="w-6 h-6 text-blue-500" />
            <h2 className="text-sm font-bold text-slate-600 uppercase tracking-widest">Gestión de Clientes</h2>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-black text-slate-900">{clientes.length}</p>
              <p className="text-sm text-slate-600 font-bold">Clientes en total</p>
            </div>
            <Link
              href="/clientes/nuevo"
              className="group relative flex items-center gap-2 bg-gradient-primary hover:shadow-lg hover:shadow-blue-500/50 text-white px-6 py-4 rounded-xl font-bold transition-all duration-300 uppercase tracking-wider text-sm overflow-hidden"
            >
              {/* Shine effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500"></div>
              <Plus className="w-5 h-5 relative z-10" />
              <span className="relative z-10">Nuevo</span>
            </Link>
          </div>
        </section>

        {/* Quick Stats */}
        <section className="grid grid-cols-3 gap-3">
          <div className="glass rounded-2xl p-4 text-center border border-emerald-200/30 backdrop-blur-sm">
            <p className="text-2xl font-black text-emerald-600 mb-1">{activos}</p>
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">Activos</p>
          </div>
          <div className="glass rounded-2xl p-4 text-center border border-amber-200/30 backdrop-blur-sm">
            <p className="text-2xl font-black text-amber-600 mb-1">{alertas}</p>
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">Alertas</p>
          </div>
          <div className="glass rounded-2xl p-4 text-center border border-red-200/30 backdrop-blur-sm">
            <p className="text-2xl font-black text-red-600 mb-1">{bloqueados}</p>
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">Bloqueados</p>
          </div>
        </section>

        {/* Total Deuda */}
        <section className="glass rounded-2xl p-5 border border-blue-200/30 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">Deuda Total</p>
              <p className="text-3xl font-black text-blue-600">
                ${(deudaTotal / 1000).toFixed(0)}k
              </p>
            </div>
            <TrendingUp className="w-12 h-12 text-blue-500/30" />
          </div>
        </section>

        {/* Clientes List */}
        <section>
          <h3 className="text-sm font-bold text-slate-600 uppercase tracking-widest mb-4 flex items-center gap-2">
            <div className="w-1 h-4 bg-gradient-primary rounded-full"></div>
            Lista de Clientes
          </h3>
          <ClientesList clientes={clientes} />
        </section>
      </main>
    </>
  );
}
