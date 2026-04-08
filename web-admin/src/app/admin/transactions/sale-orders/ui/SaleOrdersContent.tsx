'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { getSalesNotes, type GetSalesNotesResponse } from '@/features/sales/actions/get-sales-notes.action';
import { SaleNotesTable } from '@/features/sales/components/SaleNotesTable';

export function SaleOrdersContent() {
  const searchParams = useSearchParams();
  const [result, setResult] = useState<GetSalesNotesResponse>({
    data: [],
    total: 0,
    page: 1,
    limit: 25,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotes();
  }, [searchParams]);

  const loadNotes = async () => {
    try {
      setLoading(true);
      const page = parseInt(searchParams.get('page') || '1', 10);
      const limit = parseInt(searchParams.get('limit') || '25', 10);
      
      const data = await getSalesNotes(page, limit);
      setResult(data);
    } catch (error) {
      console.error('Error loading sales notes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConvertSuccess = async () => {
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
      <SaleNotesTable 
        notes={result.data} 
        total={result.total}
        page={result.page}
        limit={result.limit}
        showBorder={false} 
        onConvertSuccess={handleConvertSuccess} 
      />
    </div>
  );
}
