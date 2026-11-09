import { describe, it, expect } from 'vitest';
import { sortRows, parseSortParams } from './sort-rows';

const rows = [
  { name: 'Carlos', amount: 9, date: '2026-11-05', note: null },
  { name: 'ana', amount: 100, date: '2026-10-01', note: 'x' },
  { name: 'Bruno', amount: 20, date: '2026-11-20', note: '' },
];

describe('sortRows', () => {
  it('returns the same order when there is no sort', () => {
    expect(sortRows(rows, undefined, undefined)).toBe(rows);
    expect(sortRows(rows, 'name', undefined)).toBe(rows);
  });

  it('sorts numbers numerically, not as text (9 < 20 < 100)', () => {
    expect(sortRows(rows, 'amount', 'asc').map((r) => r.amount)).toEqual([9, 20, 100]);
    expect(sortRows(rows, 'amount', 'desc').map((r) => r.amount)).toEqual([100, 20, 9]);
  });

  it('sorts text in Spanish, case-insensitively', () => {
    expect(sortRows(rows, 'name', 'asc').map((r) => r.name)).toEqual(['ana', 'Bruno', 'Carlos']);
  });

  it('sorts ISO dates chronologically', () => {
    expect(sortRows(rows, 'date', 'asc').map((r) => r.date)).toEqual(['2026-10-01', '2026-11-05', '2026-11-20']);
  });

  it('uses the declared column type when given', () => {
    const texts = [{ v: '10' }, { v: '9' }];
    expect(sortRows(texts, 'v', 'asc', { v: 'number' }).map((r) => r.v)).toEqual(['9', '10']);
  });

  it('keeps empty values last in both directions', () => {
    const withEmpty = [{ n: null }, { n: 'b' }, { n: '' }, { n: 'a' }];
    expect(sortRows(withEmpty, 'n', 'asc').map((r) => r.n)).toEqual(['a', 'b', null, '']);
    expect(sortRows(withEmpty, 'n', 'desc').map((r) => r.n)).toEqual(['b', 'a', null, '']);
  });

  it('does not mutate the input array', () => {
    const copy = [...rows];
    sortRows(rows, 'amount', 'desc');
    expect(rows).toEqual(copy);
  });
});

describe('parseSortParams', () => {
  it('reads sort and sortField and ignores unknown directions', () => {
    const params: Record<string, string> = { sort: 'desc', sortField: 'amount' };
    expect(parseSortParams((k) => params[k] ?? null)).toEqual({ field: 'amount', direction: 'desc' });
    expect(parseSortParams((k) => (k === 'sort' ? 'up' : null))).toEqual({ field: undefined, direction: undefined });
  });
});
