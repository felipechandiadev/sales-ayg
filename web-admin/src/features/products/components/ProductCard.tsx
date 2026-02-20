'use client';

import { useState } from 'react';
import Badge from '@/shared/components/ui/Badge/Badge';
import IconButton from '@/shared/components/ui/IconButton/IconButton';
import DeleteProductDialog from './DeleteProductDialog';
import UpdateProductDialog from './UpdateProductDialog';
import { Product } from '../types/product.types';

interface ProductCardProps {
  product: Product;
  dataTestId?: string;
}

export default function ProductCard({ product, dataTestId }: ProductCardProps) {
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openUpdateDialog, setOpenUpdateDialog] = useState(false);

  return (
    <>
      <div
        className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-200 border border-gray-200"
        data-test-id={dataTestId}
      >
        {/* Product Image */}
        <div className="flex justify-center mb-4">
          <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="material-symbols-outlined text-primary" style={{ fontSize: '3rem' }}>
                inventory_2
              </span>
            )}
          </div>
        </div>

        {/* Product Name */}
        <div className="text-center mb-2">
          <h3 className="text-lg font-bold text-foreground">{product.name}</h3>
          {product.category && (
            <Badge variant="primary-outlined" className="mt-1">
              {product.category}
            </Badge>
          )}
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
            <span className="material-symbols-outlined" style={{ fontSize: '1.2rem' }}>
              attach_money
            </span>
            <span className="font-medium">${product.price.toFixed(2)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 justify-end pt-4 border-t border-gray-200">
          <IconButton
            icon="edit"
            variant="ghost"
            onClick={() => setOpenUpdateDialog(true)}
            title="Editar producto"
          />
          <IconButton
            icon="delete"
            variant="ghost"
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
      />
    </>
  );
}
