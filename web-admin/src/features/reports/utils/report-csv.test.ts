import { describe, it, expect } from 'vitest';
import { escapeCsvCell, generateCSVContent, formatCurrency, eachDateKey } from './reportHelpers';

describe('CSV export', () => {
  it('quotes every cell and doubles inner quotes', () => {
    expect(escapeCsvCell('Comercial "Don Pepe"')).toBe('"Comercial ""Don Pepe"""');
    expect(escapeCsvCell(1234)).toBe('"1234"');
    expect(escapeCsvCell(null)).toBe('""');
    expect(escapeCsvCell(undefined)).toBe('""');
  });

  it('keeps a name with commas, semicolons or line breaks in a single cell', () => {
    const csv = generateCSVContent(
      [{ name: 'Distribuidora Sur, Ltda.; matriz\nsucursal', total: 100 }],
      ['Cliente', 'Total'],
      (r) => [r.name, r.total],
    );
    expect(csv).toBe('"Cliente";"Total"\r\n"Distribuidora Sur, Ltda.; matriz\nsucursal";"100"');
  });

  it('neutralizes spreadsheet formulas', () => {
    expect(escapeCsvCell('=HYPERLINK("http://x")')).toBe('"\'=HYPERLINK(""http://x"")"');
    expect(escapeCsvCell('+1+1')).toBe('"\'+1+1"');
    expect(escapeCsvCell('-cmd')).toBe('"\'-cmd"');
    expect(escapeCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
  });

  it('does not touch negative numbers or ordinary text', () => {
    expect(escapeCsvCell('-5000')).toBe('"-5000"');
    expect(escapeCsvCell('-12,5')).toBe('"-12,5"');
    expect(escapeCsvCell('Almacén Grano de Oro')).toBe('"Almacén Grano de Oro"');
  });

  it('produces header-only output for no rows', () => {
    expect(generateCSVContent([], ['A', 'B'], () => [])).toBe('"A";"B"');
  });
});

describe('report formatting', () => {
  it('groups thousands in every amount, including four digits', () => {
    expect(formatCurrency(4948)).toContain('4.948');
    expect(formatCurrency(148454)).toContain('148.454');
    expect(formatCurrency(0)).toContain('0');
  });
});

describe('eachDateKey', () => {
  it('lists every day of the range, both ends included', () => {
    expect(eachDateKey('2026-11-01', '2026-11-04')).toEqual(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04']);
    expect(eachDateKey('2026-11-12', '2026-11-12')).toEqual(['2026-11-12']);
  });

  it('crosses month and daylight-saving boundaries without skipping a day', () => {
    expect(eachDateKey('2026-10-30', '2026-11-02')).toEqual(['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02']);
    // Cambio de hora en Chile (septiembre): sigue siendo un día por entrada
    expect(eachDateKey('2026-09-04', '2026-09-08')).toHaveLength(5);
  });

  it('returns nothing for a reversed or invalid range', () => {
    expect(eachDateKey('2026-11-05', '2026-11-01')).toEqual([]);
    expect(eachDateKey('x', '2026-11-01')).toEqual([]);
  });

  it('caps runaway ranges', () => {
    expect(eachDateKey('2000-01-01', '2026-01-01', 400)).toHaveLength(400);
  });
});
