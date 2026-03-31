'use client';

import React from 'react';
import Link from 'next/link';
import { Cliente } from '@/features/clientes/types/cliente.types';
import { Phone } from 'lucide-react';

interface ClientesListProps {
  clientes: Cliente[];
}

export function ClientesList({ clientes }: ClientesListProps) {
  return (
    <div className="grid grid-cols-1 gap-3">
      {clientes.map(cliente => (
        <Link
          key={cliente.id}
          href={`/clientes/${cliente.id}`}
          className="group relative overflow-hidden rounded-2xl p-5 bg-white/50 border border-slate-200/50 backdrop-blur-sm transition-all duration-300 active:scale-95 hover:shadow-lg hover:shadow-blue-500/10"
        >
          {/* Content */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            {/* Left: Name and Phone */}
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-slate-900 leading-tight truncate">
                {cliente.nombre}
              </h3>
              <div className="flex items-center gap-2 text-xs text-slate-600 mt-1">
                <Phone className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{cliente.contacto.telefono || 'Sin teléfono'}</span>
              </div>
            </div>

            {/* Right: Deuda */}
            <div className={`rounded-xl p-3 border transition-colors flex-shrink-0 ${
              cliente.deuda > 0
                ? 'bg-red-50/50 border-red-200/30'
                : 'bg-emerald-50/50 border-emerald-200/30'
            }`}>
              <p className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Deuda</p>
              <div className="flex items-baseline gap-1">
                <span className={`text-xl font-black ${
                  cliente.deuda > 0 ? 'text-red-600' : 'text-emerald-600'
                }`}>
                  ${cliente.deuda.toLocaleString('es-CL', { maximumFractionDigits: 0 })}
                </span>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
