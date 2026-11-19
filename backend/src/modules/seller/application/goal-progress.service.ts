import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { DateTime } from 'luxon';
import { Seller } from '../domain/seller.entity';
import { SellerGoal, GoalMetric } from '../domain/seller-goal.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { DateTimeUtil } from '@shared/utils/date-time.util';
import { CommissionCalculatorService, CommissionPeriod, CommissionResult } from './commission-calculator.service';

export type GoalStatus = 'ACHIEVED' | 'ON_TRACK' | 'AT_RISK' | 'BEHIND' | 'MISSED' | 'NOT_STARTED';

/** Hitos de avance sobre los que se avisa al vendedor. */
export const GOAL_MILESTONES = [50, 80, 100] as const;

export interface GoalEvaluation {
  /** Avance real en la unidad de la métrica (pesos o cantidad). */
  actual: number;
  target: number;
  /** actual / target, en %, con un decimal. */
  percent: number;
  /** Cierre estimado del mes según el ritmo diario. Igual a `actual` si el mes ya cerró. */
  projected: number;
  projectedPercent: number;
  daysElapsed: number;
  daysInMonth: number;
  status: GoalStatus;
}

export interface GoalProgress extends GoalEvaluation {
  id: string;
  sellerId: string;
  period: string;
  metric: GoalMetric;
}

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function assertPeriod(period: unknown): string {
  if (typeof period !== 'string' || !PERIOD_RE.test(period)) {
    throw new BadRequestException('"period" debe tener formato YYYY-MM');
  }
  return period;
}

export function currentPeriod(now: DateTime = DateTimeUtil.now()): string {
  return now.toFormat('yyyy-MM');
}

/** Primer y último instante del mes `period` en hora de Santiago. */
export function periodRange(period: string): CommissionPeriod {
  const start = DateTime.fromFormat(period, 'yyyy-MM', { zone: DateTimeUtil.TIMEZONE }).startOf('month');
  return { start: start.toJSDate(), end: start.endOf('month').toJSDate() };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Evalúa el avance de una meta a la fecha `now`:
 * - Mes en curso: proyecta el cierre con el ritmo diario. ACHIEVED si ya llegó; ON_TRACK si la proyección
 *   alcanza la meta; AT_RISK si llega al menos al 80%; BEHIND si no.
 * - Mes cerrado: ACHIEVED o MISSED. Mes futuro: NOT_STARTED.
 */
export function evaluateGoal(
  input: { actual: number; target: number; period: string },
  now: DateTime = DateTimeUtil.now(),
): GoalEvaluation {
  const { actual, target, period } = input;
  const monthStart = DateTime.fromFormat(period, 'yyyy-MM', { zone: DateTimeUtil.TIMEZONE }).startOf('month');
  const daysInMonth = monthStart.daysInMonth ?? 30;
  const percent = target > 0 ? round1((actual / target) * 100) : 0;

  if (now < monthStart) {
    return { actual, target, percent, projected: actual, projectedPercent: percent, daysElapsed: 0, daysInMonth, status: 'NOT_STARTED' };
  }
  if (now > monthStart.endOf('month')) {
    return {
      actual, target, percent, projected: actual, projectedPercent: percent, daysElapsed: daysInMonth, daysInMonth,
      status: actual >= target ? 'ACHIEVED' : 'MISSED',
    };
  }

  const daysElapsed = Math.max(1, now.day);
  const projected = Math.round((actual / daysElapsed) * daysInMonth);
  const projectedPercent = target > 0 ? round1((projected / target) * 100) : 0;
  const status: GoalStatus =
    actual >= target ? 'ACHIEVED' : projectedPercent >= 100 ? 'ON_TRACK' : projectedPercent >= 80 ? 'AT_RISK' : 'BEHIND';
  return { actual, target, percent, projected, projectedPercent, daysElapsed, daysInMonth, status };
}

/** Mayor hito alcanzado por un avance en % (0 si no llegó al primero). */
export function reachedMilestone(percent: number): number {
  return [...GOAL_MILESTONES].reverse().find((m) => percent >= m) ?? 0;
}

/** Valor real de una meta a partir de la comisión del período y los clientes nuevos. */
export function actualFor(metric: GoalMetric, commission: CommissionResult | undefined, newCustomers: number): number {
  if (metric === GoalMetric.NEW_CUSTOMERS) return newCustomers;
  if (!commission) return 0;
  return metric === GoalMetric.SALES ? commission.netSales - commission.creditNotesNet : commission.netCollected;
}

/**
 * GoalProgressService
 *
 * Avance real de las metas. Las ventas y cobros salen de CommissionCalculatorService, así que una meta
 * de ventas o cobranza usa exactamente los mismos netos que la comisión.
 */
@Injectable()
export class GoalProgressService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly commissions: CommissionCalculatorService,
  ) {}

  /** Avance de las metas dadas (todas del mismo período, o de varios: se agrupan por período). */
  async progressFor(goals: SellerGoal[], now: DateTime = DateTimeUtil.now()): Promise<GoalProgress[]> {
    if (goals.length === 0) return [];
    const sellers = await this.dataSource.getRepository(Seller).find({
      where: { id: In([...new Set(goals.map((g) => g.sellerId))]) },
      relations: ['user'],
    });
    const userOfSeller = new Map(sellers.map((s) => [s.id, s.user.id]));

    const out = new Map<string, GoalProgress>();
    for (const period of [...new Set(goals.map((g) => g.period))]) {
      const ofPeriod = goals.filter((g) => g.period === period);
      const range = periodRange(period);
      const userIds = [...new Set(ofPeriod.map((g) => userOfSeller.get(g.sellerId)).filter((u): u is string => !!u))];
      const needsCustomers = ofPeriod.some((g) => g.metric === GoalMetric.NEW_CUSTOMERS);
      const [commissionByUser, newCustomersBySeller] = await Promise.all([
        this.commissions.calculate(range, userIds),
        needsCustomers ? this.newCustomersBySeller(range, [...new Set(ofPeriod.map((g) => g.sellerId))]) : new Map<string, number>(),
      ]);

      for (const goal of ofPeriod) {
        const userId = userOfSeller.get(goal.sellerId);
        const actual = actualFor(
          goal.metric,
          userId ? commissionByUser.get(userId) : undefined,
          newCustomersBySeller.get(goal.sellerId) ?? 0,
        );
        out.set(goal.id, {
          id: goal.id,
          sellerId: goal.sellerId,
          period: goal.period,
          metric: goal.metric,
          ...evaluateGoal({ actual, target: goal.targetAmount, period }, now),
        });
      }
    }
    return goals.map((g) => out.get(g.id)!);
  }

  private async newCustomersBySeller(range: CommissionPeriod, sellerIds: string[]): Promise<Map<string, number>> {
    const rows = await this.dataSource
      .getRepository(Customer)
      .createQueryBuilder('c')
      .select('c.assignedSellerId', 'sellerId')
      .addSelect('COUNT(*)', 'total')
      .where('c.assignedSellerId IN (:...sellerIds)', { sellerIds })
      .andWhere('c.createdAt BETWEEN :start AND :end', { start: range.start, end: range.end })
      .groupBy('c.assignedSellerId')
      .getRawMany<{ sellerId: string; total: string }>();
    return new Map(rows.map((r) => [r.sellerId, Number(r.total)]));
  }
}
