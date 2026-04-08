import { Card } from '@/shared/components/ui/Card';
import { AccountsReceivableTable } from '@/features/accounting/components/AccountsReceivableTable';
import { getAccountsReceivableAction } from '@/features/accounting/actions/get-accounts-receivable.action';
import type { AccountReceivable } from '@/features/accounting/types/accounting.types';

export const metadata = {
  title: 'Cuentas por Cobrar',
  description: 'Resumen de cuentas pendientes de pago por cliente',
};

export const revalidate = 0; // Dynamic route (no static generation)

export default async function AccountsReceivablePage() {
  // Server-side data fetching
  let items: AccountReceivable[] = [];
  let error: string | null = null;

  try {
    const result = await getAccountsReceivableAction();
    console.log('[Page] Got result:', {
      resultKeys: Object.keys(result),
      dataLength: result.data?.length,
      fullResult: result,
    });
    items = result.data || [];
  } catch (err) {
    error = err instanceof Error ? err.message : 'Ocurrió un error desconocido';
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Cuentas por Cobrar</h1>
          <p className="text-muted mt-1">Resumen de cuentas pendientes de pago por cliente</p>
        </div>

        <Card className="border-error bg-error/5 p-6">
          <h3 className="font-semibold text-error mb-2">Error al cargar cuentas</h3>
          <p className="text-error/80 text-sm">{error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Cuentas por Cobrar</h1>
        <p className="text-muted mt-1">Resumen de cuentas pendientes de pago por cliente</p>
      </div>

      {/* Empty State */}
      {items.length === 0 && (
        <Card className="p-8 text-center">
          <p className="text-muted">No hay cuentas por cobrar en el sistema</p>
        </Card>
      )}

      {/* Accounts Receivable Table */}
      {items.length > 0 && <AccountsReceivableTable items={items} />}
    </div>
  );
}
