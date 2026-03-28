import { Metadata } from 'next';
import { getReceivedPaymentsAction } from '@/features/accounting/actions/get-received-payments.action';
import { ReceivedPaymentsTable } from '@/features/accounting/components/ReceivedPaymentsTable';
import { Card } from '@/shared/components/ui/Card';
import type { Payment } from '@/features/accounting/types/accounting.types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Pagos Recibidos | Admin',
  description: 'Listado de todos los pagos recibidos de clientes',
};

export default async function ReceivedPaymentsPage() {
  let payments: Payment[] = [];
  let error: string | null = null;

  try {
    payments = await getReceivedPaymentsAction();
  } catch (err) {
    error =
      err instanceof Error ? err.message : 'Error al cargar los pagos recibidos';
    console.error('Received payments page error:', err);
  }

  const totalAmount = payments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="w-full space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-primary mb-2">Pagos Recibidos</h1>
        <p className="text-sm text-neutral-600">
          Total de pagos: {payments.length} | Monto total: ${totalAmount.toLocaleString('es-CL')}
        </p>
      </div>

      {error ? (
        <Card className="border-red-200 bg-red-50 p-4">
          <p className="text-red-700">Error: {error}</p>
        </Card>
      ) : (
        <ReceivedPaymentsTable payments={payments} />
      )}
    </div>
  );
}
