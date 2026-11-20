"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Dialog, Stepper, TextField } from '@felipechandiadev/ui';
import { WizardFooter } from '@/shared/components/ui/Wizard/WizardFooter';
import {
  createPlanAction,
  deletePlanAction,
  previewPlanAction,
  updatePlanAction,
  type CommissionPlan,
  type PlanPreviewRow,
  type PlanTier,
} from '../actions/commission-plans.actions';

interface Props {
  plans: CommissionPlan[];
}

interface TierDraft {
  fromPercent: string;
  percentage: string;
}

interface Draft {
  id?: string;
  name: string;
  description: string;
  bonusAmount: string;
  tiers: TierDraft[];
}

const money = (value: number) => `$${Math.round(value).toLocaleString('es-CL')}`;
const num = (value: string) => Number(value.replace(',', '.').trim());

const EMPTY_DRAFT: Draft = {
  name: '',
  description: '',
  bonusAmount: '0',
  tiers: [
    { fromPercent: '0', percentage: '1' },
    { fromPercent: '100', percentage: '2' },
  ],
};

function toDraft(plan: CommissionPlan): Draft {
  return {
    id: plan.id,
    name: plan.name,
    description: plan.description ?? '',
    bonusAmount: String(plan.bonusAmount),
    tiers: plan.tiers.map((t) => ({ fromPercent: String(t.fromPercent), percentage: String(t.percentage) })),
  };
}

/** Convierte el borrador a tramos numéricos, o devuelve el motivo por el que aún no es válido. */
function parseTiers(draft: Draft): { tiers: PlanTier[] } | { error: string } {
  const tiers = draft.tiers.map((t) => ({ fromPercent: num(t.fromPercent), percentage: num(t.percentage) }));
  if (tiers.some((t) => Number.isNaN(t.fromPercent) || Number.isNaN(t.percentage))) {
    return { error: 'Todos los tramos necesitan un cumplimiento y un porcentaje numéricos.' };
  }
  return { tiers };
}

const STEPS = [
  { id: 'datos', title: 'Datos', description: 'Nombre y bono' },
  { id: 'tramos', title: 'Tramos', description: 'Porcentaje según cumplimiento' },
  { id: 'simular', title: 'Simular', description: 'Ver cuánto pagaría y guardar' },
];

/** Misma regla que valida el servidor: parte en 0%, los tramos crecen y los % están entre 0 y 100. */
function tiersProblem(tiers: PlanTier[]): string | null {
  if (tiers.length === 0) return 'El plan necesita al menos un tramo.';
  const sorted = [...tiers].sort((a, b) => a.fromPercent - b.fromPercent);
  if (sorted[0].fromPercent !== 0) return 'El primer tramo debe partir en 0% de cumplimiento.';
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].fromPercent === sorted[i - 1].fromPercent) return 'Dos tramos no pueden partir en el mismo cumplimiento.';
  }
  if (sorted.some((t) => t.fromPercent < 0 || t.fromPercent > 1000)) return 'El cumplimiento de un tramo debe estar entre 0% y 1000%.';
  if (sorted.some((t) => t.percentage < 0 || t.percentage > 100)) return 'El porcentaje de un tramo debe estar entre 0% y 100%.';
  return null;
}

export function CommissionPlansPanel({ plans }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] = useState('1000000');
  const [preview, setPreview] = useState<PlanPreviewRow[] | null>(null);

  const open = (next: Draft) => {
    setDraft(next);
    setStep(0);
    setError(null);
    setPreview(null);
  };

  const updateTier = (index: number, patch: Partial<TierDraft>) => {
    setPreview(null);
    setDraft((d) => (d ? { ...d, tiers: d.tiers.map((t, i) => (i === index ? { ...t, ...patch } : t)) } : d));
  };

  const addTier = () => {
    setPreview(null);
    setDraft((d) => (d ? { ...d, tiers: [...d.tiers, { fromPercent: '', percentage: '' }] } : d));
  };

  const removeTier = (index: number) => {
    setPreview(null);
    setDraft((d) => (d ? { ...d, tiers: d.tiers.filter((_, i) => i !== index) } : d));
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la acción');
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(async () => {
      if (!draft) return;
      const parsed = parseTiers(draft);
      if ('error' in parsed) throw new Error(parsed.error);
      const bonusAmount = num(draft.bonusAmount || '0');
      if (!Number.isInteger(bonusAmount) || bonusAmount < 0) throw new Error('El bono debe ser un monto entero de 0 o más.');
      const input = { name: draft.name.trim(), description: draft.description.trim() || undefined, bonusAmount, tiers: parsed.tiers };
      if (draft.id) await updatePlanAction(draft.id, input);
      else await createPlanAction(input);
      setDraft(null);
      router.refresh();
    });

  const simulate = () =>
    run(async () => {
      if (!draft) return;
      const parsed = parseTiers(draft);
      if ('error' in parsed) throw new Error(parsed.error);
      const target = num(previewTarget);
      if (!Number.isInteger(target) || target < 1) throw new Error('La meta de ejemplo debe ser un monto entero mayor que 0.');
      setPreview(await previewPlanAction({ target, bonusAmount: num(draft.bonusAmount || '0') || 0, tiers: parsed.tiers }));
    });

  /** Avanza validando el paso actual; en el último paso guarda el plan. */
  const goNext = () => {
    if (!draft) return;
    setError(null);
    if (step === 0) {
      if (draft.name.trim().length < 2) return setError('El nombre debe tener al menos 2 caracteres.');
      const bonus = num(draft.bonusAmount || '0');
      if (!Number.isInteger(bonus) || bonus < 0) return setError('El bono debe ser un monto entero de 0 o más.');
      return setStep(1);
    }
    if (step === 1) {
      const parsed = parseTiers(draft);
      if ('error' in parsed) return setError(parsed.error);
      const problem = tiersProblem(parsed.tiers);
      if (problem) return setError(problem);
      setStep(2);
      void simulate();
      return;
    }
    void save();
  };

  const remove = (plan: CommissionPlan) =>
    run(async () => {
      await deletePlanAction(plan.id);
      router.refresh();
    });

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-neutral-600">
          Un plan escalonado reemplaza el porcentaje plano: el % que se paga depende del cumplimiento de la meta del mes. Cada tramo paga su % solo
          sobre la parte de la base que cae dentro de él. Si un vendedor con plan no tiene meta ese mes, se usa su porcentaje plano.
        </p>
        <Button variant="primary" size="sm" onClick={() => open(EMPTY_DRAFT)}>
          Nuevo plan
        </Button>
      </div>

      {error && !draft && <Alert variant="error">{error}</Alert>}

      {plans.length === 0 ? (
        <p className="text-sm text-neutral-500">Aún no hay planes de comisión.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {plans.map((plan) => (
            <li key={plan.id} className="space-y-3 rounded-lg border border-neutral-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-neutral-900">{plan.name}</h3>
                  {plan.description && <p className="text-sm text-neutral-600">{plan.description}</p>}
                </div>
                <span className="whitespace-nowrap rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-neutral-700">
                  {plan.sellersCount} {plan.sellersCount === 1 ? 'vendedor' : 'vendedores'}
                </span>
              </div>
              <table className="w-full text-sm">
                <thead className="text-left text-neutral-500">
                  <tr>
                    <th className="py-1 font-medium">Desde</th>
                    <th className="py-1 text-right font-medium">Comisión</th>
                  </tr>
                </thead>
                <tbody>
                  {plan.tiers.map((tier) => (
                    <tr key={tier.fromPercent} className="border-t border-neutral-100">
                      <td className="py-1">{tier.fromPercent}% de la meta</td>
                      <td className="py-1 text-right font-semibold">{tier.percentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {plan.bonusAmount > 0 && <p className="text-sm text-emerald-700">Bono al cumplir la meta: {money(plan.bonusAmount)}</p>}
              <div className="flex gap-2">
                <Button variant="outlined" size="sm" onClick={() => open(toDraft(plan))}>
                  Editar
                </Button>
                <Button variant="text" size="sm" disabled={busy || plan.sellersCount > 0} onClick={() => remove(plan)}>
                  Eliminar
                </Button>
                {plan.sellersCount > 0 && <span className="self-center text-xs text-neutral-500">Asignado: no se puede eliminar</span>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? 'Editar plan' : 'Nuevo plan'} size="lg" hideActions>
        {draft && (
          <Stepper
            steps={STEPS}
            activeIndex={step}
            allowClickCompletedSteps={!busy}
            onCompletedStepClick={(index) => setStep(index)}
            footer={
              <WizardFooter
                step={step}
                total={STEPS.length}
                busy={busy}
                onCancel={() => setDraft(null)}
                onBack={() => setStep(Math.max(0, step - 1))}
                onNext={goNext}
                finishLabel="Guardar plan"
              />
            }
          >
            <div className="space-y-4 py-2">
              {error && <Alert variant="error">{error}</Alert>}

              {step === 0 && (
                <div className="space-y-4">
                  <TextField label="Nombre" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
                  <TextField label="Descripción (opcional)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
                  <TextField
                    label="Bono al cumplir la meta (pesos, 0 = sin bono)"
                    type="number"
                    min={0}
                    step="1"
                    value={draft.bonusAmount}
                    onChange={(e) => {
                      setPreview(null);
                      setDraft({ ...draft, bonusAmount: e.target.value });
                    }}
                  />
                </div>
              )}

              {step === 1 && (
                <div className="space-y-2">
                  <p className="text-sm text-neutral-600">
                    Cada tramo paga su % solo sobre la parte de la base que cae dentro de él, desde su cumplimiento hasta el siguiente tramo.
                  </p>
                  {draft.tiers.map((tier, index) => (
                    <div key={index} className="flex items-end gap-2">
                      <TextField
                        label="Desde (% de la meta)"
                        type="number"
                        min={0}
                        step="0.01"
                        value={tier.fromPercent}
                        onChange={(e) => updateTier(index, { fromPercent: e.target.value })}
                      />
                      <TextField
                        label="Comisión (%)"
                        type="number"
                        min={0}
                        max={100}
                        step="0.01"
                        value={tier.percentage}
                        onChange={(e) => updateTier(index, { percentage: e.target.value })}
                      />
                      <Button variant="text" size="sm" disabled={draft.tiers.length <= 1} onClick={() => removeTier(index)} aria-label="Quitar tramo">
                        Quitar
                      </Button>
                    </div>
                  ))}
                  <Button variant="outlined" size="sm" disabled={draft.tiers.length >= 8} onClick={addTier}>
                    Agregar tramo
                  </Button>
                  <p className="text-xs text-neutral-500">El primer tramo debe partir en 0%.</p>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <div className="flex items-end gap-2">
                    <TextField label="Meta de ejemplo (pesos)" type="number" min={1} step="1" value={previewTarget} onChange={(e) => setPreviewTarget(e.target.value)} />
                    <Button variant="outlined" size="sm" disabled={busy} onClick={simulate}>
                      Simular
                    </Button>
                  </div>
                  {preview && (
                    <table className="w-full text-sm">
                      <thead className="text-left text-neutral-500">
                        <tr>
                          <th className="py-1 font-medium">Cumplimiento</th>
                          <th className="py-1 text-right font-medium">Base</th>
                          <th className="py-1 text-right font-medium">Comisión</th>
                        </tr>
                      </thead>
                      <tbody>
                        {preview.map((row) => (
                          <tr key={row.attainmentPercent} className="border-t border-neutral-200">
                            <td className="py-1">{row.attainmentPercent}%</td>
                            <td className="py-1 text-right">{money(row.base)}</td>
                            <td className="py-1 text-right font-semibold">
                              {money(row.amount)}
                              {row.bonusApplied ? ' (con bono)' : ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {draft.id && <Alert variant="warning">Los vendedores que tienen este plan lo usarán con los valores nuevos desde ahora.</Alert>}
                </div>
              )}
            </div>
          </Stepper>
        )}
      </Dialog>
    </div>
  );
}
