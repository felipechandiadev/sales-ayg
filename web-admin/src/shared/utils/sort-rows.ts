/**
 * Orden de filas en memoria según los parámetros sort/sortField de la URL.
 * Función pura (sin React ni design system) para poder probarla en Node.
 *
 * - Tipo: el de la columna (number, date, dateTime, boolean) o, si no lo declara, el del valor.
 * - Texto: comparación en español con números naturales (2 < 10).
 * - Vacíos (null, undefined, '') siempre al final, en ambas direcciones.
 */
export type SortDirection = 'asc' | 'desc';
type ValueKind = 'number' | 'date' | 'boolean' | 'text';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;

function kindOf(value: unknown, declared?: string): ValueKind {
  if (declared === 'number') return 'number';
  if (declared === 'date' || declared === 'dateTime') return 'date';
  if (declared === 'boolean') return 'boolean';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'string' && ISO_DATE.test(value)) return 'date';
  return 'text';
}

function comparable(value: unknown, kind: ValueKind): number | string | null {
  if (value === null || value === undefined || value === '') return null;
  switch (kind) {
    case 'number': {
      const n = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(n) ? n : null;
    }
    case 'date': {
      const t = Date.parse(String(value));
      return Number.isNaN(t) ? null : t;
    }
    case 'boolean':
      return value ? 1 : 0;
    default:
      return String(value);
  }
}

const collator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

export function sortRows<T extends object>(
  rows: T[],
  field: string | undefined,
  direction: SortDirection | undefined,
  declaredTypes: Record<string, string | undefined> = {},
): T[] {
  if (!field || !direction) return rows;

  const sign = direction === 'asc' ? 1 : -1;
  const read = (row: T): unknown => (row as Record<string, unknown>)[field];
  const kind = (row: T) => kindOf(read(row), declaredTypes[field]);

  return [...rows].sort((a, b) => {
    const k = kind(a) === kind(b) ? kind(a) : 'text';
    const va = comparable(read(a), k);
    const vb = comparable(read(b), k);
    if (va === null && vb === null) return 0;
    if (va === null) return 1; // vacíos al final, sin importar la dirección
    if (vb === null) return -1;
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * sign;
    return collator.compare(String(va), String(vb)) * sign;
  });
}

export function parseSortParams(get: (key: string) => string | null): { field?: string; direction?: SortDirection } {
  const sort = get('sort');
  const field = get('sortField') ?? undefined;
  const direction: SortDirection | undefined = sort === 'asc' || sort === 'desc' ? sort : undefined;
  return { field, direction };
}
