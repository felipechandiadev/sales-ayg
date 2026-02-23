'use client';

import { useAccountsReceivable } from '@/features/accounting/hooks/useAccountsReceivable';
import { AccountsReceivableTable } from '@/features/accounting/components/AccountsReceivableTable';

export default function AccountsReceivablePage() {
  const { entries, isLoading } = useAccountsReceivable();

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Cuentas por Cobrar</h1>
      <AccountsReceivableTable entries={entries} loading={isLoading} />
    </div>
  );
}
