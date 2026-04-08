'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateCliente } from '@/features/clientes/hooks/useCreateCliente';
import { AlertCircle, User, Phone, MapPin, IdCard, Mail } from 'lucide-react';

// Función para formatear RUT chileno
function formatRUT(value: string): string {
  // Remover todo lo que no sea número o 'k'/'K'
  let cleanValue = value.replace(/[^0-9kK]/g, '');
  
  // Convertir 'K' a minúscula
  cleanValue = cleanValue.toLowerCase();
  
  if (cleanValue.length === 0) return '';
  if (cleanValue.length === 1) return cleanValue;
  
  if (cleanValue.length === 9 && !cleanValue.includes('k')) {
    // XX.XXX.XXX-X (8 dígitos + 1 DV)
    const numbers = cleanValue.slice(0, 8);
    const dv = cleanValue.slice(8);
    return numbers.slice(0, 2) + '.' + numbers.slice(2, 5) + '.' + numbers.slice(5) + '-' + dv;
  } else if (cleanValue.length === 8 && !cleanValue.includes('k')) {
    // X.XXX.XXX-X (7 dígitos + 1 DV)
    const numbers = cleanValue.slice(0, 7);
    const dv = cleanValue.slice(7);
    return numbers.slice(0, 1) + '.' + numbers.slice(1, 4) + '.' + numbers.slice(4) + '-' + dv;
  } else if (cleanValue.length === 9 && cleanValue.endsWith('k')) {
    // XX.XXX.XXX-k (8 dígitos + 'k')
    const numbers = cleanValue.slice(0, 8);
    return numbers.slice(0, 2) + '.' + numbers.slice(2, 5) + '.' + numbers.slice(5) + '-k';
  } else if (cleanValue.length === 8 && cleanValue.endsWith('k')) {
    // X.XXX.XXX-k (7 dígitos + 'k')
    const numbers = cleanValue.slice(0, 7);
    return numbers.slice(0, 1) + '.' + numbers.slice(1, 4) + '.' + numbers.slice(4) + '-k';
  } else {
    return cleanValue;
  }
}

export default function NuevoClientePage() {
  const router = useRouter();
  const { mutate, isPending, isError, error } = useCreateCliente();
  const [formData, setFormData] = useState({
    nombre: '',
    rut: '',
    telefono: '',
    email: '',
    direccion: '',
    paymentTermsDays: 30,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    mutate({
      name: formData.nombre,
      phone: formData.telefono,
      email: formData.email,
      address: formData.direccion,
      documentNumber: formData.rut,
      paymentTermsDays: formData.paymentTermsDays,
    });
  };

  return (
    <main className="p-6 pb-32">
      <form onSubmit={handleSubmit} className="space-y-6">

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
          <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">RUT</label>
          <div className="relative">
            <IdCard className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
            <input
              type="text"
              value={formData.rut}
              onChange={e => {
                const formatted = formatRUT(e.target.value);
                setFormData(prev => ({ ...prev, rut: formatted }));
              }}
              maxLength={12}
              placeholder="Ej: 12345678-9"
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
            <Mail className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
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

