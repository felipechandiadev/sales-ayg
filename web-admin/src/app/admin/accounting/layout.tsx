'use client';

import { Suspense } from "react";
import AccountingTabs from './components/AccountingTabs';

export default function AccountingLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div>Cargando contabilidad...</div>}>
      <div className="w-full">
        <div className="border-b border-gray-200 mb-6">
          <AccountingTabs />
        </div>
        <div className="w-full">{children}</div>
      </div>
    </Suspense>
  );
}
