import { describe, it, expect } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { parseReportRange, MAX_REPORT_DAYS } from '../src/modules/transaction/application/reports/date-range';

describe('parseReportRange', () => {
  it('lists every calendar day in the range, including empty ones', () => {
    const range = parseReportRange('2026-03-01', '2026-03-03');
    expect(range.days).toEqual(['2026-03-01', '2026-03-02', '2026-03-03']);
  });

  it('accepts a single day', () => {
    expect(parseReportRange('2026-03-01', '2026-03-01').days).toEqual(['2026-03-01']);
  });

  it('rejects malformed dates', () => {
    expect(() => parseReportRange('01/03/2026', '2026-03-03')).toThrow(BadRequestException);
    expect(() => parseReportRange(undefined, '2026-03-03')).toThrow(BadRequestException);
    expect(() => parseReportRange('2026-02-30', '2026-03-03')).toThrow(BadRequestException);
  });

  it('rejects a range that ends before it starts', () => {
    expect(() => parseReportRange('2026-03-05', '2026-03-01')).toThrow(BadRequestException);
  });

  it('caps the window at MAX_REPORT_DAYS', () => {
    expect(() => parseReportRange('2026-01-01', '2028-01-01')).toThrow(BadRequestException);
    expect(MAX_REPORT_DAYS).toBe(366);
  });

  it('uses Santiago midnight for the boundaries', () => {
    const range = parseReportRange('2026-03-01', '2026-03-01');
    expect(range.start.zoneName).toBe('America/Santiago');
    expect(range.start.hour).toBe(0);
    expect(range.end.hour).toBe(23);
  });
});
