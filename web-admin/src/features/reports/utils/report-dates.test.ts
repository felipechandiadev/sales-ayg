import { describe, it, expect } from 'vitest';
import { formatDateSpanish, formatChartDate } from './reportHelpers';
import { localISODate } from '../hooks/useReportFilters';

describe('report dates', () => {
  it('shows a YYYY-MM-DD day as that same day, never the previous one', () => {
    expect(formatDateSpanish('2026-11-01')).toBe('1 de noviembre de 2026');
    expect(formatChartDate('2026-11-01')).toMatch(/1/);
  });

  it('formats the local calendar day, not the UTC day', () => {
    // 00:30 local: en zonas al oeste de UTC, toISOString() daría el día anterior.
    const justAfterMidnight = new Date(2026, 10, 1, 0, 30);
    expect(localISODate(justAfterMidnight)).toBe('2026-11-01');
  });

  it('keeps invalid input from crashing the chart labels', () => {
    expect(formatChartDate('no-es-fecha')).toBe('no-es-fecha');
  });
});
