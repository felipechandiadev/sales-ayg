'use client';

import { Suspense } from 'react';
import { DotProgress } from '@felipechandiadev/ui';
import CompanyPage from '@/features/company/components/CompanyPage';

export default function CompanyAdminPage() {
  return (
    <Suspense fallback={<DotProgress />}>
      <CompanyPage />
    </Suspense>
  );
}
