import { describe, it, expect } from '@jest/globals';
import { DateTime } from 'luxon';
import {
  netOf,
  buildRules,
  ruleAt,
  computeCommission,
  hasTypeChangeInMonth,
  monthPeriod,
  CommissionDoc,
} from '../src/modules/seller/application/commission-calculator.service';
import { CommissionType } from '../src/modules/seller/domain/seller.entity';

const { SALES, COLLECTION } = CommissionType;
const day = (iso: string) => new Date(`${iso}T12:00:00-03:00`);

describe('netOf', () => {
  it('uses the declared net amount when present', () => {
    expect(netOf(119000, { netAmount: 100000 })).toBe(100000);
  });

  it('derives the net from the gross when no net is declared', () => {
    expect(netOf(119000)).toBe(100000);
    expect(netOf(119000, null)).toBe(100000);
    expect(netOf(1000, {})).toBe(840);
  });
});

describe('buildRules / ruleAt', () => {
  it('without changes the current commission applies since always', () => {
    const rules = buildRules({ type: SALES, percentage: 2 }, []);
    expect(rules).toHaveLength(1);
    expect(ruleAt(rules, day('2020-01-01'))).toMatchObject({ type: SALES, percentage: 2 });
  });

  it('uses the previous values before a change and the new ones after it', () => {
    const rules = buildRules({ type: SALES, percentage: 3 }, [
      { oldType: SALES, newType: SALES, oldPercentage: 2, newPercentage: 3, changedAt: day('2026-11-15') },
    ]);
    expect(ruleAt(rules, day('2026-11-14')).percentage).toBe(2);
    expect(ruleAt(rules, day('2026-11-15')).percentage).toBe(3);
    expect(ruleAt(rules, day('2026-11-20')).percentage).toBe(3);
  });

  it('chains several changes regardless of the order they are given in', () => {
    const rules = buildRules({ type: SALES, percentage: 4 }, [
      { oldType: SALES, newType: SALES, oldPercentage: 3, newPercentage: 4, changedAt: day('2026-11-20') },
      { oldType: SALES, newType: SALES, oldPercentage: 2, newPercentage: 3, changedAt: day('2026-11-10') },
    ]);
    expect(ruleAt(rules, day('2026-11-01')).percentage).toBe(2);
    expect(ruleAt(rules, day('2026-11-12')).percentage).toBe(3);
    expect(ruleAt(rules, day('2026-11-25')).percentage).toBe(4);
  });
});

describe('computeCommission', () => {
  const docs: CommissionDoc[] = [
    { kind: 'SALE', net: 1_000_000, at: day('2026-11-05') },
    { kind: 'CREDIT_NOTE', net: 100_000, at: day('2026-11-06') },
    { kind: 'PAYMENT', net: 400_000, at: day('2026-11-07') },
  ];

  it('SALES rule: percentage of net sales minus net credit notes', () => {
    const rules = buildRules({ type: SALES, percentage: 2 }, []);
    expect(computeCommission(docs, rules)).toEqual({ base: 900_000, amount: 18_000 });
  });

  it('COLLECTION rule: percentage of net collected, ignoring sales and credit notes', () => {
    const rules = buildRules({ type: COLLECTION, percentage: 2 }, []);
    expect(computeCommission(docs, rules)).toEqual({ base: 400_000, amount: 8_000 });
  });

  it('applies the rule in force on each document date when the percentage changed mid-period', () => {
    const rules = buildRules({ type: SALES, percentage: 4 }, [
      { oldType: SALES, newType: SALES, oldPercentage: 2, newPercentage: 4, changedAt: day('2026-11-10') },
    ]);
    const sales: CommissionDoc[] = [
      { kind: 'SALE', net: 1_000_000, at: day('2026-11-05') }, // 2% -> 20.000
      { kind: 'SALE', net: 1_000_000, at: day('2026-11-15') }, // 4% -> 40.000
    ];
    expect(computeCommission(sales, rules)).toEqual({ base: 2_000_000, amount: 60_000 });
  });

  it('applies each rule type when the type changed mid-period', () => {
    const rules = buildRules({ type: COLLECTION, percentage: 1 }, [
      { oldType: SALES, newType: COLLECTION, oldPercentage: 1, newPercentage: 1, changedAt: day('2026-11-10') },
    ]);
    const mixed: CommissionDoc[] = [
      { kind: 'SALE', net: 1_000_000, at: day('2026-11-05') }, // cuenta: regía SALES
      { kind: 'PAYMENT', net: 500_000, at: day('2026-11-06') }, // no cuenta: regía SALES
      { kind: 'SALE', net: 2_000_000, at: day('2026-11-15') }, // no cuenta: rige COLLECTION
      { kind: 'PAYMENT', net: 300_000, at: day('2026-11-16') }, // cuenta
    ];
    expect(computeCommission(mixed, rules)).toEqual({ base: 1_300_000, amount: 13_000 });
  });

  it('never returns a negative commission', () => {
    const rules = buildRules({ type: SALES, percentage: 2 }, []);
    const result = computeCommission(
      [
        { kind: 'SALE', net: 50_000, at: day('2026-11-05') },
        { kind: 'CREDIT_NOTE', net: 100_000, at: day('2026-11-06') },
      ],
      rules,
    );
    expect(result.base).toBe(-50_000);
    expect(result.amount).toBe(0);
  });

  it('rounds to whole pesos and pays nothing at 0%', () => {
    const sale: CommissionDoc[] = [{ kind: 'SALE', net: 333_333, at: day('2026-11-05') }];
    expect(computeCommission(sale, buildRules({ type: SALES, percentage: 1.5 }, [])).amount).toBe(5_000);
    expect(computeCommission(sale, buildRules({ type: SALES, percentage: 0 }, [])).amount).toBe(0);
  });
});

describe('hasTypeChangeInMonth', () => {
  const now = DateTime.fromISO('2026-11-19T12:00:00', { zone: 'America/Santiago' });
  const typeChange = (changedAt: string) => ({ oldType: SALES, newType: COLLECTION, changedAt });

  it('is true when the type changed earlier this month', () => {
    expect(hasTypeChangeInMonth([typeChange('2026-11-02T15:00:00.000Z')], now)).toBe(true);
  });

  it('is false when the type changed in a previous month', () => {
    expect(hasTypeChangeInMonth([typeChange('2026-10-30T15:00:00.000Z')], now)).toBe(false);
  });

  it('ignores percentage-only changes and empty history', () => {
    expect(
      hasTypeChangeInMonth([{ oldType: SALES, newType: SALES, changedAt: '2026-11-02T15:00:00.000Z' }], now),
    ).toBe(false);
    expect(hasTypeChangeInMonth([], now)).toBe(false);
  });

  it('uses Santiago time at the month boundary', () => {
    // 2026-12-01T01:00Z todavía es 30 de noviembre en Santiago (UTC-3)
    expect(hasTypeChangeInMonth([typeChange('2026-12-01T01:00:00.000Z')], now)).toBe(true);
  });
});

describe('monthPeriod', () => {
  it('covers the whole Santiago calendar month', () => {
    const ref = DateTime.fromISO('2026-11-19T12:00:00', { zone: 'America/Santiago' });
    const { start, end } = monthPeriod(ref);
    expect(DateTime.fromJSDate(start, { zone: 'America/Santiago' }).toISO()).toContain('2026-11-01T00:00:00');
    expect(DateTime.fromJSDate(end, { zone: 'America/Santiago' }).toISO()).toContain('2026-11-30T23:59:59');
  });
});
