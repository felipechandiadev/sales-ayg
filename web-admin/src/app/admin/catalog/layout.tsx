'use client';

import CatalogTabs from './components/CatalogTabs';

export default function CatalogLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full">
      <div className="border-b border-gray-200 mb-6">
        <CatalogTabs />
      </div>
      <div className="w-full">{children}</div>
    </div>
  );
}
