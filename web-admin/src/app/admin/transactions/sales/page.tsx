import { Metadata } from 'next';
import { getSalesAction } from '@/features/accounting/actions/get-sales.action';
import { SalesTable } from '@/features/accounting/components/SalesTable';
import { Card } from '@/shared/components/ui/Card';
import type { Sale } from '@/features/accounting/types/accounting.types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Ventas Confirmadas | Admin',
  description: 'Listado de todas las ventas confirmadas',
};

export default async function SalesPage() {
  let sales: Sale[] = [];
  let error: string | null = null;

  try {
    sales = await getSalesAction();
  } catch (err) {
    error =
      err instanceof Error ? err.message : 'Error al cargar las ventas';
    console.error('Sales page error:', err);
  }

  return (
    <div className="w-full space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-primary mb-2">
          Ventas Confirmadas
        </h1>
        <p className="text-sm text-neutral-600">
          Total de ventas: {sales.length}
        </p>
      </div>

      {error ? (
        <Card className="border-red-200 bg-red-50 p-4">
          <p className="text-red-700">Error: {error}</p>
        </Card>
      ) : (
        <SalesTable sales={sales} />
      )}
    </div>
  );
}
