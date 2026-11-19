import { describe, it, expect } from '@jest/globals';
import { DateTime } from 'luxon';
import {
  netOf,
  computeCommission,
  hasTypeChangeInMonth,
  monthPeriod,
} from '../src/modules/seller/application/commission-calculator.service';
import { CommissionType } from '../src/modules/seller/domain/seller.entity';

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

describe('computeCommission', () => {
  const base = { percentage: 2, netSales: 1_000_000, creditNotesNet: 100_000, netCollected: 400_000 };

  it('SALES: percentage of net sales minus net credit notes', () => {
    expect(computeCommission({ ...base, type: CommissionType.SALES })).toEqual({ base: 900_000, amount: 18_000 });
  });

  it('COLLECTION: percentage of net collected, ignoring sales and credit notes', () => {
    expect(computeCommission({ ...base, type: CommissionType.COLLECTION })).toEqual({ base: 400_000, amount: 8_000 });
  });

  it('never returns a negative commission', () => {
    const result = computeCommission({ ...base, type: CommissionType.SALES, netSales: 50_000 });
    expect(result.base).toBe(-50_000);
    expect(result.amount).toBe(0);
  });

  it('rounds to whole pesos', () => {
    const result = computeCommission({
      ...base,
      type: CommissionType.SALES,
      percentage: 1.5,
      creditNotesNet: 0,
      netSales: 333_333,
    });
    expect(result.amount).toBe(5_000);
  });

  it('pays nothing at 0%', () => {
    expect(computeCommission({ ...base, type: CommissionType.SALES, percentage: 0 }).amount).toBe(0);
  });
});

describe('hasTypeChangeInMonth', () => {
  const now = DateTime.fromISO('2026-11-19T12:00:00', { zone: 'America/Santiago' });
  const typeChange = (date: string) => ({
    date,
    oldCommissionType: CommissionType.SALES,
    newCommissionType: CommissionType.COLLECTION,
    oldCommission: 1,
    newCommission: 1,
  });

  it('is true when the type changed earlier this month', () => {
    expect(hasTypeChangeInMonth([typeChange('2026-11-02T15:00:00.000Z')], now)).toBe(true);
  });

  it('is false when the type changed in a previous month', () => {
    expect(hasTypeChangeInMonth([typeChange('2026-10-30T15:00:00.000Z')], now)).toBe(false);
  });

  it('ignores percentage-only changes and empty history', () => {
    expect(hasTypeChangeInMonth([{ date: '2026-11-02T15:00:00.000Z', oldCommission: 1, newCommission: 2 }], now)).toBe(false);
    expect(hasTypeChangeInMonth(undefined, now)).toBe(false);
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
