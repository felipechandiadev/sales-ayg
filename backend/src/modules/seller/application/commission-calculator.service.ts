import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Seller, CommissionType } from '../domain/seller.entity';
import { CommissionChange } from '../domain/commission-change.entity';
import { CommissionPlan } from '../domain/commission-plan.entity';
import { SellerGoal, GoalMetric } from '../domain/seller-goal.entity';
import { computeTiered } from './commission-plan';
import { Transaction } from '../../transaction/domain/transaction.entity';
import { TransactionType } from '@shared/enums/transaction.enums';
import { VAT_RATE } from '@shared/constants/account-codes';
import { DateTimeUtil } from '@shared/utils/date-time.util';
import { DateTime } from 'luxon';

export interface CommissionPeriod {
  start: Date;
  end: Date;
}

export interface CommissionResult {
  /** Tipo y porcentaje vigentes hoy. La comisión usa los que regían en la fecha de cada documento. */
  type: CommissionType;
  percentage: number;
  /** Ventas confirmadas del período, con IVA (lo que ve el vendedor como "ventas del mes"). */
  grossSales: number;
  salesCount: number;
  /** Cobros del período, con IVA, de cualquier medio de pago. */
  grossCollected: number;
  netSales: number;
  /** Notas de crédito emitidas en el período sobre ventas del vendedor, sin IVA. */
  creditNotesNet: number;
  netCollected: number;
  /** Monto neto sobre el que se aplicó comisión (puede ser negativo si hay más notas de crédito que ventas). */
  base: number;
  /** Comisión en pesos enteros; nunca negativa. */
  amount: number;
  /** Plan escalonado asignado al vendedor, si tiene. */
  plan: { id: string; name: string } | null;
  /**
   * true si al menos un mes del período se calculó con el plan. Un plan solo se aplica a meses completos que
   * tengan meta definida; el resto del período usa el porcentaje plano.
   */
  planApplied: boolean;
}

export interface MonthSlice {
  /** YYYY-MM */
  key: string;
  start: Date;
  end: Date;
  /** El período cubre el mes completo. */
  whole: boolean;
}

/** Meses calendario (hora de Santiago) que toca un período, marcando los que cubre por completo. */
export function splitMonths(period: CommissionPeriod): MonthSlice[] {
  const zone = DateTimeUtil.TIMEZONE;
  const from = DateTime.fromJSDate(period.start, { zone });
  const to = DateTime.fromJSDate(period.end, { zone });
  const months: MonthSlice[] = [];
  let cursor = from.startOf('month');
  while (cursor <= to && months.length < 60) {
    const start = cursor.startOf('month');
    const end = cursor.endOf('month');
    months.push({ key: cursor.toFormat('yyyy-MM'), start: start.toJSDate(), end: end.toJSDate(), whole: from <= start && to >= end });
    cursor = cursor.plus({ months: 1 });
  }
  return months;
}

/** Regla de comisión vigente desde `from` (null = desde siempre). */
export interface CommissionRule {
  from: Date | null;
  type: CommissionType;
  percentage: number;
}

export interface CommissionChangeLike {
  oldType: CommissionType;
  newType: CommissionType;
  oldPercentage: number;
  newPercentage: number;
  changedAt: Date | string;
}

export interface CommissionDoc {
  kind: 'SALE' | 'PAYMENT' | 'CREDIT_NOTE';
  /** Monto sin IVA. */
  net: number;
  at: Date;
  /** Documento de origen (para el detalle de una liquidación). */
  transactionId?: string;
  documentNumber?: string;
}

/** Plan tal como se usó para un mes: lo que una liquidación congela para poder recalcularlo después. */
export interface PlanSnapshot {
  id: string;
  name: string;
  bonusAmount: number;
  tiers: Array<{ fromPercent: number; percentage: number }>;
  /** Meta del mes contra la que se midió el cumplimiento. */
  goalTarget: number;
  metric: GoalMetric;
}

/** Resultado de un vendedor con el detalle que usa una liquidación. */
export interface CommissionDetail {
  result: CommissionResult;
  docs: CommissionDoc[];
  rules: CommissionRule[];
  /** Plan usado (solo si el período es un mes completo con meta); null si rigió el porcentaje plano. */
  planSnapshot: PlanSnapshot | null;
}

/** Opciones para recalcular un mes con parámetros congelados (ajustes de liquidaciones ya aprobadas). */
export interface CommissionOptions {
  /** Por id de vendedor: plan congelado a usar, o null para forzar el porcentaje plano. Sin entrada, rige lo vigente. */
  frozenPlans?: Map<string, PlanSnapshot | null>;
  /**
   * Por id de vendedor: ajustes hipotéticos de comisión ("¿qué pasaría si...?"). Rigen sobre todo el período,
   * sin la línea de tiempo de cambios. En `commissionPlanId`, undefined deja el plan actual y null lo quita.
   */
  simulate?: Map<string, { type?: CommissionType; percentage?: number; commissionPlanId?: string | null }>;
}

/** Monto sin IVA de un documento: el neto declarado en metadata o, si no hay, el bruto dividido por 1 + IVA. */
export function netOf(amount: number, metadata?: { netAmount?: number } | null): number {
  const declared = metadata?.netAmount;
  if (typeof declared === 'number' && Number.isFinite(declared)) return declared;
  return Math.round(Number(amount) / (1 + VAT_RATE));
}

/**
 * Línea de tiempo de reglas de un vendedor a partir de sus cambios. Antes del primer cambio rige lo que ese
 * cambio dejó como "anterior"; sin cambios, rige la comisión actual desde siempre.
 */
export function buildRules(
  current: { type: CommissionType; percentage: number },
  changes: CommissionChangeLike[],
): CommissionRule[] {
  if (changes.length === 0) return [{ from: null, ...current }];
  const sorted = [...changes].sort((a, b) => new Date(a.changedAt).getTime() - new Date(b.changedAt).getTime());
  const rules: CommissionRule[] = [
    { from: null, type: sorted[0].oldType, percentage: Number(sorted[0].oldPercentage) },
  ];
  for (const change of sorted) {
    rules.push({ from: new Date(change.changedAt), type: change.newType, percentage: Number(change.newPercentage) });
  }
  return rules;
}

/** Regla que regía en `at`: la última cuyo inicio no sea posterior. */
export function ruleAt(rules: CommissionRule[], at: Date): CommissionRule {
  let active = rules[0];
  for (const rule of rules) {
    if (rule.from === null || rule.from.getTime() <= at.getTime()) active = rule;
  }
  return active;
}

/**
 * Regla de comisión (única para todo el sistema), aplicada documento por documento con la regla vigente
 * en su fecha:
 * - Regla SALES: suman las ventas y restan las notas de crédito (netos).
 * - Regla COLLECTION: suman los cobros (netos).
 * La comisión nunca es negativa; si el período cierra con más notas de crédito que ventas, la base queda
 * negativa a la vista y la comisión en 0.
 */
export function computeCommission(docs: CommissionDoc[], rules: CommissionRule[]): { base: number; amount: number } {
  let base = 0;
  let raw = 0;
  for (const doc of docs) {
    const rule = ruleAt(rules, doc.at);
    let signed = 0;
    if (rule.type === CommissionType.COLLECTION) {
      if (doc.kind === 'PAYMENT') signed = doc.net;
    } else if (doc.kind === 'SALE') {
      signed = doc.net;
    } else if (doc.kind === 'CREDIT_NOTE') {
      signed = -doc.net;
    }
    base += signed;
    raw += (signed * rule.percentage) / 100;
  }
  return { base, amount: Math.max(0, Math.round(raw)) };
}

/** ¿Ya hubo un cambio de tipo de comisión en el mismo mes calendario (hora de Santiago) que `now`? */
export function hasTypeChangeInMonth(
  changes: Array<Pick<CommissionChangeLike, 'oldType' | 'newType' | 'changedAt'>>,
  now: DateTime = DateTimeUtil.now(),
): boolean {
  return changes.some((change) => {
    if (change.oldType === change.newType) return false;
    const at = DateTime.fromJSDate(new Date(change.changedAt), { zone: DateTimeUtil.TIMEZONE });
    return at.isValid && at.year === now.year && at.month === now.month;
  });
}

/** Mes calendario de Santiago que contiene a `reference`. */
export function monthPeriod(reference: DateTime = DateTimeUtil.now()): CommissionPeriod {
  return {
    start: reference.startOf('month').toJSDate(),
    end: reference.endOf('month').toJSDate(),
  };
}

/**
 * CommissionCalculatorService
 *
 * Único lugar donde se calcula la comisión de un vendedor. Lo usan la lista y el detalle de vendedores,
 * la app del vendedor (GET /sellers/me), el reporte de analítica y las liquidaciones, para que todos
 * muestren la misma cifra.
 *
 * Cada documento se comisiona con el tipo y porcentaje que regían en su fecha (tabla commission_changes),
 * así que cambiar la comisión a mitad de mes no reescribe lo ya vendido. Una nota de crédito se
 * comisiona con la regla vigente en la fecha en que se emite.
 */
@Injectable()
export class CommissionCalculatorService {
  constructor(private readonly dataSource: DataSource) {}

  /** Comisión de cada vendedor (por id de usuario) en el período. Sin `userIds`, todos los vendedores. */
  async calculate(period: CommissionPeriod, userIds?: string[]): Promise<Map<string, CommissionResult>> {
    const details = await this.compute(period, userIds);
    return new Map([...details].map(([userId, detail]) => [userId, detail.result]));
  }

  async calculateForUser(userId: string, period: CommissionPeriod = monthPeriod()): Promise<CommissionResult | undefined> {
    return (await this.calculate(period, [userId])).get(userId);
  }

  /** Comisión de cada vendedor como quedaría con ajustes hipotéticos. No guarda nada. */
  async simulate(
    period: CommissionPeriod,
    simulate: NonNullable<CommissionOptions['simulate']>,
  ): Promise<Map<string, CommissionResult>> {
    const details = await this.compute(period, undefined, { simulate });
    return new Map([...details].map(([userId, detail]) => [userId, detail.result]));
  }

  /** Igual que `calculate`, pero con los documentos, las reglas y el plan usados (base de una liquidación). */
  async detail(
    period: CommissionPeriod,
    userId: string,
    options: CommissionOptions = {},
  ): Promise<CommissionDetail | undefined> {
    return (await this.compute(period, [userId], options)).get(userId);
  }

  private async compute(
    period: CommissionPeriod,
    userIds?: string[],
    options: CommissionOptions = {},
  ): Promise<Map<string, CommissionDetail>> {
    const sellersQb = this.dataSource
      .getRepository(Seller)
      .createQueryBuilder('seller')
      .leftJoinAndSelect('seller.user', 'user');
    if (userIds) {
      if (userIds.length === 0) return new Map();
      sellersQb.where('user.id IN (:...userIds)', { userIds });
    }
    const sellers = await sellersQb.getMany();
    if (sellers.length === 0) return new Map();

    const changes = await this.dataSource
      .getRepository(CommissionChange)
      .createQueryBuilder('c')
      .where('c.sellerId IN (:...sellerIds)', { sellerIds: sellers.map((s) => s.id) })
      .orderBy('c.changedAt', 'ASC')
      .getMany();
    const changesBySeller = new Map<string, CommissionChange[]>();
    for (const change of changes) {
      const list = changesBySeller.get(change.sellerId) ?? [];
      list.push(change);
      changesBySeller.set(change.sellerId, list);
    }

    // Plan efectivo por vendedor: el congelado si se pidió, o el vigente (o el simulado) con sus tramos.
    const frozen = options.frozenPlans;
    const simulate = options.simulate;
    const effectivePlanId = (s: Seller): string | null =>
      simulate?.get(s.id) && simulate.get(s.id)!.commissionPlanId !== undefined ? simulate.get(s.id)!.commissionPlanId ?? null : s.commissionPlanId ?? null;
    const livePlanIds = [
      ...new Set(
        sellers
          .filter((s) => !frozen?.has(s.id))
          .map((s) => effectivePlanId(s))
          .filter((id): id is string => !!id),
      ),
    ];
    const livePlans = livePlanIds.length
      ? await this.dataSource.getRepository(CommissionPlan).find({ where: { id: In(livePlanIds) }, relations: ['tiers'] })
      : [];
    const livePlanById = new Map(livePlans.map((p) => [p.id, p]));

    const months = splitMonths(period);
    const wholeKeys = months.filter((m) => m.whole).map((m) => m.key);
    const liveSellerIds = sellers
      .filter((s) => {
        const planId = effectivePlanId(s);
        return !frozen?.has(s.id) && !!planId && livePlanById.has(planId);
      })
      .map((s) => s.id);
    const goals =
      liveSellerIds.length && wholeKeys.length
        ? await this.dataSource.getRepository(SellerGoal).find({
            where: {
              sellerId: In(liveSellerIds),
              period: In(wholeKeys),
              metric: In([GoalMetric.SALES, GoalMetric.COLLECTION]),
            },
          })
        : [];

    const acc = new Map<string, { sales: number; count: number; collected: number; netSales: number; credit: number; netCollected: number; docs: CommissionDoc[] }>();
    for (const seller of sellers) {
      acc.set(seller.user.id, { sales: 0, count: 0, collected: 0, netSales: 0, credit: 0, netCollected: 0, docs: [] });
    }

    const rows = await this.dataSource
      .getRepository(Transaction)
      .createQueryBuilder('t')
      .leftJoin('t.relatedTransaction', 'rel')
      .select('t.id', 'id')
      .addSelect('t.documentNumber', 'documentNumber')
      .addSelect('t.userId', 'userId')
      .addSelect('t.type', 'type')
      .addSelect('t.amount', 'amount')
      .addSelect('t.metadata', 'metadata')
      .addSelect('t.createdAt', 'createdAt')
      .where('t.userId IN (:...ids)', { ids: [...acc.keys()] })
      .andWhere('t.isVoided = false')
      .andWhere('t.type IN (:...types)', {
        types: [TransactionType.SALE, TransactionType.CUSTOMER_PAYMENT, TransactionType.CREDIT_NOTE],
      })
      .andWhere('t.createdAt BETWEEN :start AND :end', { start: period.start, end: period.end })
      // Una nota de crédito sobre una venta anulada no cuenta: la venta tampoco entró.
      .andWhere('(t.type <> :creditNote OR rel.isVoided = false)', { creditNote: TransactionType.CREDIT_NOTE })
      .orderBy('t.createdAt', 'ASC')
      .getRawMany<{
        id: string;
        documentNumber: string;
        userId: string;
        type: TransactionType;
        amount: number | string;
        metadata: { netAmount?: number } | null;
        createdAt: Date;
      }>();

    for (const row of rows) {
      const a = acc.get(row.userId);
      if (!a) continue;
      const amount = Number(row.amount) || 0;
      const net = netOf(amount, row.metadata);
      const at = new Date(row.createdAt);
      const origin = { transactionId: row.id, documentNumber: row.documentNumber };
      if (row.type === TransactionType.SALE) {
        a.sales += amount;
        a.netSales += net;
        a.count += 1;
        a.docs.push({ kind: 'SALE', net, at, ...origin });
      } else if (row.type === TransactionType.CUSTOMER_PAYMENT) {
        a.collected += amount;
        a.netCollected += net;
        a.docs.push({ kind: 'PAYMENT', net, at, ...origin });
      } else if (row.type === TransactionType.CREDIT_NOTE) {
        a.credit += net;
        a.docs.push({ kind: 'CREDIT_NOTE', net, at, ...origin });
      }
    }

    const result = new Map<string, CommissionDetail>();
    for (const seller of sellers) {
      const a = acc.get(seller.user.id)!;
      const hypothetical = simulate?.get(seller.id);
      const type = hypothetical?.type ?? seller.commissionType ?? CommissionType.SALES;
      const percentage = hypothetical?.percentage ?? (Number(seller.commissionPercentage) || 0);
      // Una simulación rige sobre todo el período; sin ella, cada documento usa la regla vigente en su fecha.
      const rules = hypothetical ? buildRules({ type, percentage }, []) : buildRules({ type, percentage }, changesBySeller.get(seller.id) ?? []);
      const goalMetric = type === CommissionType.COLLECTION ? GoalMetric.COLLECTION : GoalMetric.SALES;

      let planRef: { id: string; name: string } | null = null;
      let snapshotFor = (monthKey: string): PlanSnapshot | null => null;
      if (frozen?.has(seller.id)) {
        const f = frozen.get(seller.id) ?? null;
        planRef = f ? { id: f.id, name: f.name } : null;
        snapshotFor = () => f;
      } else {
        const planId = effectivePlanId(seller);
        const plan = planId ? livePlanById.get(planId) : undefined;
        planRef = plan ? { id: plan.id, name: plan.name } : null;
        snapshotFor = (monthKey) => {
          const goal = goals.find((g) => g.sellerId === seller.id && g.period === monthKey && g.metric === goalMetric);
          if (!plan || !goal) return null;
          return {
            id: plan.id,
            name: plan.name,
            bonusAmount: plan.bonusAmount,
            tiers: plan.tiers.map((t) => ({ fromPercent: Number(t.fromPercent), percentage: Number(t.percentage) })),
            goalTarget: goal.targetAmount,
            metric: goalMetric,
          };
        };
      }

      let base = 0;
      let amount = 0;
      let planSnapshot: PlanSnapshot | null = null;
      for (const month of months) {
        const monthDocs = a.docs.filter((d) => d.at >= month.start && d.at <= month.end);
        const snapshot = month.whole ? snapshotFor(month.key) : null;
        if (snapshot) {
          // Con plan, el mes completo se comisiona por tramos sobre el tipo del plan; no por la línea de tiempo.
          const monthBase =
            snapshot.metric === GoalMetric.COLLECTION
              ? monthDocs.filter((d) => d.kind === 'PAYMENT').reduce((sum, d) => sum + d.net, 0)
              : monthDocs.reduce((sum, d) => sum + (d.kind === 'SALE' ? d.net : d.kind === 'CREDIT_NOTE' ? -d.net : 0), 0);
          const tiered = computeTiered({ base: monthBase, target: snapshot.goalTarget, tiers: snapshot.tiers, bonusAmount: snapshot.bonusAmount });
          base += monthBase;
          amount += tiered.amount;
          planSnapshot = snapshot;
        } else {
          const flat = computeCommission(monthDocs, rules);
          base += flat.base;
          amount += flat.amount;
        }
      }

      result.set(seller.user.id, {
        result: {
          type,
          percentage,
          grossSales: a.sales,
          salesCount: a.count,
          grossCollected: a.collected,
          netSales: a.netSales,
          creditNotesNet: a.credit,
          netCollected: a.netCollected,
          base,
          amount: Math.max(0, amount),
          plan: planRef,
          planApplied: planSnapshot !== null,
        },
        docs: a.docs,
        rules,
        planSnapshot,
      });
    }
    return result;
  }
}
