import { Metadata } from 'next';
import { Card } from '@felipechandiadev/ui';
import { CommissionStatementsPanel } from '@/features/commission-statements/components/CommissionStatementsPanel';
import { getStatementsAction, type CommissionStatement } from '@/features/commission-statements/actions/commission-statements.actions';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Liquidaciones de comisión | Admin',
  description: 'Liquidación mensual de comisiones de los vendedores',
};

/** Mes anterior al en curso (YYYY-MM) en hora de Santiago: el último que ya se puede liquidar. */
function lastClosedPeriodInSantiago(): string {
  const current = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' }).slice(0, 7);
  const [year, month] = current.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default async function CommissionStatementsPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const lastClosedPeriod = lastClosedPeriodInSantiago();
  const requested = (await searchParams).period;
  const period = requested && /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : lastClosedPeriod;

  let statements: CommissionStatement[] = [];
  let error: string | null = null;
  try {
    statements = await getStatementsAction(period);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Error al cargar las liquidaciones';
    console.error('Commission statements page error:', err);
  }

  return (
    <div className="w-full space-y-4">
      {error ? (
        <Card className="border-red-200 bg-red-50 p-4">
          <p className="text-red-700">Error: {error}</p>
        </Card>
      ) : (
        <CommissionStatementsPanel period={period} statements={statements} lastClosedPeriod={lastClosedPeriod} />
      )}
    </div>
  );
}
