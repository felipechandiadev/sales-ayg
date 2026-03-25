'use client';

import { useReceivedPayments } from '@/features/accounting/hooks/useReceivedPayments';
import { ReceivedPaymentsTable } from '@/features/accounting/components/ReceivedPaymentsTable';

export default function ReceivedPaymentsPage() {
  const { payments, isLoading } = useReceivedPayments();

  return (
    <div className="w-full">
      <ReceivedPaymentsTable payments={payments} loading={isLoading} />
    </div>
  );
}
