'use client';

import { useState } from 'react';
import { deleteCategoryAction } from '../actions/categories.action';
import { DeleteDialog } from '@felipechandiadev/ui';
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

  return (
    <DeleteDialog
      open={open}
      onClose={onClose}
      onConfirm={handleDelete}
      title="Confirmar Eliminación"
      message={
        <>
          ¿Estás seguro de que deseas eliminar la categoría <strong>{category.name}</strong>? Los productos
          asociados a esta categoría tendrán su categoría desvinculada (campo puesto en null). Esta acción no se
          puede deshacer.
        </>
      }
      isSubmitting={isLoading}
      errors={error ? [error] : []}
    />
  );
}
