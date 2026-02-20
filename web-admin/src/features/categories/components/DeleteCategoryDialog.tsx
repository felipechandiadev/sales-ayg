'use client';

import { useState } from 'react';
import { deleteCategoryAction } from '../actions/categories.action';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import { Category } from '../types/category.types';

interface DeleteCategoryDialogProps {
  open: boolean;
  onClose: () => void;
  category: Category;
}

export default function DeleteCategoryDialog({
  open,
  onClose,
  category,
}: DeleteCategoryDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async () => {
    setError(null);
    setIsLoading(true);

    try {
      const result = await deleteCategoryAction(category.id);

      if (!result.success) {
        setError(result.error || 'Error al eliminar categoría');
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
            ¿Estás seguro de que deseas eliminar la categoría{' '}
            <strong>{category.name}</strong>?
          </p>
          <p className="text-sm text-neutral-600">
            Los productos asociados a esta categoría tendrán su categoría desvinculada (campo puesto en null).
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
              className="bg-error hover:bg-error/90"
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
