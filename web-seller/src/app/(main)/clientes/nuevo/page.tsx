'use client';

import React, { useState } from 'react';
import { Header } from '@/shared/components/Header';
import { useRouter } from 'next/navigation';
import { AlertCircle, User, Phone, MapPin, DollarSign } from 'lucide-react';
import { CLIENTES_MOCK } from '@/lib/mocks/clientes.mock';

export default function NuevoClientePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '',
    contacto: {
      telefono: '',
      email: '',
      direccion: '',
    },
    credito: 10000,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500));

    // In a real app, this would call an API
    // For now, just redirect to clientes
    router.push('/clientes');
  };

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleContactChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      contacto: {
        ...prev.contacto,
        [field]: value,
      },
    }));
  };

  return (
    <>
      <Header title="Nuevo Cliente" showBack={true} onBack={() => router.back()} />

      <main className="p-6 pb-32">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Nombre */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Nombre del Cliente
            </label>
            <div className="relative">
              <User className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
              <input
                type="text"
                required
                value={formData.nombre}
                onChange={e => handleChange('nombre', e.target.value)}
                placeholder="Ej: Juan García"
                className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
              />
            </div>
          </div>

          {/* Teléfono */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Teléfono
            </label>
            <div className="relative">
              <Phone className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
              <input
                type="tel"
                value={formData.contacto.telefono}
                onChange={e => handleContactChange('telefono', e.target.value)}
                placeholder="+54 9 1234 56789"
                className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Email
            </label>
            <div className="relative">
              <User className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
              <input
                type="email"
                value={formData.contacto.email}
                onChange={e => handleContactChange('email', e.target.value)}
                placeholder="correo@ejemplo.com"
                className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
              />
            </div>
          </div>

          {/* Dirección */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Dirección
            </label>
            <div className="relative">
              <MapPin className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
              <input
                type="text"
                value={formData.contacto.direccion}
                onChange={e => handleContactChange('direccion', e.target.value)}
                placeholder="Calle, número, ciudad"
                className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
              />
            </div>
          </div>

          {/* Crédito */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Límite de Crédito
            </label>
            <div className="relative">
              <DollarSign className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
              <input
                type="number"
                value={formData.credito}
                onChange={e => handleChange('credito', parseFloat(e.target.value))}
                placeholder="10000"
                className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
              />
            </div>
          </div>

          {/* Info box */}
          <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <p className="text-blue-700 text-xs font-bold leading-relaxed">
              El nuevo cliente se creará en el sistema y podrás asignarle ventas inmediatamente.
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white p-6 rounded-[2rem] font-black uppercase tracking-widest shadow-xl disabled:opacity-50 active:scale-95 transition-all"
          >
            {loading ? 'Creando...' : 'Crear Cliente'}
          </button>
        </form>
      </main>
    </>
  );
}
