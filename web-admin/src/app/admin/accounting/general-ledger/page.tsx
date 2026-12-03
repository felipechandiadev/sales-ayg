import { Card } from '@felipechandiadev/ui';
import { LedgerTable } from '@/features/accounting/components/LedgerTable';
import { getLedgerEntriesAction } from '@/features/accounting/actions/get-ledger-entries.action';
import type { LedgerEntry, LedgerTotals } from '@/features/accounting/types/accounting.types';

export const metadata = {
  title: 'Libro Mayor',
  description: 'Movimientos contables detallados del sistema',
};

export const revalidate = 0; // Dynamic route (no static generation)

export default async function GeneralLedgerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // En Next 15+ searchParams es una promesa: sin await, la paginación se ignora.
  const query = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  // Server-side data fetching
  let entries: LedgerEntry[] = [];
  let totals: LedgerTotals = { totalDebit: 0, totalCredit: 0 };
  let total = 0;
  let error: string | null = null;

  try {
    const result = await getLedgerEntriesAction({ page: first(query.page), limit: first(query.limit) });
    entries = result.entries;
    totals = result.totals;
    total = result.total ?? result.entries.length;
  } catch (err) {
    error = err instanceof Error ? err.message : 'Ocurrió un error desconocido';
  }

  if (error) {
    return (
      <div>
        <Card className="border-error bg-error/5 p-6">
          <h3 className="font-semibold text-error mb-2">Error al cargar movimientos</h3>
          <p className="text-error/80 text-sm">{error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Empty State */}
      {entries.length === 0 && (
        <Card className="p-8 text-center">
          <p className="text-muted">No hay movimientos contables registrados</p>
        </Card>
      )}

      {/* Ledger Table */}
      {entries.length > 0 && <LedgerTable entries={entries} totals={totals} totalRows={total} />}
    </div>
  );
}
