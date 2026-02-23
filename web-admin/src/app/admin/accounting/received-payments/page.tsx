'use client';

import { useReceivedPayments } from '@/features/accounting/hooks/useReceivedPayments';
import { ReceivedPaymentsTable } from '@/features/accounting/components/ReceivedPaymentsTable';

export default function ReceivedPaymentsPage() {
  const { payments, isLoading } = useReceivedPayments();

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Pagos Recibidos</h1>
      <ReceivedPaymentsTable payments={payments} loading={isLoading} />
    </div>
  );
}
