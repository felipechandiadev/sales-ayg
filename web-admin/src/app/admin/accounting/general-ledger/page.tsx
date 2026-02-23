'use client';

import { useGeneralLedger } from '@/features/accounting/hooks/useGeneralLedger';
import { LedgerTable } from '@/features/accounting/components/LedgerTable';

export default function GeneralLedgerPage() {
  const { entries, isLoading } = useGeneralLedger();

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Libro Mayor</h1>
      <LedgerTable entries={entries} loading={isLoading} />
    </div>
  );
}
