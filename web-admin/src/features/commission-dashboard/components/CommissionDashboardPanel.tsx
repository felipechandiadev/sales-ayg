"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Dialog, Select, TextField } from '@felipechandiadev/ui';
import { METRIC_LABEL, STATUS_STYLE, formatAmount, periodLabel, shiftPeriod } from '@/features/seller-goals/goal-format';
import { getPlansAction, type CommissionPlan } from '@/features/commission-plans/actions/commission-plans.actions';
import {
  simulateCommissionAction,
  type CommissionDashboard,
  type CommissionType,
  type DashboardSeller,
  type SellerHealth,
  type SimulationResult,
} from '../actions/commission-dashboard.actions';

interface Props {
  dashboard: CommissionDashboard;
  /** Mes en curso (YYYY-MM, hora de Santiago). */
  currentPeriod: string;
}

const money = (value: number) => `$${Math.round(value).toLocaleString('es-CL')}`;
const signed = (value: number) => `${value > 0 ? '+' : ''}${money(value)}`;

const HEALTH_STYLE: Record<SellerHealth, { label: string; className: string }> = {
  ...STATUS_STYLE,
  NO_GOALS: { label: 'Sin metas', className: 'bg-neutral-100 text-neutral-600' },
};

const BAR_COLOR: Record<string, string> = {
  ACHIEVED: 'bg-emerald-500',
  ON_TRACK: 'bg-emerald-400',
  AT_RISK: 'bg-amber-400',
  BEHIND: 'bg-red-400',
  MISSED: 'bg-red-400',
  NOT_STARTED: 'bg-neutral-300',
};

const TYPE_OPTIONS = [
  { id: 'SALES', label: 'Ventas' },
  { id: 'COLLECTION', label: 'Cobranza' },
];

const KEEP = 'KEEP';
const NO_PLAN = 'NONE';

function Growth({ value }: { value: number | null }) {
  if (value === null) return <span className="text-neutral-400">—</span>;
  const color = value > 0 ? 'text-emerald-700' : value < 0 ? 'text-red-700' : 'text-neutral-600';
  return <span className={color}>{value > 0 ? '+' : ''}{value}%</span>;
}

function SummaryCard({ label, value, hint, tone }: { label: string; value: string; hint?: React.ReactNode; tone?: 'warn' }) {
  return (
    <div className={`rounded-lg border p-4 ${tone === 'warn' ? 'border-amber-200 bg-amber-50' : 'border-neutral-200 bg-white'}`}>
      <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-neutral-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-neutral-600">{hint}</p>}
    </div>
  );
}

export function CommissionDashboardPanel({ dashboard, currentPeriod }: Props) {
  const router = useRouter();
  const { period, summary, sellers } = dashboard;

  const [simSeller, setSimSeller] = useState<DashboardSeller | null>(null);
  const [plans, setPlans] = useState<CommissionPlan[]>([]);
  const [simType, setSimType] = useState<string | number | null>(KEEP);
  const [simPercentage, setSimPercentage] = useState('');
  const [simPlan, setSimPlan] = useState<string | number | null>(KEEP);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goTo = (target: string) => router.push(`/admin/sellers/performance?period=${target}`);

  const openSimulator = async (seller: DashboardSeller) => {
    setSimSeller(seller);
    setSimType(KEEP);
    setSimPercentage('');
    setSimPlan(KEEP);
    setResult(null);
    setError(null);
    if (plans.length === 0) {
      try {
        setPlans(await getPlansAction());
      } catch {
        // Sin la lista de planes se puede simular igual el tipo y el porcentaje.
      }
    }
  };

  const simulate = async () => {
    if (!simSeller) return;
    setBusy(true);
    setError(null);
    try {
      const percentage = simPercentage.trim() === '' ? undefined : Number(simPercentage.replace(',', '.'));
      if (percentage !== undefined && (Number.isNaN(percentage) || percentage < 0 || percentage > 100)) {
        throw new Error('El porcentaje debe estar entre 0 y 100.');
      }
      setResult(
        await simulateCommissionAction({
          sellerId: simSeller.sellerId,
          period,
          commissionType: simType === KEEP ? undefined : (simType as CommissionType),
          commissionPercentage: percentage,
          commissionPlanId: simPlan === KEEP ? undefined : simPlan === NO_PLAN ? null : String(simPlan),
        }),
      );
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'No se pudo simular');
    } finally {
      setBusy(false);
    }
  };

  const planOptions = [
    { id: KEEP, label: 'Mantener el actual' },
    { id: NO_PLAN, label: 'Sin plan (porcentaje plano)' },
    ...plans.map((p) => ({ id: p.id, label: p.name })),
  ];

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outlined" size="sm" onClick={() => goTo(shiftPeriod(period, -1))} aria-label="Mes anterior">
          ←
        </Button>
        <h2 className="min-w-40 text-center text-lg font-semibold capitalize text-neutral-900">{periodLabel(period)}</h2>
        <Button variant="outlined" size="sm" disabled={period >= currentPeriod} onClick={() => goTo(shiftPeriod(period, 1))} aria-label="Mes siguiente">
          →
        </Button>
        {period !== currentPeriod && (
          <Button variant="text" size="sm" onClick={() => goTo(currentPeriod)}>
            Mes actual
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard
          label="Ventas netas"
          value={money(summary.netSales)}
          hint={<>vs {periodLabel(dashboard.previousPeriod)}: <Growth value={summary.salesGrowthPercent} /></>}
        />
        <SummaryCard
          label="Comisiones del mes"
          value={money(summary.commission)}
          hint={summary.commissionRatePercent !== null ? `${summary.commissionRatePercent}% de las ventas netas` : 'Sin ventas en el mes'}
        />
        <SummaryCard
          label="Metas"
          value={`${summary.goalsAchieved} de ${summary.goalsTotal} cumplidas`}
          hint={`${summary.goalsAtRisk} en riesgo · ${summary.goalsBehind} atrasadas o no cumplidas`}
        />
        <SummaryCard
          label="Alertas"
          value={String(summary.alertsCount)}
          hint="Bajo la mitad de la meta pasada la mitad del mes"
          tone={summary.alertsCount > 0 ? 'warn' : undefined}
        />
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-200">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-neutral-600">
            <tr>
              <th className="px-3 py-2 font-medium">#</th>
              <th className="px-3 py-2 font-medium">Vendedor</th>
              <th className="px-3 py-2 text-right font-medium">Ventas netas</th>
              <th className="hidden px-3 py-2 text-right font-medium md:table-cell">vs mes anterior</th>
              <th className="px-3 py-2 text-right font-medium">Comisión</th>
              <th className="px-3 py-2 font-medium">Metas</th>
              <th className="px-3 py-2 font-medium">Estado</th>
              <th className="px-3 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {sellers.map((s) => {
              const health = HEALTH_STYLE[s.health];
              return (
                <tr key={s.sellerId} className="border-t border-neutral-100 align-top">
                  <td className="px-3 py-2 text-neutral-500">{s.ranking}</td>
                  <td className="px-3 py-2">
                    {s.sellerName}
                    <span className="block text-xs text-neutral-500">
                      {s.commission.planName
                        ? `Plan ${s.commission.planName}${s.commission.planApplied ? '' : ' (sin meta, rige el %)'}`
                        : `${s.commission.percentage}% · ${s.commission.type === 'COLLECTION' ? 'cobranza' : 'ventas'}`}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right">{money(s.netSales)}</td>
                  <td className="hidden px-3 py-2 text-right md:table-cell">
                    <Growth value={s.salesGrowthPercent} />
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">{money(s.commission.amount)}</td>
                  <td className="min-w-48 px-3 py-2">
                    {s.goals.length === 0 ? (
                      <span className="text-neutral-400">—</span>
                    ) : (
                      <div className="space-y-2">
                        {s.goals.map((g) => (
                          <div key={g.id} className="space-y-0.5">
                            <div className="flex justify-between text-xs text-neutral-600">
                              <span>{METRIC_LABEL[g.metric]}</span>
                              <span>{g.percent}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                              <div className={`h-full rounded-full ${BAR_COLOR[g.status]}`} style={{ width: `${Math.min(g.percent, 100)}%` }} />
                            </div>
                            {g.status !== 'ACHIEVED' && g.status !== 'MISSED' && g.status !== 'NOT_STARTED' && (
                              <p className="text-xs text-neutral-500">Cierre estimado: {formatAmount(g.metric, g.projected)} ({g.projectedPercent}%)</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${health.className}`}>{health.label}</span>
                    {s.alerts.length > 0 && <span className="mt-1 block text-xs font-medium text-amber-700">⚠ Bajo la mitad de su meta</span>}
                  </td>
                  <td className="px-3 py-2">
                    <Button variant="text" size="sm" onClick={() => openSimulator(s)}>
                      Simular
                    </Button>
                  </td>
                </tr>
              );
            })}
            {sellers.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-neutral-500">
                  No hay vendedores.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!simSeller} onClose={() => setSimSeller(null)} title={simSeller ? `Simular comisión · ${simSeller.sellerName}` : 'Simular'} size="md" hideActions>
        {simSeller && (
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">
              Calcula cuánto habría ganado en {periodLabel(period)} con otra configuración. No guarda nada; el cambio real se hace en Vendedores.
            </p>
            <Select label="Tipo de comisión" value={simType} onChange={(id) => setSimType(id)} options={[{ id: KEEP, label: 'Mantener el actual' }, ...TYPE_OPTIONS]} />
            <TextField
              label={`Porcentaje (actual ${simSeller.commission.percentage}%)`}
              type="number"
              min={0}
              max={100}
              step="0.01"
              value={simPercentage}
              onChange={(e) => setSimPercentage(e.target.value)}
              placeholder="Dejar vacío para mantener"
            />
            <Select label="Plan escalonado" value={simPlan} onChange={(id) => setSimPlan(id)} options={planOptions} />

            {error && <Alert variant="error">{error}</Alert>}

            {result && (
              <div className="space-y-2 rounded-md bg-neutral-50 p-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Comisión actual</span>
                  <span className="font-medium">{money(result.current.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Comisión simulada</span>
                  <span className="font-semibold">{money(result.simulated.amount)}</span>
                </div>
                <div className="flex justify-between border-t border-neutral-200 pt-2">
                  <span className="text-neutral-600">Diferencia</span>
                  <span className={`font-semibold ${result.delta > 0 ? 'text-red-700' : result.delta < 0 ? 'text-emerald-700' : ''}`}>
                    {signed(result.delta)}
                    {result.deltaPercent !== null ? ` (${result.deltaPercent > 0 ? '+' : ''}${result.deltaPercent}%)` : ''}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-neutral-500">
                  <span>Comisiones de todos los vendedores</span>
                  <span>
                    {money(result.totalCommission.current)} → {money(result.totalCommission.simulated)}
                  </span>
                </div>
                {result.simulated.planName && !result.simulated.planApplied && (
                  <p className="text-xs text-amber-700">El plan no se aplicó: el vendedor no tiene meta este mes, así que se usó el porcentaje plano.</p>
                )}
              </div>
            )}

            <div className="flex justify-between gap-3 pt-2">
              <Button type="button" variant="outlined" onClick={() => setSimSeller(null)}>
                Cerrar
              </Button>
              <Button type="button" variant="primary" onClick={simulate} disabled={busy}>
                Simular
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
