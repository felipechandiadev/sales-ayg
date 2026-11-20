"use client";

import { useEffect, useMemo, useState } from 'react';
import { Alert, Dialog, Select, Stepper, TextField } from '@felipechandiadev/ui';
import { WizardFooter } from '@/shared/components/ui/Wizard/WizardFooter';
import { getGoalsAction, saveGoalsBulkAction, type GoalMetric, type GoalsOverview } from '../actions/seller-goals.actions';
import { METRICS, METRIC_LABEL, formatAmount, periodLabel, shiftPeriod } from '../goal-format';

interface Props {
  open: boolean;
  overview: GoalsOverview;
  onClose: () => void;
  /** Se llama tras guardar, para refrescar la pantalla. */
  onSaved: () => void;
}

const STEPS = [
  { id: 'origen', title: 'Punto de partida', description: 'Qué metas usar como base' },
  { id: 'metas', title: 'Metas', description: 'Definir por vendedor' },
  { id: 'revisar', title: 'Revisar', description: 'Confirmar los cambios' },
];

type Origin = 'existing' | 'previous';

const keyOf = (sellerId: string, metric: GoalMetric) => `${sellerId}:${metric}`;

/** Valor numérico de un campo, o null si está vacío; NaN si no es un entero positivo. */
function parseValue(raw: string | undefined): number | null {
  const text = (raw ?? '').trim();
  if (text === '') return null;
  const value = Number(text);
  return Number.isInteger(value) && value >= 1 ? value : Number.NaN;
}

/**
 * Metas del mes para todos los vendedores en un solo flujo: elegir la base, ajustar cada valor y revisar los cambios
 * antes de guardar. Un campo vacío significa "sin meta" y no cambia nada; para quitar una meta se usa la pantalla de metas.
 */
export function GoalsWizard({ open, overview, onClose, onSaved }: Props) {
  const { period, sellers } = overview;
  const [step, setStep] = useState(0);
  const [origin, setOrigin] = useState<Origin>('previous');
  const [adjust, setAdjust] = useState('0');
  const [values, setValues] = useState<Record<string, string>>({});
  const [previous, setPrevious] = useState<GoalsOverview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Metas ya guardadas de este mes, por vendedor y métrica.
  const existing = useMemo(() => {
    const map = new Map<string, number>();
    for (const seller of sellers) for (const g of seller.goals) map.set(keyOf(seller.sellerId, g.metric), g.target);
    return map;
  }, [sellers]);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setOrigin('previous');
    setAdjust('0');
    setValues({});
    setError(null);
    setBusy(true);
    getGoalsAction(shiftPeriod(period, -1))
      .then(setPrevious)
      .catch(() => setPrevious(null))
      .finally(() => setBusy(false));
  }, [open, period]);

  const previousTargets = useMemo(() => {
    const map = new Map<string, number>();
    for (const seller of previous?.sellers ?? []) for (const g of seller.goals) map.set(keyOf(seller.sellerId, g.metric), g.target);
    return map;
  }, [previous]);

  /** Arma los valores iniciales según el punto de partida elegido. */
  const buildValues = (): Record<string, string> => {
    const factor = 1 + (Number(adjust.replace(',', '.')) || 0) / 100;
    const out: Record<string, string> = {};
    for (const seller of sellers) {
      for (const metric of METRICS) {
        const key = keyOf(seller.sellerId, metric);
        const current = existing.get(key);
        if (current !== undefined) {
          out[key] = String(current);
        } else if (origin === 'previous' && previousTargets.has(key)) {
          const base = previousTargets.get(key)!;
          out[key] = String(metric === 'NEW_CUSTOMERS' ? base : Math.max(1, Math.round(base * factor)));
        } else {
          out[key] = '';
        }
      }
    }
    return out;
  };

  const changes = useMemo(() => {
    const list: Array<{ sellerId: string; sellerName: string; metric: GoalMetric; before: number | null; after: number }> = [];
    let invalid = 0;
    for (const seller of sellers) {
      for (const metric of METRICS) {
        const key = keyOf(seller.sellerId, metric);
        const parsed = parseValue(values[key]);
        if (parsed === null) continue;
        if (Number.isNaN(parsed)) {
          invalid++;
          continue;
        }
        const before = existing.get(key) ?? null;
        if (before !== parsed) list.push({ sellerId: seller.sellerId, sellerName: seller.sellerName, metric, before, after: parsed });
      }
    }
    return { list, invalid };
  }, [values, sellers, existing]);

  const next = async () => {
    setError(null);
    if (step === 0) {
      setValues(buildValues());
      setStep(1);
      return;
    }
    if (step === 1) {
      if (changes.invalid > 0) {
        setError('Hay metas que no son números enteros mayores que 0. Corrígelas o déjalas vacías.');
        return;
      }
      setStep(2);
      return;
    }
    // Último paso: guardar.
    if (changes.list.length === 0) {
      onClose();
      return;
    }
    setBusy(true);
    try {
      await saveGoalsBulkAction(period, changes.list.map((c) => ({ sellerId: c.sellerId, metric: c.metric, targetAmount: c.after })));
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar las metas');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={`Metas de ${periodLabel(period)}`} size="xl" hideActions>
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
            onCancel={onClose}
            onBack={() => setStep(Math.max(0, step - 1))}
            onNext={next}
            cancelLabel={step === STEPS.length - 1 && changes.list.length > 0 ? 'Cancelar' : undefined}
            finishLabel={changes.list.length > 0 ? `Guardar ${changes.list.length} ${changes.list.length === 1 ? 'meta' : 'metas'}` : 'Cerrar'}
          />
        }
      >
        <div className="space-y-4 py-2">
          {error && <Alert variant="error">{error}</Alert>}

          {step === 0 && (
            <div className="space-y-4">
              <Select
                label="Punto de partida"
                value={origin}
                onChange={(id) => setOrigin(id as Origin)}
                options={[
                  { id: 'previous', label: `Completar con las de ${periodLabel(shiftPeriod(period, -1))}` },
                  { id: 'existing', label: 'Partir solo de lo que ya está definido' },
                ]}
              />
              {origin === 'previous' && (
                <>
                  <TextField
                    label="Ajuste a las metas en pesos (%)"
                    type="number"
                    step="0.1"
                    value={adjust}
                    onChange={(e) => setAdjust(e.target.value)}
                  />
                  <p className="text-sm text-neutral-600">
                    Por ejemplo, 5 sube cada meta copiada un 5%. Las metas que este mes ya tienen valor no se tocan, y las de clientes nuevos se copian tal cual.
                  </p>
                  {previous && previousTargets.size === 0 && <Alert variant="info">El mes anterior no tiene metas: partirás de cero.</Alert>}
                </>
              )}
              <p className="text-sm text-neutral-600">
                Después podrás cambiar cada valor. Solo se pueden definir metas del mes en curso o futuros.
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-2">
              <p className="text-sm text-neutral-600">Montos en pesos netos (sin IVA); clientes nuevos en cantidad. Un campo vacío significa sin meta.</p>
              <div className="max-h-80 overflow-auto rounded-lg border border-neutral-200">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-neutral-50 text-left text-neutral-600">
                    <tr>
                      <th className="px-3 py-2 font-medium">Vendedor</th>
                      {METRICS.map((m) => (
                        <th key={m} className="px-3 py-2 font-medium">
                          {METRIC_LABEL[m]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sellers.map((seller) => (
                      <tr key={seller.sellerId} className="border-t border-neutral-100">
                        <td className="px-3 py-2">{seller.sellerName}</td>
                        {METRICS.map((metric) => {
                          const key = keyOf(seller.sellerId, metric);
                          const parsed = parseValue(values[key]);
                          return (
                            <td key={metric} className="px-2 py-1">
                              <input
                                type="number"
                                min={1}
                                step={1}
                                inputMode="numeric"
                                aria-label={`${METRIC_LABEL[metric]} de ${seller.sellerName}`}
                                aria-invalid={Number.isNaN(parsed)}
                                className={`w-full rounded border px-2 py-1 text-right ${Number.isNaN(parsed) ? 'border-red-400' : 'border-neutral-300'}`}
                                value={values[key] ?? ''}
                                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              {changes.list.length === 0 ? (
                <Alert variant="info">No hay cambios que guardar: las metas ya están como las dejaste.</Alert>
              ) : (
                <>
                  <p className="text-sm text-neutral-700">
                    Se guardará{changes.list.length === 1 ? '' : 'n'} <span className="font-semibold">{changes.list.length}</span> {changes.list.length === 1 ? 'meta' : 'metas'} de {periodLabel(period)}. Los vendedores no reciben aviso por
                    esto; verán sus metas en su inicio.
                  </p>
                  <div className="max-h-72 overflow-auto rounded-lg border border-neutral-200">
                    <table className="w-full text-sm">
                      <thead className="bg-neutral-50 text-left text-neutral-600">
                        <tr>
                          <th className="px-3 py-2 font-medium">Vendedor</th>
                          <th className="px-3 py-2 font-medium">Meta</th>
                          <th className="px-3 py-2 text-right font-medium">Antes</th>
                          <th className="px-3 py-2 text-right font-medium">Ahora</th>
                        </tr>
                      </thead>
                      <tbody>
                        {changes.list.map((c) => (
                          <tr key={keyOf(c.sellerId, c.metric)} className="border-t border-neutral-100">
                            <td className="px-3 py-2">{c.sellerName}</td>
                            <td className="px-3 py-2">{METRIC_LABEL[c.metric]}</td>
                            <td className="px-3 py-2 text-right text-neutral-500">{c.before === null ? 'Sin meta' : formatAmount(c.metric, c.before)}</td>
                            <td className="px-3 py-2 text-right font-semibold">{formatAmount(c.metric, c.after)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </Stepper>
    </Dialog>
  );
}
