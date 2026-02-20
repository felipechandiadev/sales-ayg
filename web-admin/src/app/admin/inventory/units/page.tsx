import { Suspense } from 'react';
import { getUnits } from '@/features/units/actions/units.action';
import UnitList from '@/features/units/components/UnitList';

export const metadata = {
  title: 'Gestión de Unidades',
  description: 'Administra las unidades del sistema',
};

export default async function UnitsPage({ searchParams }: { searchParams: { search?: string } }) {
  try {
    const response = await getUnits(searchParams.search);

    return (
      <div className="max-w-7xl mx-auto py-8">
        <Suspense fallback={<div className="text-center py-12">Cargando unidades...</div>}>
          <UnitList units={response.data || []} />
        </Suspense>
      </div>
    );
  } catch (error) {
    return (
      <div className="max-w-7xl mx-auto py-8">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Error al cargar las unidades. Intenta recargar la página.
        </div>
      </div>
    );
  }
}