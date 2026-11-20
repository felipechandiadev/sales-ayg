import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DateTime } from 'luxon';
import { Seller, CommissionType } from '../domain/seller.entity';
import { CommissionPlan } from '../domain/commission-plan.entity';
import { DateTimeUtil } from '@shared/utils/date-time.util';
import { CommissionCalculatorService, CommissionResult } from './commission-calculator.service';
import { GoalProgress, assertPeriod, currentPeriod, periodRange } from './goal-progress.service';
import { SellerGoalService, sellerDisplayName } from './seller-goal.service';
import { SellerHealth, commissionRate, growthPercent, isMidMonthAlert, worstHealth } from './commission-dashboard';
import { SimulateCommissionDto } from './dto/commission-dashboard.dto';

export interface DashboardSeller {
  sellerId: string;
  sellerName: string;
  /** Posición por ventas netas del mes (1 = la mayor). */
  ranking: number;
  netSales: number;
  previousNetSales: number;
  /** Variación de ventas netas contra el mes anterior; null si el anterior no tuvo ventas. */
  salesGrowthPercent: number | null;
  commission: {
    type: CommissionType;
    percentage: number;
    planName: string | null;
    planApplied: boolean;
    amount: number;
    previousAmount: number;
  };
  goals: GoalProgress[];
  health: SellerHealth;
  /** Metas con avance bajo la mitad pasada la mitad del mes. */
  alerts: Array<{ goalId: string; metric: string; percent: number }>;
}

export interface CommissionDashboard {
  period: string;
  previousPeriod: string;
  summary: {
    netSales: number;
    previousNetSales: number;
    salesGrowthPercent: number | null;
    commission: number;
    previousCommission: number;
    /** Comisiones como % de las ventas netas del mes. */
    commissionRatePercent: number | null;
    goalsTotal: number;
    goalsAchieved: number;
    goalsAtRisk: number;
    goalsBehind: number;
    alertsCount: number;
  };
  sellers: DashboardSeller[];
}

export interface SimulationResult {
  sellerId: string;
  sellerName: string;
  period: string;
  /** Comisión del vendedor este mes con lo vigente y con lo simulado. */
  current: { amount: number; type: CommissionType; percentage: number; planName: string | null };
  simulated: { amount: number; type: CommissionType; percentage: number; planName: string | null; planApplied: boolean };
  delta: number;
  /** Variación respecto de la comisión actual; null si la actual es 0. */
  deltaPercent: number | null;
  /** Comisión total de todos los vendedores en el mes, antes y después. */
  totalCommission: { current: number; simulated: number };
}

const net = (r: CommissionResult | undefined) => (r ? r.netSales - r.creditNotesNet : 0);

function previousMonth(period: string): string {
  const [year, month] = period.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * CommissionDashboardService
 *
 * Tablero de evaluación para el administrador: avance de cada vendedor contra sus metas, proyección al cierre,
 * ranking, variación contra el mes anterior, costo de las comisiones y alertas. Más un simulador de cambios
 * de comisión que usa el mismo motor que los cálculos reales, así que la cifra simulada es la que se pagaría.
 */
@Injectable()
export class CommissionDashboardService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly calculator: CommissionCalculatorService,
    private readonly goals: SellerGoalService,
  ) {}

  async overview(periodInput: unknown = currentPeriod(), now: DateTime = DateTimeUtil.now()): Promise<CommissionDashboard> {
    const period = assertPeriod(periodInput);
    const previousPeriod = previousMonth(period);

    const [sellers, goalsView] = await Promise.all([
      this.dataSource.getRepository(Seller).find({ relations: ['user', 'user.person', 'commissionPlan'] }),
      this.goals.listForPeriod(period),
    ]);
    const [current, previous] = await Promise.all([
      this.calculator.calculate(periodRange(period)),
      this.calculator.calculate(periodRange(previousPeriod)),
    ]);
    const goalsBySeller = new Map(goalsView.sellers.map((s) => [s.sellerId, s.goals]));

    const rows: DashboardSeller[] = sellers.map((seller) => {
      const cur = current.get(seller.user.id);
      const prev = previous.get(seller.user.id);
      const goals = goalsBySeller.get(seller.id) ?? [];
      const netSales = net(cur);
      const previousNetSales = net(prev);
      return {
        sellerId: seller.id,
        sellerName: sellerDisplayName(seller),
        ranking: 0,
        netSales,
        previousNetSales,
        salesGrowthPercent: growthPercent(netSales, previousNetSales),
        commission: {
          type: cur?.type ?? seller.commissionType,
          percentage: cur?.percentage ?? (Number(seller.commissionPercentage) || 0),
          planName: seller.commissionPlan?.name ?? null,
          planApplied: cur?.planApplied ?? false,
          amount: cur?.amount ?? 0,
          previousAmount: prev?.amount ?? 0,
        },
        goals,
        health: worstHealth(goals),
        alerts: goals.filter((g) => isMidMonthAlert(g)).map((g) => ({ goalId: g.id, metric: g.metric, percent: g.percent })),
      };
    });

    rows.sort((a, b) => b.netSales - a.netSales || a.sellerName.localeCompare(b.sellerName, 'es'));
    rows.forEach((row, index) => (row.ranking = index + 1));

    const allGoals = rows.flatMap((r) => r.goals);
    const netSales = rows.reduce((sum, r) => sum + r.netSales, 0);
    const previousNetSales = rows.reduce((sum, r) => sum + r.previousNetSales, 0);
    const commission = rows.reduce((sum, r) => sum + r.commission.amount, 0);

    return {
      period,
      previousPeriod,
      summary: {
        netSales,
        previousNetSales,
        salesGrowthPercent: growthPercent(netSales, previousNetSales),
        commission,
        previousCommission: rows.reduce((sum, r) => sum + r.commission.previousAmount, 0),
        commissionRatePercent: commissionRate(commission, netSales),
        goalsTotal: allGoals.length,
        goalsAchieved: allGoals.filter((g) => g.status === 'ACHIEVED').length,
        goalsAtRisk: allGoals.filter((g) => g.status === 'AT_RISK').length,
        goalsBehind: allGoals.filter((g) => g.status === 'BEHIND' || g.status === 'MISSED').length,
        alertsCount: rows.reduce((sum, r) => sum + r.alerts.length, 0),
      },
      sellers: rows,
    };
  }

  /** ¿Qué pasaría este mes si a este vendedor le cambio el tipo, el porcentaje o el plan? No guarda nada. */
  async simulate(dto: SimulateCommissionDto): Promise<SimulationResult> {
    if (dto.commissionType === undefined && dto.commissionPercentage === undefined && dto.commissionPlanId === undefined) {
      throw new BadRequestException('Indica qué cambiar: tipo, porcentaje o plan');
    }
    const period = assertPeriod(dto.period ?? currentPeriod());
    const range = periodRange(period);

    const seller = await this.dataSource.getRepository(Seller).findOne({ where: { id: dto.sellerId }, relations: ['user', 'user.person', 'commissionPlan'] });
    if (!seller) throw new NotFoundException('Vendedor no encontrado');

    let simulatedPlanName: string | null = seller.commissionPlan?.name ?? null;
    if (dto.commissionPlanId !== undefined) {
      if (dto.commissionPlanId === null) simulatedPlanName = null;
      else {
        const plan = await this.dataSource.getRepository(CommissionPlan).findOne({ where: { id: dto.commissionPlanId } });
        if (!plan) throw new NotFoundException('El plan de comisión no existe');
        simulatedPlanName = plan.name;
      }
    }

    const [actual, hypothetical] = await Promise.all([
      this.calculator.calculate(range),
      this.calculator.simulate(range, new Map([[seller.id, { type: dto.commissionType, percentage: dto.commissionPercentage, commissionPlanId: dto.commissionPlanId }]])),
    ]);
    const before = actual.get(seller.user.id);
    const after = hypothetical.get(seller.user.id);
    if (!before || !after) throw new NotFoundException('Vendedor no encontrado');

    const total = (m: Map<string, CommissionResult>) => [...m.values()].reduce((sum, r) => sum + r.amount, 0);
    const delta = after.amount - before.amount;
    return {
      sellerId: seller.id,
      sellerName: sellerDisplayName(seller),
      period,
      current: { amount: before.amount, type: before.type, percentage: before.percentage, planName: seller.commissionPlan?.name ?? null },
      simulated: { amount: after.amount, type: after.type, percentage: after.percentage, planName: simulatedPlanName, planApplied: after.planApplied },
      delta,
      deltaPercent: before.amount > 0 ? Math.round((delta / before.amount) * 1000) / 10 : null,
      totalCommission: { current: total(actual), simulated: total(hypothetical) },
    };
  }
}
