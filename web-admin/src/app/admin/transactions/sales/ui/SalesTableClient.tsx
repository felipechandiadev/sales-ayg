'use client';

import { SalesTable } from '@/features/accounting/components/SalesTable';
import type { Sale } from '@/features/accounting/types/accounting.types';

interface Props {
  initialData: Sale[];
  total: number;
  page: number;
  limit: number;
}

export function SalesTableClient({ initialData, total, page, limit }: Props) {
  return (
    <div className="w-full">
      <SalesTable 
        sales={initialData}
        total={total}
        page={page}
        limit={limit}
      />
    </div>
  );
}
