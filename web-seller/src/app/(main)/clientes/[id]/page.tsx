'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useCliente } from '@/features/clientes/hooks/useCliente';
import { ArrowLeft, Phone, Mail, MapPin, Info, Wallet } from 'lucide-react';
import Link from 'next/link';

export default function ClienteDetallePage() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const { data: cliente, isLoading, isError, error } = useCliente(id);

  if (isLoading) {
    return (
      <main className="p-6 pb-32">
        <p className="text-center text-slate-600">Cargando cliente...</p>
      </main>
    );
  }

  if (isError || !cliente) {
    return (
      <main className="p-6 pb-32">
        <p className="text-center text-red-600">No se encontró el cliente: {String(error)}</p>
        <div className="mt-4 text-center">
          <Link href="/clientes" className="text-blue-600 font-bold">Volver a clientes</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="p-6 pb-32 space-y-6">
      <div className="flex items-center gap-2">
        <Link href="/clientes" className="text-slate-600 hover:text-blue-600 inline-flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Volver
        </Link>
      </div>
      <section className="bg-white rounded-2xl p-5 shadow-md border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-black text-slate-900">{cliente?.nombre ?? 'Sin nombre'}</h1>
            <p className="text-xs uppercase tracking-widest text-slate-500">ID: {cliente?.id ?? 'N/A'}</p>
          </div>
          <span className="px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-white bg-blue-600">
            {cliente.estado}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-sm font-bold text-slate-700">Contacto</p>
            <p className="flex items-center gap-2 text-slate-600"><Phone className="w-4 h-4" /> {cliente.contacto.telefono || 'N/A'}</p>
            <p className="flex items-center gap-2 text-slate-600"><Mail className="w-4 h-4" /> {cliente.contacto.email || 'N/A'}</p>
            <p className="flex items-center gap-2 text-slate-600"><MapPin className="w-4 h-4" /> {cliente.contacto.direccion || 'N/A'}</p>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-bold text-slate-700">Finanzas</p>
            <p className="flex items-center gap-2 text-slate-600"><Wallet className="w-4 h-4" /> Crédito: ${cliente.credito.toLocaleString('es-AR')}</p>
            <p className="flex items-center gap-2 text-slate-600"><Info className="w-4 h-4" /> Deuda: ${cliente.deuda.toLocaleString('es-AR')}</p>
            <p className="text-slate-600">Plazo de pago: {cliente.paymentTermsDays ?? 0} días</p>
          </div>
        </div>

        <hr className="my-4 border-slate-200" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-600">
          <p><span className="font-bold">Documento:</span> {cliente.documentNumber || 'N/A'}</p>
          <p><span className="font-bold">Región:</span> {cliente.region || 'N/A'}</p>
          <p><span className="font-bold">Comuna:</span> {cliente.commune || 'N/A'}</p>
          <p><span className="font-bold">Vendedor:</span> {cliente.assignedSellerId || 'Sin asignar'}</p>
        </div>
      </section>
    </main>
  );
}
