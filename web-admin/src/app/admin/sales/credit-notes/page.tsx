'use client';

import { useCreditNotes } from '@/features/sales/hooks/useCreditNotes';
import { CreditNotesTable } from '@/features/sales/components/CreditNotesTable';

export default function CreditNotesPage() {
  const { creditNotes, isLoading } = useCreditNotes();

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Notas de Crédito</h1>
      <CreditNotesTable creditNotes={creditNotes} loading={isLoading} />
    </div>
  );
}
