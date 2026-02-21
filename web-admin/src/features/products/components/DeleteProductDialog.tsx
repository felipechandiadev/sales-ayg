'use client';

import { useState } from 'react';
import { deleteProductAction } from '../actions/products.action';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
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

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-foreground">Confirmar Eliminación</h2>
        </div>

        <div className="px-6 py-4 space-y-4">
          {error && (
            <Alert variant="error">
              {error}
            </Alert>
          )}

          <p className="text-foreground">
            ¿Estás seguro de que deseas eliminar el producto{' '}
            <strong>{product.name}</strong>?
          </p>
          <p className="text-sm text-neutral-600">
            Esta acción no se puede deshacer.
          </p>

          <div className="flex gap-3 pt-4 justify-between">
            <Button
              variant="outlined"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              className="bg-red-500 text-white hover:bg-red-600 rounded-full"
              onClick={handleDelete}
              disabled={isLoading}
            >
              {isLoading ? 'Eliminando...' : 'Eliminar'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
