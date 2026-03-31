'use client';

import React from 'react';
import Link from 'next/link';
import { useClientes } from '@/features/clientes/hooks/useClientes';
import { ClientesList } from '@/features/clientes/components/ClientesList';
import { Plus, Users, TrendingUp } from 'lucide-react';

export default function ClientesPage() {
  const { data: clientes, isLoading, isError, error } = useClientes();

  const actualClientes = clientes ?? [];

  const deudaTotal = actualClientes.reduce((sum, c) => sum + c.deuda, 0);

  if (isLoading) {
    return (
      <main className="p-6 pb-32">
        <p className="text-center text-slate-600">Cargando clientes...</p>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="p-6 pb-32">
        <p className="text-center text-red-600">Error cargando clientes: {String(error)}</p>
      </main>
    );
  }

  return (
    <>
      <main className="p-6 space-y-8 pb-32">
        {/* Header Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-black text-slate-900">{clientes.length}</p>
              <p className="text-sm text-blue-600 font-bold">Clientes en total</p>
            </div>
            <Link
              href="/clientes/nuevo"
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-4 rounded-xl font-bold transition-all duration-300 uppercase tracking-wider text-sm active:scale-95"
            >
              <Plus className="w-5 h-5" />
              <span>Nuevo</span>
            </Link>
          </div>
        </section>

        {/* Total Deuda */}
        <section className="glass rounded-2xl p-5 border border-red-200/30 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mb-1">Deuda Total</p>
              <p className="text-3xl font-black text-red-600">
                ${deudaTotal.toLocaleString('es-CL', { maximumFractionDigits: 0 })}
              </p>
            </div>
            <TrendingUp className="w-12 h-12 text-red-500/30" />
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
