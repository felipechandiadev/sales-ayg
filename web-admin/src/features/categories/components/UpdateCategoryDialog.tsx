'use client';

import { useState, useEffect } from 'react';
import { updateCategoryAction } from '../actions/categories.action';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import { Category } from '../types/category.types';

interface UpdateCategoryDialogProps {
  open: boolean;
  onClose: () => void;
  category: Category;
  allCategories: Category[];
}

export default function UpdateCategoryDialog({
  open,
  onClose,
  category,
  allCategories,
}: UpdateCategoryDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // clear state after close
  useEffect(() => {
    if (!open) {
      setName('');
      setDescription('');
      setParentId('');
      setIsActive(true);
      setError(null);
      setIsLoading(false);
    }
  }, [open]);

  // Populate form when dialog opens
  useEffect(() => {
    if (open) {
      setName(category.name);
      setDescription(category.description || '');
      setParentId(category.parentId || '');
      setIsActive(category.isActive);
      setError(null);
    }
  }, [open, category]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      // Prevent category from being its own parent
      if (parentId === category.id) {
        setError('Una categoría no puede ser padre de sí misma');
        setIsLoading(false);
        return;
      }

      const result = await updateCategoryAction({
        id: category.id,
        name,
        description: description || undefined,
        parentId: parentId || undefined,
        isActive,
      });

      if (!result.success) {
        setError(result.error || 'Error al actualizar categoría');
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

  // Filter parent options to exclude current category
  const parentOptions = allCategories
    .filter((cat) => cat.id !== category.id)
    .map((cat) => ({
      id: cat.id,
      label: cat.name,
    }));

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-foreground">Editar Categoría</h2>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">

          <TextField
            label="Nombre de la Categoría"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre de la Categoría"
          />

          <TextField
            label="Descripción"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción"
            rows={3}
          />

          <Select
            label="Categoría Padre"
            value={parentId || null}
            onChange={(value) => setParentId(value ? String(value) : '')}
            options={parentOptions}
            placeholder="Seleccionar categoría padre"
            allowClear={true}
          />

          {error && (
            <Alert variant="error">
              {error}
            </Alert>
          )}
          <div className="flex gap-3 pt-4 justify-between">
            <Button
              type="button"
              variant="outlined"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isLoading}
            >
              {isLoading ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
