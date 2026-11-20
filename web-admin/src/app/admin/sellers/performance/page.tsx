import { Metadata } from 'next';
import { Card } from '@felipechandiadev/ui';
import { CommissionDashboardPanel } from '@/features/commission-dashboard/components/CommissionDashboardPanel';
import { getDashboardAction, type CommissionDashboard } from '@/features/commission-dashboard/actions/commission-dashboard.actions';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Desempeño de vendedores | Admin',
  description: 'Avance de metas, ranking, costo de comisiones y simulador',
};

/** Mes en curso (YYYY-MM) en hora de Santiago, la zona con que el backend corta los meses. */
function currentPeriodInSantiago(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' }).slice(0, 7);
}

export default async function SellerPerformancePage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const currentPeriod = currentPeriodInSantiago();
  const requested = (await searchParams).period;
  const period = requested && /^\d{4}-(0[1-9]|1[0-2])$/.test(requested) && requested <= currentPeriod ? requested : currentPeriod;

  let dashboard: CommissionDashboard | null = null;
  let error: string | null = null;
  try {
    dashboard = await getDashboardAction(period);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Error al cargar el tablero';
    console.error('Seller performance page error:', err);
  }

  return (
    <div className="w-full space-y-4">
      {error || !dashboard ? (
        <Card className="border-red-200 bg-red-50 p-4">
          <p className="text-red-700">Error: {error}</p>
        </Card>
      ) : (
        <CommissionDashboardPanel dashboard={dashboard} currentPeriod={currentPeriod} />
      )}
    </div>
  );
}
