import { Metadata } from 'next';
import { Card } from '@felipechandiadev/ui';
import { SellerGoalsPanel } from '@/features/seller-goals/components/SellerGoalsPanel';
import { getGoalsAction, type GoalsOverview } from '@/features/seller-goals/actions/seller-goals.actions';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Metas de vendedores | Admin',
  description: 'Metas mensuales por vendedor y su avance',
};

/** Mes en curso (YYYY-MM) en hora de Santiago, la zona con que el backend corta los meses. */
function currentPeriodInSantiago(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' }).slice(0, 7);
}

export default async function SellerGoalsPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const currentPeriod = currentPeriodInSantiago();
  const requested = (await searchParams).period;
  const period = requested && /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) ? requested : currentPeriod;

  let overview: GoalsOverview | null = null;
  let error: string | null = null;
  try {
    overview = await getGoalsAction(period);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Error al cargar las metas';
    console.error('Seller goals page error:', err);
  }

  return (
    <div className="w-full space-y-4">
      {error || !overview ? (
        <Card className="border-red-200 bg-red-50 p-4">
          <p className="text-red-700">Error: {error}</p>
        </Card>
      ) : (
        <SellerGoalsPanel overview={overview} currentPeriod={currentPeriod} />
      )}
    </div>
  );
}
