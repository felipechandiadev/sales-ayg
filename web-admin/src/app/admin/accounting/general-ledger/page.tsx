'use client';

import { useGeneralLedger } from '@/features/accounting/hooks/useGeneralLedger';
import { LedgerTable } from '@/features/accounting/components/LedgerTable';

export default function GeneralLedgerPage() {
  const { entries, isLoading } = useGeneralLedger();

  return (
    <div className="w-full">
      <LedgerTable entries={entries} loading={isLoading} />
    </div>
  );
}
