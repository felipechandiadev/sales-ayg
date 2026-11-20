"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Dialog, TextField } from '@felipechandiadev/ui';
import { GoalsWizard } from './GoalsWizard';
import {
  copyGoalsAction,
  deleteGoalAction,
  saveGoalAction,
  type GoalMetric,
  type GoalProgress,
  type GoalsOverview,
  type SellerGoalsView,
} from '../actions/seller-goals.actions';
import { METRICS, METRIC_LABEL, STATUS_STYLE, formatAmount, periodLabel, shiftPeriod } from '../goal-format';

interface Props {
  overview: GoalsOverview;
  /** Mes en curso (YYYY-MM, hora de Santiago). Los meses anteriores son de solo lectura. */
  currentPeriod: string;
}

interface Editing {
  seller: SellerGoalsView;
  metric: GoalMetric;
  goal?: GoalProgress;
}

function ProgressBar({ percent, className }: { percent: number; className: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100" role="progressbar" aria-valuenow={Math.min(percent, 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${className}`} style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  );
}

const BAR_COLOR: Record<string, string> = {
  ACHIEVED: 'bg-emerald-500',
  ON_TRACK: 'bg-emerald-400',
  AT_RISK: 'bg-amber-400',
  BEHIND: 'bg-red-400',
  MISSED: 'bg-red-400',
  NOT_STARTED: 'bg-neutral-300',
};

export function SellerGoalsPanel({ overview, currentPeriod }: Props) {
  const router = useRouter();
  const { period, sellers } = overview;
  const editable = period >= currentPeriod;
  const [editing, setEditing] = useState<Editing | null>(null);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);

  const goTo = (target: string) => router.push(`/admin/sellers/goals?period=${target}`);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la acción');
    } finally {
      setBusy(false);
    }
  };

  const openEditor = (seller: SellerGoalsView, metric: GoalMetric, goal?: GoalProgress) => {
    setError(null);
    setEditing({ seller, metric, goal });
    setAmount(goal ? String(goal.target) : '');
  };

  const submit = async () => {
    if (!editing) return;
    const value = Number(amount.replace(/\./g, '').replace(',', '.').trim());
    if (!Number.isInteger(value) || value < 1) {
      setError('La meta debe ser un número entero mayor que 0.');
      return;
    }
    const current = editing;
    await run(async () => {
      await saveGoalAction({ sellerId: current.seller.sellerId, period, metric: current.metric, targetAmount: value });
      setEditing(null);
    });
  };

  const copyPrevious = () =>
    run(async () => {
      const { created } = await copyGoalsAction(shiftPeriod(period, -1), period);
      setNotice(
        created > 0
          ? `Se copiaron ${created} metas de ${periodLabel(shiftPeriod(period, -1))}.`
          : 'No había metas nuevas que copiar: el mes anterior no tiene metas o este mes ya las tiene.',
      );
    });

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outlined" size="sm" onClick={() => goTo(shiftPeriod(period, -1))} aria-label="Mes anterior">
            ←
          </Button>
          <h2 className="min-w-40 text-center text-lg font-semibold capitalize text-neutral-900">{periodLabel(period)}</h2>
          <Button variant="outlined" size="sm" onClick={() => goTo(shiftPeriod(period, 1))} aria-label="Mes siguiente">
            →
          </Button>
          {period !== currentPeriod && (
            <Button variant="text" size="sm" onClick={() => goTo(currentPeriod)}>
              Mes actual
            </Button>
          )}
        </div>
        {editable && (
          <div className="flex gap-2">
            <Button variant="outlined" size="sm" disabled={busy} onClick={copyPrevious}>
              Copiar metas de {periodLabel(shiftPeriod(period, -1))}
            </Button>
            <Button variant="primary" size="sm" disabled={busy} onClick={() => setWizardOpen(true)}>
              Definir metas del mes
            </Button>
          </div>
        )}
      </div>

      {!editable && <Alert variant="info">Los meses cerrados son de solo lectura.</Alert>}
      {notice && <Alert variant="info">{notice}</Alert>}
      {error && !editing && <Alert variant="error">{error}</Alert>}

      {sellers.length === 0 ? (
        <p className="text-sm text-neutral-500">No hay vendedores.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {sellers.map((seller) => (
            <li key={seller.sellerId} className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4">
              <h3 className="font-semibold text-neutral-900">{seller.sellerName}</h3>
              {METRICS.map((metric) => {
                const goal = seller.goals.find((g) => g.metric === metric);
                if (!goal) {
                  return (
                    <div key={metric} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-neutral-700">{METRIC_LABEL[metric]}</span>
                      {editable ? (
                        <Button variant="text" size="sm" onClick={() => openEditor(seller, metric)}>
                          Definir meta
                        </Button>
                      ) : (
                        <span className="text-neutral-400">Sin meta</span>
                      )}
                    </div>
                  );
                }
                const style = STATUS_STYLE[goal.status];
                return (
                  <div key={metric} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium text-neutral-800">{METRIC_LABEL[metric]}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.className}`}>{style.label}</span>
                    </div>
                    <ProgressBar percent={goal.percent} className={BAR_COLOR[goal.status]} />
                    <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs text-neutral-600">
                      <span>
                        {formatAmount(metric, goal.actual)} de {formatAmount(metric, goal.target)} ({goal.percent}%)
                      </span>
                      {goal.status !== 'NOT_STARTED' && goal.status !== 'MISSED' && goal.status !== 'ACHIEVED' && (
                        <span>
                          Proyección al cierre: {formatAmount(metric, goal.projected)} ({goal.projectedPercent}%)
                        </span>
                      )}
                    </div>
                    {editable && (
                      <div className="flex gap-2">
                        <Button variant="text" size="sm" onClick={() => openEditor(seller, metric, goal)}>
                          Cambiar
                        </Button>
                        <Button variant="text" size="sm" disabled={busy} onClick={() => run(() => deleteGoalAction(goal.id))}>
                          Quitar
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </li>
          ))}
        </ul>
      )}

      <GoalsWizard open={wizardOpen} overview={overview} onClose={() => setWizardOpen(false)} onSaved={() => router.refresh()} />

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing ? `${METRIC_LABEL[editing.metric]} · ${editing.seller.sellerName}` : 'Meta'}
        size="xs"
        hideActions
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-700">
            Meta de {periodLabel(period)}.{' '}
            {editing?.metric === 'NEW_CUSTOMERS'
              ? 'Cantidad de clientes nuevos asignados al vendedor.'
              : 'Monto neto, sin IVA, en pesos.'}
          </p>
          <TextField label="Meta" value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min={1} step="1" required />
          {error && <Alert variant="error">{error}</Alert>}
          <div className="flex justify-between gap-3 pt-2">
            <Button type="button" variant="outlined" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button type="button" variant="primary" onClick={submit} disabled={busy}>
              Guardar
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
