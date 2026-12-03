'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Banknote, CheckCircle2, Clock, DollarSign, XCircle } from 'lucide-react';
import { SuccessModal } from '@/shared/components/SuccessModal';
import { StepProgress } from '@/shared/components/StepProgress';
import { useCashBalance, useCreateSettlement, useMySettlements } from '@/features/rendicion/hooks/useRendicion';
import type { SettlementStatus } from '@/features/rendicion/services/rendicion.service';

const money = (value: number) => `$${Math.round(value).toLocaleString('es-CL')}`;

const STATUS_UI: Record<SettlementStatus, { label: string; className: string; Icon: typeof Clock }> = {
  PENDING: { label: 'En revisión', className: 'bg-amber-50 text-amber-700 border-amber-100', Icon: Clock },
  CONFIRMED: { label: 'Confirmada', className: 'bg-emerald-50 text-emerald-700 border-emerald-100', Icon: CheckCircle2 },
  REJECTED: { label: 'Rechazada', className: 'bg-red-50 text-red-700 border-red-100', Icon: XCircle },
};

export default function RendicionPage() {
  const router = useRouter();
  const { data: balance, isLoading: loadingBalance, error: balanceError } = useCashBalance();
  const { data: history = [] } = useMySettlements();
  const { mutateAsync: createSettlement, isPending, error: submitError, reset } = useCreateSettlement();

  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [step, setStep] = useState<0 | 1>(0);

  const available = balance?.available ?? 0;

  // Propone rendir todo lo que tiene en su poder; el vendedor puede bajarlo si debe explicar una diferencia.
  useEffect(() => {
    if (balance && amount === '') setAmount(String(balance.available));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [balance?.available]);

  const numericAmount = Number(amount);
  const hasDifference = available > 0 && numericAmount > 0 && numericAmount < available;
  const tooMuch = numericAmount > available;
  const needsNotes = hasDifference && !notes.trim();
  const canContinue = available > 0 && Number.isInteger(numericAmount) && numericAmount > 0 && !tooMuch && !needsNotes;
  const canSubmit = !isPending && canContinue;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    try {
      await createSettlement({ amount: numericAmount, notes: notes.trim() || undefined });
      setShowSuccess(true);
    } catch {
      // el mensaje del servidor se muestra debajo del formulario
    }
  };

  if (showSuccess) {
    return <SuccessModal type="RENDICIÓN ENVIADA" onClose={() => router.push('/home')} />;
  }

  return (
    <main className="p-6 pb-32 space-y-8">
      <div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">Rendición de caja</h2>
        <p className="text-slate-600 font-bold text-sm">Entrega el efectivo y los cheques que cobraste</p>
      </div>

      {/* Saldo */}
      <section className="grid grid-cols-2 gap-3" aria-label="Saldo en tu poder">
        <div className="col-span-2 bg-slate-900 text-white p-5 rounded-3xl">
          <p className="text-xs font-black uppercase tracking-widest text-slate-300 flex items-center gap-2">
            <Banknote className="w-4 h-4" /> En tu poder
          </p>
          <p className="text-3xl font-black mt-1">{loadingBalance ? 'Cargando...' : money(available)}</p>
          <p className="text-xs font-bold text-slate-400 mt-1">Efectivo y cheques por rendir</p>
        </div>
        <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100">
          <p className="text-[11px] font-black uppercase tracking-widest text-amber-700">En revisión</p>
          <p className="text-lg font-black text-amber-800">{money(balance?.pending ?? 0)}</p>
        </div>
        <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
          <p className="text-[11px] font-black uppercase tracking-widest text-emerald-700">Ya entregado</p>
          <p className="text-lg font-black text-emerald-800">{money(balance?.confirmed ?? 0)}</p>
        </div>
      </section>

      {balanceError && (
        <p role="alert" className="text-sm font-bold text-red-600">No pudimos cargar tu saldo. Intenta de nuevo.</p>
      )}

      {/* Formulario */}
      {available > 0 ? (
        <form onSubmit={handleSubmit} className="space-y-6">
          <StepProgress steps={['Monto y notas', 'Confirmar y enviar']} current={step} />

          {step === 0 && (
          <>
          <div>
            <label htmlFor="monto" className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Monto que entregas
            </label>
            <div className="relative">
              <DollarSign className="absolute left-4 top-4 w-5 h-5 text-slate-300" aria-hidden />
              <input
                id="monto"
                type="number"
                inputMode="numeric"
                required
                min="1"
                step="1"
                max={available}
                value={amount}
                onChange={(e) => { setAmount(e.target.value); reset(); }}
                className="w-full bg-slate-50 border border-slate-200 p-4 pl-12 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
              />
            </div>
            {tooMuch && (
              <p role="alert" className="text-xs font-bold text-red-600 mt-2 px-1">
                No puedes entregar más de lo que tienes en tu poder ({money(available)}).
              </p>
            )}
          </div>

          <div>
            <label htmlFor="notas" className="text-xs font-black uppercase tracking-widest text-slate-600 block mb-2 px-1">
              Notas {hasDifference ? '(obligatorio)' : '(opcional)'}
            </label>
            <textarea
              id="notas"
              value={notes}
              onChange={(e) => { setNotes(e.target.value); reset(); }}
              placeholder={hasDifference ? 'Explica por qué entregas menos de lo cobrado' : 'Observaciones sobre la rendición...'}
              className="w-full bg-slate-50 border border-slate-200 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm resize-none"
              rows={3}
              maxLength={1000}
            />
          </div>

          {hasDifference && (
            <div className="bg-orange-50 p-4 rounded-2xl border border-orange-100 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" aria-hidden />
              <p className="text-orange-700 text-xs font-bold leading-relaxed">
                Entregas {money(available - numericAmount)} menos de lo que cobraste. El administrador verá la diferencia.
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={!canContinue}
            onClick={() => setStep(1)}
            className="w-full bg-orange-600 text-white p-6 rounded-[2rem] font-black uppercase tracking-widest shadow-xl disabled:opacity-50 active:scale-95 transition-all"
          >
            Continuar
          </button>
          </>
          )}

          {step === 1 && (
          <>
            <section aria-label="Resumen de la rendición" className="bg-slate-50 border border-slate-200 rounded-3xl p-5 space-y-3">
              <div className="flex justify-between items-baseline">
                <span className="text-xs font-black uppercase tracking-widest text-slate-500">Vas a entregar</span>
                <span className="text-2xl font-black text-slate-900">{money(numericAmount)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-600">
                <span>En tu poder</span>
                <span>{money(available)}</span>
              </div>
              {hasDifference && (
                <div className="flex justify-between text-sm font-black text-orange-700">
                  <span>Diferencia declarada</span>
                  <span>{money(available - numericAmount)}</span>
                </div>
              )}
              {notes.trim() && <p className="text-sm font-bold text-slate-700 border-t border-slate-200 pt-3">Nota: {notes.trim()}</p>}
            </section>

            <p className="text-xs font-bold text-slate-500 px-1">
              Al enviar, el administrador revisará la rendición. Hasta que la confirme, este monto cuenta como &quot;en revisión&quot; y no podrás rendirlo otra vez.
            </p>

            {submitError && (
              <p role="alert" className="text-sm font-bold text-red-600">{submitError.message}</p>
            )}

            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setStep(0)}
                className="col-span-1 bg-white border-2 border-slate-200 text-slate-700 p-5 rounded-[2rem] font-black uppercase tracking-widest text-xs disabled:opacity-50 active:scale-95 transition-all"
              >
                Atrás
              </button>
              <button
                type="submit"
                disabled={!canSubmit}
                className="col-span-2 bg-orange-600 text-white p-5 rounded-[2rem] font-black uppercase tracking-widest shadow-xl disabled:opacity-50 active:scale-95 transition-all"
              >
                {isPending ? 'Enviando...' : 'Enviar rendición'}
              </button>
            </div>
          </>
          )}
        </form>
      ) : (
        !loadingBalance && (
          <p className="bg-slate-50 border border-slate-200 p-4 rounded-2xl text-sm font-bold text-slate-600">
            No tienes efectivo ni cheques pendientes de rendir.
          </p>
        )
      )}

      {/* Historial */}
      <section aria-label="Historial de rendiciones" className="space-y-3">
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-600">Mis rendiciones</h3>
        {history.length === 0 ? (
          <p className="text-sm font-bold text-slate-400">Aún no has enviado rendiciones.</p>
        ) : (
          <ul className="space-y-3">
            {history.map((s) => {
              const ui = STATUS_UI[s.status];
              return (
                <li key={s.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-black text-slate-900">{money(s.amount)}</p>
                      <p className="text-xs font-bold text-slate-400">
                        {s.documentNumber} · {new Date(s.createdAt).toLocaleDateString('es-CL')}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1 text-xs font-black px-3 py-1 rounded-full border ${ui.className}`}>
                      <ui.Icon className="w-3.5 h-3.5" aria-hidden /> {ui.label}
                    </span>
                  </div>
                  {s.difference > 0 && (
                    <p className="text-xs font-bold text-orange-700">Diferencia declarada: {money(s.difference)}</p>
                  )}
                  {s.status === 'REJECTED' && s.rejectionReason && (
                    <p className="text-xs font-bold text-red-700">Motivo: {s.rejectionReason}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
