import { Suspense } from 'react';
import { getProducts } from '@/features/products/actions/products.action';
import { getCategories } from '@/features/categories/actions/categories.action';
import { getUnits } from '@/features/units/actions/units.action';
import ProductList from '@/features/products/components/ProductList';

export const metadata = {
  title: 'Gestión de Productos',
  description: 'Administra los productos del sistema',
};

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ search?: string }> }) {
  try {
    // searchParams is a promise in Next.js 13+; unwrap it first
    const sp = await searchParams;

    const [prodRes, catRes, unitRes] = await Promise.all([
      getProducts(sp.search),
      getCategories(),
      getUnits(),
    ]);

    const products = prodRes.data || [];
    const categories = catRes.data || [];
    const units = unitRes.data || [];

    return (
        <Suspense fallback={<div className="text-center py-12">Cargando productos...</div>}>
          <ProductList products={products} categories={categories} units={units} />
        </Suspense>
    );
  } catch {
    return (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Error al cargar los productos. Intenta recargar la página.
        </div>
    );
  }
}