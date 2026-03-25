'use client';

import { useAccountsReceivable } from '@/features/accounting/hooks/useAccountsReceivable';
import { AccountsReceivableTable } from '@/features/accounting/components/AccountsReceivableTable';

export default function AccountsReceivablePage() {
  const { entries, isLoading } = useAccountsReceivable();

  return (
    <div className="w-full">
      <AccountsReceivableTable entries={entries} loading={isLoading} />
    </div>
  );
}
