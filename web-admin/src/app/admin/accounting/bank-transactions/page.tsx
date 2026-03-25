'use client';

import { useBankTransactions } from '@/features/accounting/hooks/useBankTransactions';
import { BankTransactionsTable } from '@/features/accounting/components/BankTransactionsTable';

export default function BankTransactionsPage() {
  const { entries, isLoading } = useBankTransactions();

  return (
    <div className="w-full">
      <BankTransactionsTable entries={entries} loading={isLoading} />
    </div>
  );
}
