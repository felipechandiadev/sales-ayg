import { Metadata } from 'next';
import { getReceivedPaymentsAction } from '@/features/accounting/actions/get-received-payments.action';
import { ReceivedPaymentsTable } from '@/features/accounting/components/ReceivedPaymentsTable';
import { Card } from '@felipechandiadev/ui';
import type { Payment } from '@/features/accounting/types/accounting.types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Pagos Recibidos | Admin',
  description: 'Listado de todos los pagos recibidos de clientes',
};

export default async function ReceivedPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // En Next 15+ searchParams es una promesa: sin await, la paginación se ignora.
  const query = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  let payments: Payment[] = [];
  let total = 0;
  let error: string | null = null;

  try {
    const result = await getReceivedPaymentsAction({ page: first(query.page), limit: first(query.limit) });
    payments = result.data;
    total = result.total;
  } catch (err) {
    error =
      err instanceof Error ? err.message : 'Error al cargar los pagos recibidos';
    console.error('Received payments page error:', err);
  }

  return (
    <div className="w-full space-y-4">
      {error ? (
        <Card className="border-red-200 bg-red-50 p-4">
          <p className="text-red-700">Error: {error}</p>
        </Card>
      ) : (
        <ReceivedPaymentsTable payments={payments} totalRows={total} />
      )}
    </div>
  );
}
