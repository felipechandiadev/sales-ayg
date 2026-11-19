import { describe, it, expect } from '@jest/globals';
import { computeTiered, validateTiers } from '../src/modules/seller/application/commission-plan';
import { splitMonths } from '../src/modules/seller/application/commission-calculator.service';

const tiers = [
  { fromPercent: 0, percentage: 1 },
  { fromPercent: 80, percentage: 2 },
  { fromPercent: 100, percentage: 3 },
];

describe('computeTiered', () => {
  it('pays each tier only on the slice of the base that falls inside it', () => {
    // meta 1.000, base 1.200: 800 x 1% + 200 x 2% + 200 x 3% = 8 + 4 + 6
    const r = computeTiered({ base: 1_200, target: 1_000, tiers, bonusAmount: 0 });
    expect(r.amount).toBe(18);
    expect(r.attainmentPercent).toBe(120);
  });

  it('stays in the first tier below the first threshold', () => {
    expect(computeTiered({ base: 500, target: 1_000, tiers, bonusAmount: 0 }).amount).toBe(5);
  });

  it('has no jump at a tier boundary', () => {
    const below = computeTiered({ base: 799, target: 1_000, tiers, bonusAmount: 0 }).amount;
    const at = computeTiered({ base: 800, target: 1_000, tiers, bonusAmount: 0 }).amount;
    expect(at - below).toBeLessThanOrEqual(1);
  });

  it('adds the bonus only when the goal is reached', () => {
    const under = computeTiered({ base: 999, target: 1_000, tiers, bonusAmount: 50_000 });
    const met = computeTiered({ base: 1_000, target: 1_000, tiers, bonusAmount: 50_000 });
    expect(under.bonusApplied).toBe(false);
    expect(met.bonusApplied).toBe(true);
    expect(met.amount - computeTiered({ base: 1_000, target: 1_000, tiers, bonusAmount: 0 }).amount).toBe(50_000);
  });

  it('pays nothing for a zero or negative base, or without a goal', () => {
    expect(computeTiered({ base: 0, target: 1_000, tiers, bonusAmount: 99 }).amount).toBe(0);
    expect(computeTiered({ base: -500, target: 1_000, tiers, bonusAmount: 99 }).amount).toBe(0);
    expect(computeTiered({ base: 500, target: 0, tiers, bonusAmount: 99 }).amount).toBe(0);
  });

  it('does not depend on the order the tiers are given in', () => {
    const shuffled = [tiers[2], tiers[0], tiers[1]];
    expect(computeTiered({ base: 1_200, target: 1_000, tiers: shuffled, bonusAmount: 0 }).amount).toBe(18);
  });

  it('works with a single flat tier', () => {
    expect(computeTiered({ base: 2_000, target: 1_000, tiers: [{ fromPercent: 0, percentage: 5 }], bonusAmount: 0 }).amount).toBe(100);
  });
});

describe('validateTiers', () => {
  it('accepts a well-formed plan', () => {
    expect(validateTiers(tiers)).toBeNull();
  });

  it('rejects empty plans and plans that do not start at 0%', () => {
    expect(validateTiers([])).toMatch(/al menos un tramo/);
    expect(validateTiers([{ fromPercent: 10, percentage: 1 }])).toMatch(/0%/);
  });

  it('rejects duplicated thresholds and out-of-range values', () => {
    expect(validateTiers([{ fromPercent: 0, percentage: 1 }, { fromPercent: 0, percentage: 2 }])).toMatch(/mismo/);
    expect(validateTiers([{ fromPercent: 0, percentage: 101 }])).toMatch(/entre 0% y 100%/);
    expect(validateTiers([{ fromPercent: 0, percentage: 1 }, { fromPercent: -5, percentage: 1 }])).not.toBeNull();
  });

  it('rejects more than 8 tiers', () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ fromPercent: i * 10, percentage: 1 }));
    expect(validateTiers(many)).toMatch(/8 tramos/);
  });
});

describe('splitMonths', () => {
  const zone = { zone: 'America/Santiago' };
  const { DateTime } = require('luxon');
  const d = (iso: string) => DateTime.fromISO(iso, zone).toJSDate();

  it('marks a full calendar month as whole', () => {
    const [m] = splitMonths({ start: d('2026-11-01T00:00:00'), end: DateTime.fromISO('2026-11-30', zone).endOf('day').toJSDate() });
    expect(m).toMatchObject({ key: '2026-11', whole: true });
  });

  it('marks a partial month as not whole', () => {
    const months = splitMonths({ start: d('2026-11-10T00:00:00'), end: d('2026-11-20T00:00:00') });
    expect(months).toHaveLength(1);
    expect(months[0].whole).toBe(false);
  });

  it('splits a range that crosses months', () => {
    const months = splitMonths({ start: d('2026-10-15T00:00:00'), end: DateTime.fromISO('2026-12-31', zone).endOf('day').toJSDate() });
    expect(months.map((m) => [m.key, m.whole])).toEqual([
      ['2026-10', false],
      ['2026-11', true],
      ['2026-12', true],
    ]);
  });
});
