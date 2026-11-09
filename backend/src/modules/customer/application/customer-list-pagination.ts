export const DEFAULT_CUSTOMER_PAGE_SIZE = 25;
export const MAX_CUSTOMER_PAGE_SIZE = 500;

export interface CustomerPagination {
  /** true cuando la petición pide la forma paginada { data, total, limit, offset }. */
  paginated: boolean;
  limit: number;
  offset: number;
}

/**
 * La forma paginada es opt-in (paged=1): otras llamadas (limit=1000, limit=20) siguen recibiendo un arreglo.
 * page (base 1) se convierte en offset; offset, si viene, tiene prioridad.
 */
export function resolveCustomerPagination(params: Record<string, unknown> = {}): CustomerPagination {
  const paged = params.paged === '1' || params.paged === 'true' || params.paged === 1 || params.paged === true;
  const requested = Number(params.limit);
  const limit = Number.isFinite(requested) && requested > 0
    ? Math.min(Math.floor(requested), MAX_CUSTOMER_PAGE_SIZE)
    : DEFAULT_CUSTOMER_PAGE_SIZE;

  let offset = 0;
  if (params.offset !== undefined && Number.isFinite(Number(params.offset))) {
    offset = Math.max(0, Math.floor(Number(params.offset)));
  } else if (params.page !== undefined && Number.isFinite(Number(params.page))) {
    offset = (Math.max(1, Math.floor(Number(params.page))) - 1) * limit;
  }

  return { paginated: paged, limit, offset };
}
