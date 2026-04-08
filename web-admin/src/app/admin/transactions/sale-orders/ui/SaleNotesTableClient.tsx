'use client';

import { SaleNotesTable } from '@/features/sales/components/SaleNotesTable';
import type { SaleNote } from '@/features/sales/types/sales.types';

interface Props {
  initialData: SaleNote[];
  total: number;
  page: number;
  limit: number;
}

export function SaleNotesTableClient({ initialData, total, page, limit }: Props) {
  const handleConvertSuccess = () => {
    // Refetch will happen automatically via Next.js router refresh
    // when searchParams change from DataGrid pagination/sorting
  };

  return (
    <div className="w-full">
      <SaleNotesTable 
        notes={initialData} 
        total={total}
        page={page}
        limit={limit}
        showBorder={false} 
        onConvertSuccess={handleConvertSuccess} 
      />
    </div>
  );
}
