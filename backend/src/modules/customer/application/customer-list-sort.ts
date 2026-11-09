/**
 * Orden del listado de clientes.
 *
 * Solo se ordena por campos de esta lista blanca. Un sortField desconocido se ignora
 * (no llega nunca a SQL). El orden por defecto es createdAt DESC y el id desempata,
 * para que la paginación no repita ni omita clientes entre páginas.
 */
export const CUSTOMER_SORT_FIELDS = [
  'name',
  'documentNumber',
  'email',
  'phone',
  'currentBalance',
  'creditLimit',
  'paymentTermsDays',
  'createdAt',
] as const;

export type CustomerSortField = (typeof CUSTOMER_SORT_FIELDS)[number];

/** Expresiones SQL fijas por campo (alias `customer` y `person` de ListCustomersService). */
const SORT_EXPRESSIONS: Record<CustomerSortField, string> = {
  name: `COALESCE(NULLIF(person."businessName", ''), CONCAT_WS(' ', person."firstName", person."lastName"))`,
  documentNumber: 'person."documentNumber"',
  email: 'person."email"',
  phone: 'person."phone"',
  currentBalance: 'customer."currentBalance"',
  creditLimit: 'customer."creditLimit"',
  paymentTermsDays: 'customer."paymentTermsDays"',
  createdAt: 'customer."createdAt"',
};

export interface CustomerOrder {
  expression: string;
  direction: 'ASC' | 'DESC';
}

export function resolveCustomerOrder(params: Record<string, unknown> = {}): CustomerOrder {
  const field = typeof params.sortField === 'string' ? params.sortField : undefined;
  const isKnown = (value: string): value is CustomerSortField =>
    (CUSTOMER_SORT_FIELDS as readonly string[]).includes(value);

  if (field && isKnown(field)) {
    const direction = params.sort === 'desc' ? 'DESC' : 'ASC';
    return { expression: SORT_EXPRESSIONS[field], direction };
  }
  return { expression: 'customer."createdAt"', direction: 'DESC' };
}
