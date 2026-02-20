import { Suspense } from 'react';
import { getCategories } from '@/features/categories/actions/categories.action';
import CategoryList from '@/features/categories/components/CategoryList';

export const metadata = {
  title: 'Gestión de Categorías',
  description: 'Administra las categorías del sistema',
};

export default async function CategoriesPage({ searchParams }: { searchParams: { search?: string } }) {
  try {
    const response = await getCategories(searchParams.search);

    return (
      <div className="max-w-7xl mx-auto py-8">
        <Suspense fallback={<div className="text-center py-12">Cargando categorías...</div>}>
          <CategoryList categories={response.data || []} />
        </Suspense>
      </div>
    );
  } catch (error) {
    return (
      <div className="max-w-7xl mx-auto py-8">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Error al cargar las categorías. Intenta recargar la página.
        </div>
      </div>
    );
  }
}