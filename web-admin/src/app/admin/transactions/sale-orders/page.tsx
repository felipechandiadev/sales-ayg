export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { getSalesNotes } from '@/features/sales/actions/get-sales-notes.action';
import { SaleNotesTable } from '@/features/sales/components/SaleNotesTable';

export async function SaleOrdersContent() {
  const notes = await getSalesNotes();
  
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <p className="text-sm text-neutral-600 mb-4">Se encontraron {notes.length} notas de venta</p>
      <SaleNotesTable notes={notes} />
    </div>
  );
}

export default async function SaleOrdersPage() {
  return (
    <div className="w-full">
      <h1 className="text-2xl font-bold text-primary mb-4">Notas de Venta</h1>
      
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
