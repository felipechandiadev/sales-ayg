'use client';

import { useEffect, useState } from 'react';
import { getSalesNotes } from '@/features/sales/actions/get-sales-notes.action';
import { SaleNotesTable } from '@/features/sales/components/SaleNotesTable';
import type { SaleNote } from '@/features/sales/types/sales.types';

export default function SaleOrdersPage() {
  const [notes, setNotes] = useState<SaleNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      setLoading(true);
      const data = await getSalesNotes();
      setNotes(data);
    } catch (error) {
      console.error('Error loading sales notes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConvertSuccess = async () => {
    // Refresca la lista de notas después de una conversión exitosa
    await loadNotes();
  };

  if (loading) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
        <p className="text-blue-800">⏳ Cargando notas de venta...</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <SaleNotesTable notes={notes} showBorder={false} onConvertSuccess={handleConvertSuccess} />
    </div>
  );
}
