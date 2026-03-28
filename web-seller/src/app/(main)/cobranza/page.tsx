'use client';

import React, { useState } from 'react';
import { Header } from '@/shared/components/Header';
import { SuccessModal } from '@/shared/components/SuccessModal';
import { useRouter } from 'next/navigation';
import { AlertCircle, DollarSign, User } from 'lucide-react';
import { CLIENTES_MOCK } from '@/lib/mocks/clientes.mock';

export default function CobranzaPage() {
  const router = useRouter();
  const [showSuccess, setShowSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    clienteId: '',
    monto: '',
    metodo: 'efectivo' as 'efectivo' | 'transferencia' | 'tarjeta' | 'cheque',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    setShowSuccess(true);
  };

  const clientesConDeuda = CLIENTES_MOCK.filter(c => c.deuda > 0);

  if (showSuccess) {
    return (
      <SuccessModal
        type="PAGO REGISTRADO"
        onClose={() => router.push('/home')}
      />
    );
  }

  return (
    <>
      <Header title="Cobranza" showBack={false} />

      <main className="p-6 pb-32">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Info */}
          <div>
            <h2 className="text-2xl font-black text-slate-900 mb-2">
              Registra un Pago
            </h2>
            <p className="text-slate-600 font-bold text-sm">
              {clientesConDeuda.length} cliente{clientesConDeuda.length !== 1 ? 's' : ''} con deuda pendiente
            </p>
          </div>

          {/* Cliente */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Cliente
            </label>
            <div className="relative">
              <User className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
              <select
                required
                value={formData.clienteId}
                onChange={e => setFormData(prev => ({ ...prev, clienteId: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm appearance-none"
              >
                <option value="">Selecciona un cliente</option>
                {clientesConDeuda.map(cliente => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.nombre} (${cliente.deuda.toLocaleString('es-AR')} deuda)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Monto */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Monto a Cobrar
            </label>
            <div className="relative">
              <DollarSign className="absolute left-4 top-4 w-5 h-5 text-slate-300" />
              <input
                type="number"
                required
                min="0"
                value={formData.monto}
                onChange={e => setFormData(prev => ({ ...prev, monto: e.target.value }))}
                placeholder="0.00"
                className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
              />
            </div>
          </div>

          {/* Método */}
          <div>
            <label className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Método de Pago
            </label>
            <select
              value={formData.metodo}
              onChange={e => setFormData(prev => ({ ...prev, metodo: e.target.value as any }))}
              className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm appearance-none"
            >
              <option value="efectivo">Efectivo</option>
              <option value="transferencia">Transferencia</option>
              <option value="tarjeta">Tarjeta</option>
              <option value="cheque">Cheque</option>
            </select>
          </div>

          {/* Info */}
          <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <p className="text-blue-700 text-xs font-bold leading-relaxed">
              El pago se registrará en el sistema y se actualizará la deuda del cliente.
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting || !formData.clienteId || !formData.monto}
            className="w-full bg-emerald-600 text-white p-6 rounded-[2rem] font-black uppercase tracking-widest shadow-xl disabled:opacity-50 active:scale-95 transition-all"
          >
            {submitting ? 'Registrando...' : 'Registrar Pago'}
          </button>
        </form>
      </main>
    </>
  );
}
