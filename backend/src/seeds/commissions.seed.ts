import { DataSource } from 'typeorm';
import { DateTime } from 'luxon';
import { Seller } from '../modules/seller/domain/seller.entity';
import { CommissionPlan, CommissionTier } from '../modules/seller/domain/commission-plan.entity';
import { GoalMetric, SellerGoal } from '../modules/seller/domain/seller-goal.entity';

/** Tablas de comisiones, de los hijos a los padres, para limpiarlas antes de sembrar. */
export const COMMISSION_TABLES = [
  'commission_statement_lines',
  'commission_statements',
  'commission_changes',
  'seller_goals',
  'commission_tiers',
  'commission_plans',
];

/**
 * Datos de ejemplo del módulo de comisiones: un plan escalonado asignado a los tres primeros vendedores y metas
 * del mes en curso para todos (ventas netas y, a los tres primeros, también cobranza).
 * Las liquidaciones no se siembran: solo se generan para meses cerrados y a partir de ventas reales.
 */
export async function seedCommissionData(dataSource: DataSource, sellers: Seller[]): Promise<{ plans: number; goals: number }> {
  const planRepo = dataSource.getRepository(CommissionPlan);
  const plan = await planRepo.save(
    planRepo.create({
      name: 'Escalonado estándar',
      description: '1% hasta el 80% de la meta, 2% hasta el 100% y 3% sobre la meta',
      bonusAmount: 0,
      tiers: [
        Object.assign(new CommissionTier(), { fromPercent: 0, percentage: 1 }),
        Object.assign(new CommissionTier(), { fromPercent: 80, percentage: 2 }),
        Object.assign(new CommissionTier(), { fromPercent: 100, percentage: 3 }),
      ],
    }),
  );

  const period = DateTime.now().setZone('America/Santiago').toFormat('yyyy-MM');
  const goalRepo = dataSource.getRepository(SellerGoal);
  const goals: SellerGoal[] = [];
  sellers.forEach((seller, index) => {
    goals.push(goalRepo.create({ sellerId: seller.id, period, metric: GoalMetric.SALES, targetAmount: 15_000 + index * 2_500 }));
    if (index < 3) {
      goals.push(goalRepo.create({ sellerId: seller.id, period, metric: GoalMetric.COLLECTION, targetAmount: 10_000 }));
    }
  });
  await goalRepo.save(goals);

  await dataSource.getRepository(Seller).update(
    sellers.slice(0, 3).map((s) => s.id),
    { commissionPlanId: plan.id },
  );

  return { plans: 1, goals: goals.length };
}
