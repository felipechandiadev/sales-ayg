'use client';

import { useState, useEffect } from 'react';
import { createCategoryAction } from '../actions/categories.action';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import { Category } from '../types/category.types';

interface CreateCategoryDialogProps {
  open: boolean;
  onClose: () => void;
  allCategories: Category[];
}

export default function CreateCategoryDialog({
  open,
  onClose,
  allCategories,
}: CreateCategoryDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const resetForm = () => {
    setName('');
    setDescription('');
    setParentId('');
    setError(null);
    setIsLoading(false);
  };

  // clear state when dialog is closed
  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const result = await createCategoryAction({
        name,
        description: description || undefined,
        parentId: parentId || undefined,
        isActive: true,
      });

      if (!result.success) {
        setError(result.error || 'Error al crear categoría');
        return;
      }

      // Reset form and close
      setName('');
      setDescription('');
      setParentId('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsLoading(false);
    }
  };

  if (!open) return null;

  // Filter to avoid self-reference
  const parentOptions = allCategories.map((cat) => ({
    id: cat.id,
    label: cat.name,
  }));

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-foreground">Crear Categoría</h2>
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
              {isLoading ? 'Creando...' : 'Crear'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
