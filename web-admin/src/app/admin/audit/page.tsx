import { Card } from '@felipechandiadev/ui';
import { AuditTable } from '@/features/audit/components/AuditTable';
import { getAuditLogsAction } from '@/features/audit/actions/get-audit-logs.action';
import type { AuditPage } from '@/features/audit/types/audit.types';

export const metadata = {
  title: 'Auditoría',
  description: 'Registro de accesos, dinero y usuarios',
};

export const revalidate = 0;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Prefijos de acción para el filtro: `auth`, `sale`, `payment`... */
const ACTION_GROUPS = [
  { value: '', label: 'Todas las acciones' },
  { value: 'auth', label: 'Accesos' },
  { value: 'sale', label: 'Ventas y notas de venta' },
  { value: 'payment', label: 'Cobros' },
  { value: 'credit_note', label: 'Notas de crédito' },
  { value: 'transaction.void', label: 'Anulaciones' },
  { value: 'cash_settlement', label: 'Rendiciones de caja' },
  { value: 'commission', label: 'Comisiones' },
  { value: 'seller', label: 'Vendedores' },
  { value: 'user', label: 'Usuarios' },
];

export default async function AuditPageRoute({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const filters = {
    page: first(query.page),
    limit: first(query.limit),
    action: first(query.action),
    from: first(query.from),
    to: first(query.to),
  };

  let result: AuditPage | null = null;
  let error: string | null = null;
  try {
    result = await getAuditLogsAction(filters);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Ocurrió un error desconocido';
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-primary mb-2">Auditoría</h1>
        <p className="text-neutral-600">Accesos, movimientos de dinero y cambios de usuarios. Los registros no se pueden modificar ni borrar.</p>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3" data-test-id="audit-filters">
        <label className="flex flex-col text-sm text-neutral-600">
          Acción
          <select name="action" defaultValue={filters.action ?? ''} className="mt-1 rounded border border-neutral-300 bg-background px-3 py-2 text-foreground">
            {ACTION_GROUPS.map((g) => (
              <option key={g.value} value={g.value}>{g.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-sm text-neutral-600">
          Desde
          <input type="date" name="from" defaultValue={filters.from ?? ''} className="mt-1 rounded border border-neutral-300 bg-background px-3 py-2 text-foreground" />
        </label>
        <label className="flex flex-col text-sm text-neutral-600">
          Hasta
          <input type="date" name="to" defaultValue={filters.to ?? ''} className="mt-1 rounded border border-neutral-300 bg-background px-3 py-2 text-foreground" />
        </label>
        <button type="submit" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90">Filtrar</button>
        <a href="/admin/audit" className="px-2 py-2 text-sm text-neutral-600 underline">Limpiar</a>
      </form>

      {error && (
        <Card className="border-error bg-error/5 p-6">
          <h3 className="font-semibold text-error mb-2">Error al cargar la auditoría</h3>
          <p className="text-error/80 text-sm">{error}</p>
        </Card>
      )}

      {result && result.data.length === 0 && (
        <Card className="p-8 text-center">
          <p className="text-muted">No hay registros para esos filtros</p>
        </Card>
      )}

      {result && result.data.length > 0 && <AuditTable entries={result.data} totalRows={result.total} />}
    </div>
  );
}
