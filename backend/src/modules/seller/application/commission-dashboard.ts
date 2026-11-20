import type { GoalProgress, GoalStatus } from './goal-progress.service';

export type SellerHealth = GoalStatus | 'NO_GOALS';

/** De peor a mejor: la salud de un vendedor es la de su meta en peor estado. */
const HEALTH_ORDER: SellerHealth[] = ['BEHIND', 'MISSED', 'AT_RISK', 'ON_TRACK', 'ACHIEVED', 'NOT_STARTED', 'NO_GOALS'];

export function worstHealth(goals: Array<Pick<GoalProgress, 'status'>>): SellerHealth {
  if (goals.length === 0) return 'NO_GOALS';
  return goals.map((g) => g.status).sort((a, b) => HEALTH_ORDER.indexOf(a) - HEALTH_ORDER.indexOf(b))[0];
}

/** Variación porcentual con un decimal; null si el período anterior no tuvo movimiento (con base cero no está definida). */
export function growthPercent(current: number, previous: number): number | null {
  if (!(previous > 0)) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/**
 * Alerta de mitad de mes: pasada la mitad del mes, una meta aún abierta con menos de la mitad de avance.
 * Solo aplica al mes en curso: un mes cerrado o por comenzar no genera alertas.
 */
export function isMidMonthAlert(goal: Pick<GoalProgress, 'status' | 'percent' | 'daysElapsed' | 'daysInMonth'>): boolean {
  const open = goal.status === 'ON_TRACK' || goal.status === 'AT_RISK' || goal.status === 'BEHIND';
  return open && goal.daysElapsed * 2 >= goal.daysInMonth && goal.percent < 50;
}

/** Comisión como % de las ventas netas; null si no hubo ventas. */
export function commissionRate(commission: number, netSales: number): number | null {
  if (!(netSales > 0)) return null;
  return Math.round((commission / netSales) * 1000) / 10;
}
