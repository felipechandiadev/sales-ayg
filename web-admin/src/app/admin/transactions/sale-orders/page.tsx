'use client';

import { Suspense } from 'react';
import { SaleOrdersContent } from './ui/SaleOrdersContent';

export const dynamic = 'force-dynamic';

export default function SaleOrdersPage() {
  return (
    <Suspense fallback={
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
        <p className="text-blue-800">⏳ Cargando notas de venta...</p>
      </div>
    }>
      <SaleOrdersContent />
    </Suspense>
  );
}
