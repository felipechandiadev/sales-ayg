'use client';

import { useSalespersonCash } from '@/features/accounting/hooks/useSalespersonCash';
import { SalespersonCashTable } from '@/features/accounting/components/SalespersonCashTable';

export default function SalespersonCashPage() {
  const { movements, isLoading } = useSalespersonCash();

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Caja Vendedores</h1>
      <SalespersonCashTable movements={movements} loading={isLoading} />
    </div>
  );
}
