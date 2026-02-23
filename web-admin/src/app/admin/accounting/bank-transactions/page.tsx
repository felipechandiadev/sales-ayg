'use client';

import { useBankTransactions } from '@/features/accounting/hooks/useBankTransactions';
import { BankTransactionsTable } from '@/features/accounting/components/BankTransactionsTable';

export default function BankTransactionsPage() {
  const { entries, isLoading } = useBankTransactions();

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Transacciones Bancarias</h1>
      <BankTransactionsTable entries={entries} loading={isLoading} />
    </div>
  );
}
