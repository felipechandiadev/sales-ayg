'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateCliente } from '@/features/clientes/hooks/useCreateCliente';
import { AlertCircle, User, Phone, MapPin, DollarSign } from 'lucide-react';

export default function NuevoClientePage() {
  const router = useRouter();
  const { mutate, isPending, isError, error } = useCreateCliente();
  const [formData, setFormData] = useState({
    nombre: '',
    telefono: '',
    email: '',
    direccion: '',
    credito: 10000,
    paymentTermsDays: 30,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    mutate({
      name: formData.nombre,
      phone: formData.telefono,
      email: formData.email,
      address: formData.direccion,
      creditLimit: formData.credito,
      paymentTermsDays: formData.paymentTermsDays,
    });
  };

  return (
    <main className="p-6 pb-32">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="text-xs text-slate-600 font-bold uppercase tracking-widest">Crear nuevo cliente</div>

        <div>
          <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">Nombre del Cliente</label>
          <div className="relative">
            <User className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
            <input
              type="text"
              required
              value={formData.nombre}
              onChange={e => setFormData(prev => ({ ...prev, nombre: e.target.value }))}
              placeholder="Ej: Juan García"
              className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">Teléfono</label>
          <div className="relative">
            <Phone className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
            <input
              type="tel"
              value={formData.telefono}
              onChange={e => setFormData(prev => ({ ...prev, telefono: e.target.value }))}
              placeholder="+56 9 1234 56789"
              className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">Email</label>
          <div className="relative">
            <User className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
            <input
              type="email"
              value={formData.email}
              onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
              placeholder="correo@ejemplo.com"
              className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">Dirección</label>
          <div className="relative">
            <MapPin className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
            <input
              type="text"
              value={formData.direccion}
              onChange={e => setFormData(prev => ({ ...prev, direccion: e.target.value }))}
              placeholder="Calle, número, ciudad"
              className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">Límite de Crédito</label>
          <div className="relative">
            <DollarSign className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
            <input
              type="number"
              value={formData.credito}
              min={0}
              onChange={e => setFormData(prev => ({ ...prev, credito: Number(e.target.value) }))}
              placeholder="10000"
              className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">Plazo de pago (días)</label>
          <input
            type="number"
            value={formData.paymentTermsDays}
            min={0}
            onChange={e => setFormData(prev => ({ ...prev, paymentTermsDays: Number(e.target.value) }))}
            className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
          />
        </div>

        {isError && (
          <p className="text-sm text-red-600">Error creando cliente: {String(error)}</p>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="w-full bg-blue-600 text-white p-6 rounded-[2rem] font-black uppercase tracking-widest shadow-xl disabled:opacity-50 active:scale-95 transition-all"
        >
          {isPending ? 'Creando...' : 'Crear Cliente'}
        </button>
      </form>
    </main>
  );
}

