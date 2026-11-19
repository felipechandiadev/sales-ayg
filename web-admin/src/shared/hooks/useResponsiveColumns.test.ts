import { describe, it, expect } from 'vitest';
import { columnsForScreen } from './column-visibility';

const columns: { field: string; headerName: string; hide?: boolean }[] = [
  { field: 'name', headerName: 'Nombre' },
  { field: 'email', headerName: 'Email' },
  { field: 'amount', headerName: 'Monto' },
  { field: 'notes', headerName: 'Notas', hide: true },
  { field: 'actions', headerName: 'Acciones' },
];

describe('columnsForScreen', () => {
  it('leaves every column alone on desktop', () => {
    expect(columnsForScreen(columns, ['name'], false)).toBe(columns);
  });

  it('hides non-priority columns on mobile and keeps priority ones', () => {
    const result = columnsForScreen(columns, ['name', 'amount'], true);
    expect(result.map((c) => [c.field, !!c.hide])).toEqual([
      ['name', false],
      ['email', true],
      ['amount', false],
      ['notes', true],
      ['actions', false],
    ]);
  });

  it('never hides the actions column, even when it is not in the priority list', () => {
    const result = columnsForScreen(columns, [], true);
    expect(result.find((c) => c.field === 'actions')?.hide).toBeFalsy();
  });

  it('does not mutate the original column objects', () => {
    columnsForScreen(columns, ['name'], true);
    expect(columns[1].hide).toBeUndefined();
  });

  it('drops the fixed desktop width of visible columns so they fit on a phone', () => {
    const wide = [
      { field: 'doc', width: 150 },
      { field: 'amount', width: 130 },
      { field: 'actions', width: 80 },
    ];
    const result = columnsForScreen(wide, ['doc', 'amount'], true);
    expect(result[0]).toMatchObject({ flex: 1 });
    expect(result[0].width).toBeUndefined();
    expect(result[1].width).toBeUndefined();
    expect(result[2].width).toBe(80);
  });

  it('honours a custom actions field name', () => {
    const custom: { field: string; hide?: boolean }[] = [{ field: 'acciones' }, { field: 'other' }];
    const result = columnsForScreen(custom, [], true, 'acciones');
    expect(result.map((c) => !!c.hide)).toEqual([false, true]);
  });
});
