'use client';

import { useSaleNotes } from '@/features/sales/hooks/useSaleNotes';
import { SaleNotesTable } from '@/features/sales/components/SaleNotesTable';

export default function SaleNotesPage() {
  const { notes, isLoading } = useSaleNotes();

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Notas de Venta</h1>
      <SaleNotesTable notes={notes} loading={isLoading} />
    </div>
  );
}
