import { Card } from '@felipechandiadev/ui';
import { AccountsReceivableTable } from '@/features/accounting/components/AccountsReceivableTable';
import { getAccountsReceivableAction } from '@/features/accounting/actions/get-accounts-receivable.action';
import type { AccountReceivable } from '@/features/accounting/types/accounting.types';
import { logger } from '@/shared/utils/logger';

export const metadata = {
  title: 'Cuentas por Cobrar',
  description: 'Resumen de cuentas pendientes de pago por cliente',
};

export const revalidate = 0; // Dynamic route (no static generation)

export default async function AccountsReceivablePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // En Next 15+ searchParams es una promesa: sin await, la paginación se ignora.
  const query = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  // Server-side data fetching
  let items: AccountReceivable[] = [];
  let total = 0;
  let error: string | null = null;

  try {
    const result = await getAccountsReceivableAction({
      page: first(query.page),
      limit: first(query.limit),
      sortField: first(query.sortField),
      sort: first(query.sort),
    });
    logger.debug('[Page] Got result:', {
      resultKeys: Object.keys(result),
      dataLength: result.data?.length,
      fullResult: result,
    });
    items = result.data || [];
    total = result.total ?? items.length;
  } catch (err) {
    error = err instanceof Error ? err.message : 'Ocurrió un error desconocido';
  }

  if (error) {
    return (
      <div>
        <Card className="border-error bg-error/5 p-6">
          <h3 className="font-semibold text-error mb-2">Error al cargar cuentas</h3>
          <p className="text-error/80 text-sm">{error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Empty State */}
      {items.length === 0 && (
        <Card className="p-8 text-center">
          <p className="text-muted">No hay cuentas por cobrar en el sistema</p>
        </Card>
      )}

      {/* Accounts Receivable Table */}
      {items.length > 0 && <AccountsReceivableTable items={items} totalRows={total} />}
    </div>
  );
}
