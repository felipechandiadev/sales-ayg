'use client';

import React, { useState } from 'react';
import { Header } from '@/shared/components/Header';
import { SuccessModal } from '@/shared/components/SuccessModal';
import { useRouter } from 'next/navigation';
import { AlertCircle, DollarSign, Calendar } from 'lucide-react';

export default function RendicionPage() {
  const router = useRouter();
  const [showSuccess, setShowSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    fechaRendicion: new Date().toISOString().split('T')[0],
    montoTotal: '',
    notas: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    setShowSuccess(true);
  };

  if (showSuccess) {
    return (
      <SuccessModal
        type="RENDICIÓN REGISTRADA"
        onClose={() => router.push('/home')}
      />
    );
  }

  return (
    <>
      <Header title="Rendición" showBack={false} />

      <main className="p-6 pb-32">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Info */}
          <div>
            <h2 className="text-2xl font-black text-slate-900 mb-2">
              Registra una Rendición
            </h2>
            <p className="text-slate-600 font-bold text-sm">
              Cierra tu jornada de ventas
            </p>
          </div>

          {/* Fecha */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Fecha de Rendición
            </label>
            <div className="relative">
              <Calendar className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
              <input
                type="date"
                required
                value={formData.fechaRendicion}
                onChange={e =>
                  setFormData(prev => ({ ...prev, fechaRendicion: e.target.value }))
                }
                className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
              />
            </div>
          </div>

          {/* Monto */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Monto Total a Rendición
            </label>
            <div className="relative">
              <DollarSign className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
              <input
                type="number"
                required
                min="0"
                value={formData.montoTotal}
                onChange={e =>
                  setFormData(prev => ({ ...prev, montoTotal: e.target.value }))
                }
                placeholder="0.00"
                className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
              />
            </div>
          </div>

          {/* Notas */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Notas (opcional)
            </label>
            <textarea
              value={formData.notas}
              onChange={e => setFormData(prev => ({ ...prev, notas: e.target.value }))}
              placeholder="Observaciones sobre la rendición..."
              className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm resize-none"
              rows={3}
            />
          </div>

          {/* Info */}
          <div className="bg-orange-50 p-4 rounded-2xl border border-orange-100 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
            <p className="text-orange-700 text-xs font-bold leading-relaxed">
              La rendición cierra tu jornada de ventas. Asegúrate de incluir todos los montos cobrados.
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting || !formData.montoTotal}
            className="w-full bg-orange-600 text-white p-6 rounded-[2rem] font-black uppercase tracking-widest shadow-xl disabled:opacity-50 active:scale-95 transition-all"
          >
            {submitting ? 'Registrando...' : 'Completar Rendición'}
          </button>
        </form>
      </main>
    </>
  );
}
