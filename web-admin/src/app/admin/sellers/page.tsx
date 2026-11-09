'use client';

import { Suspense } from 'react';
import { DotProgress } from '@felipechandiadev/ui';
import SellersPage from '@/features/sellers/components/SellersPage';

export default function SellersAdminPage() {
  return (
    <Suspense fallback={<div className="w-full flex items-center justify-center py-8"><DotProgress /></div>}>
      <SellersPage />
    </Suspense>
  );
}
