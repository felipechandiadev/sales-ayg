'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Dialog, TextField } from '@felipechandiadev/ui';
import { DateTimeUtil } from '@/shared/utils/date-time.util';
import {
  confirmCashSettlementAction,
  rejectCashSettlementAction,
  type AdminCashSettlement,
  type SellerCashBalance,
  type SettlementStatus,
} from '../actions/cash-settlements.actions';

interface Props {
  settlements: AdminCashSettlement[];
  balances: SellerCashBalance[];
}

const money = (value: number) => `$${Math.round(value).toLocaleString('es-CL')}`;

const STATUS_STYLE: Record<SettlementStatus, { label: string; className: string }> = {
  PENDING: { label: 'Pendiente', className: 'bg-amber-100 text-amber-800' },
  CONFIRMED: { label: 'Confirmada', className: 'bg-emerald-100 text-emerald-800' },
  REJECTED: { label: 'Rechazada', className: 'bg-red-100 text-red-800' },
};

function sellerName(s: AdminCashSettlement): string {
  const person = s.seller?.person;
  return person ? `${person.firstName} ${person.lastName ?? ''}`.trim() : (s.seller?.userName ?? '—');
}

export function CashSettlementsPanel({ settlements, balances }: Props) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<AdminCashSettlement | null>(null);
  const [reason, setReason] = useState('');

  const pending = settlements.filter((s) => s.status === 'PENDING');

  const run = async (id: string, action: () => Promise<void>) => {
    setBusyId(id);
    setError(null);
    try {
      await action();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la acción');
    } finally {
      setBusyId(null);
    }
  };

  const submitReject = async () => {
    if (!rejecting) return;
    if (!reason.trim()) {
      setError('Indica el motivo del rechazo');
      return;
    }
    const target = rejecting;
    await run(target.id, () => rejectCashSettlementAction(target.id, reason.trim()));
    setRejecting(null);
    setReason('');
  };

  return (
    <div className="w-full space-y-8">
      {error && <Alert variant="error">{error}</Alert>}

      <section aria-labelledby="balances-title" className="space-y-3">
        <h2 id="balances-title" className="text-lg font-semibold text-neutral-900">
          Efectivo en poder de los vendedores
        </h2>
        {balances.length === 0 ? (
          <p className="text-sm text-neutral-500">Ningún vendedor ha cobrado efectivo o cheques todavía.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-neutral-200">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 text-left text-neutral-600">
                <tr>
                  <th className="px-3 py-2 font-medium">Vendedor</th>
                  <th className="px-3 py-2 text-right font-medium">Por rendir</th>
                  <th className="px-3 py-2 text-right font-medium">En revisión</th>
                  <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">Entregado</th>
                  <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">Cobrado</th>
                </tr>
              </thead>
              <tbody>
                {balances.map((b) => (
                  <tr key={b.userId} className="border-t border-neutral-100">
                    <td className="px-3 py-2">{b.vendor}</td>
                    <td className="px-3 py-2 text-right font-semibold">{money(b.available)}</td>
                    <td className="px-3 py-2 text-right">{money(b.pending)}</td>
                    <td className="hidden px-3 py-2 text-right sm:table-cell">{money(b.confirmed)}</td>
                    <td className="hidden px-3 py-2 text-right sm:table-cell">{money(b.collected)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="settlements-title" className="space-y-3">
        <h2 id="settlements-title" className="text-lg font-semibold text-neutral-900">
          Rendiciones {pending.length > 0 && <span className="text-amber-700">({pending.length} por revisar)</span>}
        </h2>
        {settlements.length === 0 ? (
          <p className="text-sm text-neutral-500">Aún no hay rendiciones.</p>
        ) : (
          <ul className="space-y-3">
            {settlements.map((s) => {
              const style = STATUS_STYLE[s.status];
              return (
                <li key={s.id} className="rounded-lg border border-neutral-200 bg-white p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-neutral-900">
                        {sellerName(s)} · {money(s.amount)}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {s.documentNumber} · {DateTimeUtil.format(s.createdAt)}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${style.className}`}>{style.label}</span>
                  </div>
                  {s.difference > 0 && (
                    <p className="text-sm text-orange-700">
                      Diferencia: {money(s.difference)} (el sistema esperaba {money(s.expectedAmount)})
                    </p>
                  )}
                  {s.notes && <p className="text-sm text-neutral-700">Nota del vendedor: {s.notes}</p>}
                  {s.status === 'REJECTED' && s.rejectionReason && (
                    <p className="text-sm text-red-700">Motivo del rechazo: {s.rejectionReason}</p>
                  )}
                  {s.status === 'PENDING' && (
                    <div className="flex gap-3 pt-1">
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busyId === s.id}
                        onClick={() => run(s.id, () => confirmCashSettlementAction(s.id))}
                      >
                        Confirmar recepción
                      </Button>
                      <Button
                        variant="outlined"
                        size="sm"
                        disabled={busyId === s.id}
                        onClick={() => {
                          setError(null);
                          setReason('');
                          setRejecting(s);
                        }}
                      >
                        Rechazar
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Dialog open={!!rejecting} onClose={() => setRejecting(null)} title="Rechazar rendición" size="xs" hideActions>
        <div className="space-y-4">
          <p className="text-sm text-neutral-700">
            {rejecting ? `${sellerName(rejecting)} · ${money(rejecting.amount)}. ` : ''}El dinero volverá a quedar en poder del
            vendedor.
          </p>
          <TextField label="Motivo" value={reason} onChange={(e) => setReason(e.target.value)} />
          {error && <Alert variant="error">{error}</Alert>}
          <div className="flex justify-between gap-3 pt-2">
            <Button type="button" variant="outlined" onClick={() => setRejecting(null)}>
              Cancelar
            </Button>
            <Button type="button" variant="primary" onClick={submitReject} disabled={!!busyId}>
              Rechazar rendición
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
