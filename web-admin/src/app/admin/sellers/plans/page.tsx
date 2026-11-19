import { Metadata } from 'next';
import { Card } from '@felipechandiadev/ui';
import { CommissionPlansPanel } from '@/features/commission-plans/components/CommissionPlansPanel';
import { getPlansAction, type CommissionPlan } from '@/features/commission-plans/actions/commission-plans.actions';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Planes de comisión | Admin',
  description: 'Planes de comisión escalonados según el cumplimiento de metas',
};

export default async function CommissionPlansPage() {
  let plans: CommissionPlan[] = [];
  let error: string | null = null;
  try {
    plans = await getPlansAction();
  } catch (err) {
    error = err instanceof Error ? err.message : 'Error al cargar los planes';
    console.error('Commission plans page error:', err);
  }

  return (
    <div className="w-full space-y-4">
      {error ? (
        <Card className="border-red-200 bg-red-50 p-4">
          <p className="text-red-700">Error: {error}</p>
        </Card>
      ) : (
        <CommissionPlansPanel plans={plans} />
      )}
    </div>
  );
}
