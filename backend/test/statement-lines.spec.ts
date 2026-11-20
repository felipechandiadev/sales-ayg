import { describe, it, expect } from '@jest/globals';
import { buildDocLines, applyAdjustments } from '../src/modules/commission-statement/application/statement-lines';
import { buildRules, CommissionDoc, PlanSnapshot } from '../src/modules/seller/application/commission-calculator.service';
import { CommissionType } from '../src/modules/seller/domain/seller.entity';
import { GoalMetric } from '../src/modules/seller/domain/seller-goal.entity';
import { StatementLineKind } from '../src/modules/commission-statement/domain/commission-statement.entity';

const day = (iso: string) => new Date(`${iso}T12:00:00-03:00`);

const docs: CommissionDoc[] = [
  { kind: 'SALE', net: 1_000, at: day('2026-10-05'), transactionId: 't1', documentNumber: 'VTA-000001' },
  { kind: 'PAYMENT', net: 400, at: day('2026-10-06'), transactionId: 't2', documentNumber: 'PAG-000001' },
  { kind: 'CREDIT_NOTE', net: 100, at: day('2026-10-07'), transactionId: 't3', documentNumber: 'NC-000001' },
];

describe('buildDocLines', () => {
  it('SALES rule: sales add, credit notes subtract, payments are left out', () => {
    const lines = buildDocLines(docs, buildRules({ type: CommissionType.SALES, percentage: 2 }, []), null);
    expect(lines.map((l) => [l.kind, l.net, l.commissionAmount])).toEqual([
      [StatementLineKind.SALE, 1_000, 20],
      [StatementLineKind.CREDIT_NOTE, -100, -2],
    ]);
  });

  it('COLLECTION rule: only payments count', () => {
    const lines = buildDocLines(docs, buildRules({ type: CommissionType.COLLECTION, percentage: 1 }, []), null);
    expect(lines.map((l) => [l.kind, l.net, l.commissionAmount])).toEqual([[StatementLineKind.PAYMENT, 400, 4]]);
  });

  it('uses the percentage in force on each document date', () => {
    const rules = buildRules({ type: CommissionType.SALES, percentage: 4 }, [
      { oldType: CommissionType.SALES, newType: CommissionType.SALES, oldPercentage: 2, newPercentage: 4, changedAt: day('2026-10-06') },
    ]);
    const lines = buildDocLines(docs, rules, null);
    expect(lines.find((l) => l.kind === StatementLineKind.SALE)?.commissionAmount).toBe(20); // 2%
    expect(lines.find((l) => l.kind === StatementLineKind.CREDIT_NOTE)?.commissionAmount).toBe(-4); // 4%
  });

  it('with a plan the lines carry no commission of their own', () => {
    const snapshot: PlanSnapshot = {
      id: 'p',
      name: 'Plan',
      bonusAmount: 0,
      tiers: [{ fromPercent: 0, percentage: 1 }],
      goalTarget: 5_000,
      metric: GoalMetric.SALES,
    };
    const lines = buildDocLines(docs, buildRules({ type: CommissionType.SALES, percentage: 2 }, []), snapshot);
    expect(lines.map((l) => [l.kind, l.net, l.commissionAmount])).toEqual([
      [StatementLineKind.SALE, 1_000, null],
      [StatementLineKind.CREDIT_NOTE, -100, null],
    ]);
  });
});

describe('applyAdjustments', () => {
  const candidate = (period: string, delta: number) => ({
    sourceStatementId: `s-${period}`,
    sourceDocumentNumber: `COM-${period}`,
    sourcePeriod: period,
    delta,
  });

  it('applies positive and negative differences', () => {
    const { applied, total } = applyAdjustments(1_000, [candidate('2026-09', -300), candidate('2026-08', 50)]);
    expect(applied.map((a) => [a.sourcePeriod, a.amount])).toEqual([['2026-08', 50], ['2026-09', -300]]);
    expect(total).toBe(-250);
  });

  it('never takes the total below zero', () => {
    const { applied, total } = applyAdjustments(200, [candidate('2026-09', -500)]);
    expect(applied[0].amount).toBe(-200);
    expect(200 + total).toBe(0);
  });

  it('skips zero differences and applies nothing when there is nothing left to take from', () => {
    expect(applyAdjustments(0, [candidate('2026-09', -500), candidate('2026-08', 0)]).applied).toEqual([]);
  });

  it('leaves the unapplied part out so it carries to the next statement', () => {
    // delta -500 con 200 disponibles: se aplican -200; el resto sigue pendiente porque la próxima vez
    // el delta se calcula contra lo ya ajustado (-300 pendientes).
    const first = applyAdjustments(200, [candidate('2026-09', -500)]);
    const pendingNext = -500 - first.applied[0].amount;
    expect(pendingNext).toBe(-300);
  });
});
