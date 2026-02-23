'use client';

import { useSales } from '@/features/sales/hooks/useSales';
import { SalesTable } from '@/features/sales/components/SalesTable';

export default function SalesPage() {
  const { sales, isLoading } = useSales();

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Ventas</h1>
      <SalesTable sales={sales} loading={isLoading} />
    </div>
  );
}
