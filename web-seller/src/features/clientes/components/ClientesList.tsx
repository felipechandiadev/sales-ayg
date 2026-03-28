'use client';

import React from 'react';
import Link from 'next/link';
import { Cliente } from '@/features/clientes/types/cliente.types';
import { AlertCircle, TrendingUp, DollarSign, Phone } from 'lucide-react';

interface ClientesListProps {
  clientes: Cliente[];
}

const estadoColor = {
  activo: 'bg-emerald-50 border-emerald-200 text-emerald-700',
  alerta: 'bg-amber-50 border-amber-200 text-amber-700',
  bloqueado: 'bg-red-50 border-red-200 text-red-700',
};

const estadoIcon = {
  activo: <TrendingUp className="w-4 h-4" />,
  alerta: <AlertCircle className="w-4 h-4" />,
  bloqueado: <AlertCircle className="w-4 h-4" />,
};

const estadoLabel = {
  activo: 'Activo',
  alerta: 'Alerta',
  bloqueado: 'Bloqueado',
};

export function ClientesList({ clientes }: ClientesListProps) {
  return (
    <div className="space-y-3">
      {clientes.map(cliente => (
        <Link
          key={cliente.id}
          href={`/clientes/${cliente.id}`}
          className="group relative overflow-hidden rounded-2xl p-5 transition-all duration-300 active:scale-95 hover:scale-102"
        >
          {/* Gradient Background Based on State */}
          {cliente.estado === 'activo' && (
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-200/50"></div>
          )}
          {cliente.estado === 'alerta' && (
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-200/50"></div>
          )}
          {cliente.estado === 'bloqueado' && (
            <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 via-red-500/5 to-transparent border border-red-200/50"></div>
          )}

          {/* Shadow Elevation */}
          <div className="absolute inset-0 shadow-lg shadow-blue-500/5 group-hover:shadow-blue-500/10 rounded-2xl transition-shadow duration-300"></div>

          {/* Content */}
          <div className="relative z-10 space-y-3">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-bold text-slate-900 leading-tight truncate">
                  {cliente.nombre}
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-600 mt-1">
                  <Phone className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">{cliente.contacto.telefono || 'Sin teléfono'}</span>
                </div>
              </div>

              {/* Estado Badge */}
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest flex-shrink-0 ${
                cliente.estado === 'activo' ? 'bg-emerald-100/80 text-emerald-700' :
                cliente.estado === 'alerta' ? 'bg-amber-100/80 text-amber-700' :
                'bg-red-100/80 text-red-700'
              }`}>
                {cliente.estado === 'activo' && <TrendingUp className="w-3 h-3" />}
                {cliente.estado !== 'activo' && <AlertCircle className="w-3 h-3" />}
                {estadoLabel[cliente.estado]}
              </div>
            </div>

            {/* Divider */}
            <div className="h-px bg-gradient-to-r from-transparent via-slate-200/50 to-transparent"></div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3">
              {/* Crédito */}
              <div className="bg-white/50 backdrop-blur-sm rounded-xl p-3 border border-blue-200/30">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Crédito</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black text-blue-600">
                    {cliente.credito >= 1000000 
                      ? (cliente.credito / 1000000).toFixed(1) + 'M'
                      : cliente.credito >= 1000
                      ? (cliente.credito / 1000).toFixed(0) + 'k'
                      : cliente.credito}
                  </span>
                  <DollarSign className="w-4 h-4 text-blue-500" />
                </div>
              </div>

              {/* Deuda */}
              <div className={`rounded-xl p-3 border transition-colors ${
                cliente.deuda > 0
                  ? 'bg-red-50/50 border-red-200/30'
                  : 'bg-emerald-50/50 border-emerald-200/30'
              }`}>
                <p className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Deuda</p>
                <div className="flex items-baseline gap-1">
                  <span className={`text-2xl font-black ${
                    cliente.deuda > 0 ? 'text-red-600' : 'text-emerald-600'
                  }`}>
                    ${(cliente.deuda / 1000).toFixed(0)}k
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
