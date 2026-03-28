import { Card } from '@/shared/components/ui/Card';
import { LedgerTable } from '@/features/accounting/components/LedgerTable';
import { getLedgerEntriesAction } from '@/features/accounting/actions/get-ledger-entries.action';
import type { LedgerEntry, LedgerTotals } from '@/features/accounting/types/accounting.types';

export const metadata = {
  title: 'Libro Mayor',
  description: 'Movimientos contables detallados del sistema',
};

export const revalidate = 0; // Dynamic route (no static generation)

export default async function GeneralLedgerPage() {
  // Server-side data fetching
  let entries: LedgerEntry[] = [];
  let totals: LedgerTotals = { totalDebit: 0, totalCredit: 0 };
  let error: string | null = null;

  try {
    const result = await getLedgerEntriesAction();
    entries = result.entries;
    totals = result.totals;
  } catch (err) {
    error = err instanceof Error ? err.message : 'Ocurrió un error desconocido';
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Libro Mayor</h1>
          <p className="text-muted mt-1">Movimientos contables detallados del sistema</p>
        </div>

        <Card className="border-error bg-error/5 p-6">
          <h3 className="font-semibold text-error mb-2">Error al cargar movimientos</h3>
          <p className="text-error/80 text-sm">{error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Libro Mayor</h1>
        <p className="text-muted mt-1">Movimientos contables detallados del sistema</p>
      </div>

      {/* Empty State */}
      {entries.length === 0 && (
        <Card className="p-8 text-center">
          <p className="text-muted">No hay movimientos contables registrados</p>
        </Card>
      )}

      {/* Ledger Table */}
      {entries.length > 0 && <LedgerTable entries={entries} totals={totals} />}
    </div>
  );
}
