'use client';

import { useState } from 'react';
import { deleteProductAction } from '../actions/products.action';
import { DeleteDialog } from '@felipechandiadev/ui';
import { Product } from '../types/product.types';

interface DeleteProductDialogProps {
  open: boolean;
  onClose: () => void;
  product: Product;
}

export default function DeleteProductDialog({ open, onClose, product }: DeleteProductDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async () => {
    setError(null);
    setIsLoading(true);

    try {
      const result = await deleteProductAction(product.id);

      if (!result.success) {
        setError(result.error || 'Error al eliminar producto');
        return;
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DeleteDialog
      open={open}
      onClose={onClose}
      onConfirm={handleDelete}
      title="Confirmar Eliminación"
      message={<>¿Estás seguro de que deseas eliminar el producto <strong>{product.name}</strong>? Esta acción no se puede deshacer.</>}
      isSubmitting={isLoading}
      errors={error ? [error] : []}
    />
  );
}
