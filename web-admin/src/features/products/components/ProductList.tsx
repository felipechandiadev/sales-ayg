'use client';

import { useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TextField } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import ProductCard from './ProductCard';
import CreateProductDialog from './CreateProductDialog';
import { Product } from '../types/product.types';
import { Category } from '@/features/categories/types/category.types';
import { Unit } from '@/features/units/types/unit.types';
import { logger } from '@/shared/utils/logger';
import { Search } from 'lucide-react';

interface ProductListProps {
  products: Product[];
  categories: Category[];
  units: Unit[];
}

const ProductList: React.FC<ProductListProps> = ({ products, categories, units }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [_isPending, startTransition] = useTransition();

  // maintain local copy so we can update UI after create/update without navigation
  const [localProducts, setLocalProducts] = useState<Product[]>(products);

  const handleCreated = (prod: Product) => {
    setLocalProducts((prev) => [prod, ...prev]);
  };

  const handleUpdated = (prod: Product) => {
    logger.debug('ProductList.handleUpdated called with', prod);
    setLocalProducts((prev) => {
      const updated = prev.map((p) => (p.id === prod.id ? prod : p));
      logger.debug('ProductList.localProducts after update', updated);
      return updated;
    });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setSearch(value);

    startTransition(() => {
      const params = new URLSearchParams(searchParams);

      if (value) {
        params.set('search', value);
      } else {
        params.delete('search');
      }

      router.replace(`/admin/catalog/products?${params.toString()}`);
    });
  };

  // Filter products by local search
  const filteredProducts = (Array.isArray(localProducts) ? localProducts : []).filter((product) => {
    const searchLower = search.toLowerCase();
    // convert category to string for search
    const categoryText =
      typeof product.category === 'object'
        ? (product.category as { id: string; name: string }).name
        : (product.category as string) || '';
    return (
      product.name.toLowerCase().includes(searchLower) ||
      (product.description?.toLowerCase().includes(searchLower) ?? false) ||
      categoryText.toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="w-full">
      {/* Header with search and add button */}
      <div className="flex items-center justify-between mb-6 gap-4">
        <IconButton
          icon="Plus" ariaLabel="Agregar producto"
          variant="ghost"
          onClick={() => setOpenCreateDialog(true)}
          title="Crear Producto"
        />

        <div className="w-full max-w-sm">
          <TextField
            label="Buscar"
            value={search}
            onChange={handleSearchChange}
            placeholder="Buscar"
            startAdornment={<Search size={20} />}
          />
        </div>
      </div>

      {/* Products grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
        {filteredProducts && filteredProducts.length > 0 ? (
          filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              categories={categories}
              units={units}
              dataTestId={`product-card-${product.id}`}
              onUpdated={handleUpdated}
            />
          ))
        ) : (
          <div className="col-span-full text-center text-neutral-500 py-12">
            {search ? `No hay coincidencias para "${search}"` : 'No hay productos para mostrar'}
          </div>
        )}
      </div>

      {/* CreateProductDialog */}
      <CreateProductDialog
        open={openCreateDialog}
        onClose={() => setOpenCreateDialog(false)}
        categories={categories}
        units={units}
        onCreated={handleCreated}
      />
    </div>
  );
};

export default ProductList;
