'use client';

import { useSalespersonCash } from '@/features/accounting/hooks/useSalespersonCash';
import { SalespersonCashTable } from '@/features/accounting/components/SalespersonCashTable';

export default function SalespersonCashPage() {
  const { movements, isLoading } = useSalespersonCash();

  return (
    <div className="w-full">
      <SalespersonCashTable movements={movements} loading={isLoading} />
    </div>
  );
}
