'use client';

import { useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TextField } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import CategoryCard from './CategoryCard';
import CreateCategoryDialog from './CreateCategoryDialog';
import { Category } from '../types/category.types';
import { Search } from 'lucide-react';

interface CategoryListProps {
  categories: Category[];
}

const CategoryList: React.FC<CategoryListProps> = ({ categories }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [openCreateDialog, setOpenCreateDialog] = useState(false);
  const [_isPending, startTransition] = useTransition();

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

      // ensure we stay in the catalog/categories route
      router.replace(`/admin/catalog/categories?${params.toString()}`);
    });
  };

  // Filter categories by local search (case-insensitive)
  const filteredCategories = (Array.isArray(categories) ? categories : []).filter((category) => {
    const searchLower = search.toLowerCase();
    return (
      category.name.toLowerCase().includes(searchLower) ||
      (category.description?.toLowerCase().includes(searchLower) ?? false)
    );
  });

  return (
    <div className="w-full">
      {/* Header with search and add button */}
      <div className="flex items-center justify-between mb-6 gap-4">
        <IconButton
          icon="Plus" ariaLabel="Agregar categoría"
          variant="ghost"
          onClick={() => setOpenCreateDialog(true)}
          title="Crear Categoría"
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

      {/* Categories grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
        {filteredCategories && filteredCategories.length > 0 ? (
          filteredCategories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              allCategories={categories}
              dataTestId={`category-card-${category.id}`}
            />
          ))
        ) : (
          <div className="col-span-full text-center text-neutral-500 py-12">
            {search ? `No hay coincidencias para "${search}"` : 'No hay categorías para mostrar'}
          </div>
        )}
      </div>

      {/* CreateCategoryDialog */}
      <CreateCategoryDialog
        open={openCreateDialog}
        onClose={() => setOpenCreateDialog(false)}
        allCategories={categories}
      />
    </div>
  );
};

export default CategoryList;
