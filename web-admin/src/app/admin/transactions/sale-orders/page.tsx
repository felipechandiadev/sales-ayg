export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { getSalesNotes } from '@/features/sales/actions/get-sales-notes.action';
import { SaleNotesTable } from '@/features/sales/components/SaleNotesTable';

export async function SaleOrdersContent() {
  const notes = await getSalesNotes();
  
  return (
    <div>
      <SaleNotesTable notes={notes} showBorder={false} />
    </div>
  );
}

export default async function SaleOrdersPage() {
  return (
    <div className="w-full">
      <Suspense fallback={
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <p className="text-blue-800">⏳ Cargando notas de venta...</p>
        </div>
      }>
        <SaleOrdersContent />
      </Suspense>
    </div>
  );
}
