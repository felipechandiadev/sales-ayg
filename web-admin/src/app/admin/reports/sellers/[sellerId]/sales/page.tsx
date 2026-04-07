'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { SellerSalesTable } from '@/features/reports/components/SellerSalesTable';
import { getSellerSalesAction } from '@/features/reports/actions/get-seller-sales.action';
import type { SaleNote } from '@/features/sales/types/sales.types';

export default function SellerSalesPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const sellerId = params.sellerId as string;
  const sellerName = searchParams.get('name') || 'Vendedor';

  const [sales, setSales] = useState<SaleNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSales = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getSellerSalesAction(sellerId);
        setSales(data as any);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error desconocido';
        setError(message);
        console.error('[SellerSalesPage] Error:', err);
      } finally {
        setLoading(false);
      }
    };

    if (sellerId) {
      loadSales();
    }
  }, [sellerId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-slate-600 font-bold">Cargando ventas del vendedor...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-900 font-bold">Error al cargar ventas:</p>
        <p className="text-red-700 text-sm mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <SellerSalesTable 
        sales={sales} 
        sellerName={sellerName}
      />
    </div>
  );
}
