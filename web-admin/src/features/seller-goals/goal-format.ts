import type { GoalMetric, GoalStatus } from './actions/seller-goals.actions';

export const METRIC_LABEL: Record<GoalMetric, string> = {
  SALES: 'Ventas netas',
  COLLECTION: 'Cobranza neta',
  NEW_CUSTOMERS: 'Clientes nuevos',
};

export const METRICS: GoalMetric[] = ['SALES', 'COLLECTION', 'NEW_CUSTOMERS'];

export const STATUS_STYLE: Record<GoalStatus, { label: string; className: string }> = {
  ACHIEVED: { label: 'Cumplida', className: 'bg-emerald-100 text-emerald-800' },
  ON_TRACK: { label: 'En camino', className: 'bg-emerald-50 text-emerald-700' },
  AT_RISK: { label: 'En riesgo', className: 'bg-amber-100 text-amber-800' },
  BEHIND: { label: 'Atrasada', className: 'bg-red-100 text-red-800' },
  MISSED: { label: 'No cumplida', className: 'bg-red-100 text-red-800' },
  NOT_STARTED: { label: 'Por comenzar', className: 'bg-neutral-100 text-neutral-700' },
};

/** Montos en pesos; los clientes nuevos son una cantidad. */
export function formatAmount(metric: GoalMetric, value: number): string {
  return metric === 'NEW_CUSTOMERS' ? String(Math.round(value)) : `$${Math.round(value).toLocaleString('es-CL')}`;
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function periodLabel(period: string): string {
  const [year, month] = period.split('-');
  return `${MONTHS[Number(month) - 1] ?? period} ${year}`;
}

/** Mes anterior o siguiente (delta de ±1) de un período YYYY-MM. */
export function shiftPeriod(period: string, delta: number): string {
  const [year, month] = period.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
