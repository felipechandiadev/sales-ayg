'use client';

import { useState } from 'react';
import Badge from '@/shared/components/ui/Badge/Badge';
import IconButton from '@/shared/components/ui/IconButton/IconButton';
import DeleteProductDialog from './DeleteProductDialog';
import UpdateProductDialog from './UpdateProductDialog';
import { Product } from '../types/product.types';
import { Category } from '@/features/categories/types/category.types';
import { Unit } from '@/features/units/types/unit.types';
import { useProductImages } from '../hooks/useProductImages';

interface ProductCardProps {
  product: Product;
  categories?: Category[];
  units?: Unit[];
  dataTestId?: string;
  onUpdated?: (prod: Product) => void;
}

export default function ProductCard({ product, categories = [], units = [], dataTestId, onUpdated }: ProductCardProps) {
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openUpdateDialog, setOpenUpdateDialog] = useState(false);
  const [imageRefreshKey, setImageRefreshKey] = useState(0);
  const { primaryImageUrl } = useProductImages(product.id, imageRefreshKey);

  return (
    <>
      <div
        className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden"
        data-test-id={dataTestId}
      >
        {/* Product Image full width */}
        <div className="w-full aspect-video bg-primary/10 flex items-center justify-center overflow-hidden">
          {primaryImageUrl ? (
            <img
              src={primaryImageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="material-symbols-outlined text-primary" style={{ fontSize: '3rem' }}>
              inventory_2
            </span>
          )}
        </div>

        {/* content container */}
        <div className="px-6 py-4 p-2">
          {/* Product Name */}
          <div className="text-center mb-2">
            <h3 className="text-lg font-bold text-foreground">{product.name}</h3>
          </div>

          {/* Product Description */}
          {product.description && (
            <p className="text-sm text-neutral-600 text-center mb-4 line-clamp-2">
              {product.description}
            </p>
          )}

          {/* Product Info */}
          <div className="space-y-2 mb-4">
            <div className="flex items-center gap-2 text-sm text-neutral-700">
              <span className="font-medium">
                {new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', minimumFractionDigits: 0 }).format(product.price)}
              </span>
            </div>
          </div>

          {(product.category || product.unitId) && (
            <div className="w-full flex items-center gap-2 mb-1">
              {product.category && (
                <Badge variant="primary-outlined" className="mt-1">
                  {/** derive string id and name */}
                  {(() => {
                    const cats = categories || [];
                    if (typeof product.category === 'object') {
                      const obj = product.category as { id: string; name: string };
                      return cats.find((c) => c.id === obj.id)?.name || obj.name;
                    }
                    return cats.find((c) => c.id === product.category)?.name || product.category;
                  })()}
                </Badge>
              )}
              {product.unitId && (
                <Badge variant="secondary-outlined" className="mt-1">
                  {units.find((u) => u.id === product.unitId)?.symbol || ''}
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2 justify-end pt-2 border-t border-gray-200">
          <IconButton
            icon="edit"
            variant="basicSecondary"
            onClick={() => setOpenUpdateDialog(true)}
            title="Editar producto"
          />
          <IconButton
            icon="delete"
            variant="basicSecondary"
            onClick={() => setOpenDeleteDialog(true)}
            title="Eliminar producto"
          />
        </div>
      </div>

      {/* Dialogs */}
      <DeleteProductDialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        product={product}
      />
      <UpdateProductDialog
        open={openUpdateDialog}
        onClose={() => setOpenUpdateDialog(false)}
        product={product}
        categories={categories}
        units={units}
        onImageUpdated={() => setImageRefreshKey((prev) => prev + 1)}
        onUpdated={(updated) => {
          setOpenUpdateDialog(false);
          onUpdated?.(updated);
        }}
      />
    </>
  );
}
