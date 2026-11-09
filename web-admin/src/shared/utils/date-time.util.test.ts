import { describe, it, expect } from 'vitest';
import { DateTimeUtil } from '@/shared/utils/date-time.util';

describe('DateTimeUtil', () => {
  it('counts whole days between two dates regardless of time of day', () => {
    expect(DateTimeUtil.daysBetween('2026-03-01T08:00:00', '2026-03-11T20:00:00')).toBe(10);
  });

  it('orders dates correctly', () => {
    expect(DateTimeUtil.isBefore('2026-01-01', '2026-02-01')).toBe(true);
    expect(DateTimeUtil.isAfter('2026-01-01', '2026-02-01')).toBe(false);
    expect(DateTimeUtil.isEqual('2026-05-05', '2026-05-05')).toBe(true);
  });
});
