'use client';

import { useState, useRef } from 'react';
import { createProductAction } from '../actions/products.action';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import { Category } from '@/features/categories/types/category.types';
import { Unit } from '@/features/units/types/unit.types';

interface CreateProductDialogProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  units: Unit[];
}

export default function CreateProductDialog({ open, onClose, categories, units }: CreateProductDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [unitId, setUnitId] = useState('');
  const [category, setCategory] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Por favor selecciona una imagen válida');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('La imagen no debe exceder 5MB');
      return;
    }

    setImage(file);
    setError(null);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    if (!unitId) {
      setError('Por favor selecciona una unidad de medida');
      setIsLoading(false);
      return;
    }

    try {
      const result = await createProductAction(
        {
          name,
          description: description || undefined,
          price: parseFloat(price),
          unitId,
          categoryId: category || undefined,
        },
        image || undefined
      );

      if (!result.success) {
        setError(result.error || 'Error al crear producto');
        return;
      }

      // Reset form and close
      setName('');
      setDescription('');
      setPrice('');
      setUnitId('');
      setCategory('');
      setImage(null);
      setImagePreview('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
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
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-foreground">Crear Producto</h2>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {error && (
            <Alert variant="error">
              {error}
            </Alert>
          )}

          <TextField
            label="Nombre del Producto"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del Producto"
          />

          <TextField
            label="Descripción"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción"
            rows={3}
          />

          <TextField
            label="Precio"
            required
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Precio"
            min="0"
            step="0.01"
          />

          <Select
            label="Unidad de Medida"
            required
            value={unitId || null}
            onChange={(value) => setUnitId(value ? String(value) : '')}
            options={units.map((unit) => ({
              id: unit.id,
              label: `${unit.name} (${unit.symbol})`,
            }))}
            placeholder="Seleccionar unidad"
          />

          <Select
            label="Categoría"
            value={category || null}
            onChange={(value) => setCategory(value ? String(value) : '')}
            options={categories.map((cat) => ({
              id: cat.id,
              label: cat.name,
            }))}
            placeholder="Seleccionar categoría"
            allowClear={true}
          />

          {/* Image Upload Section */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">
              Imagen del Producto
            </label>
            
            {/* Image Preview */}
            {imagePreview && (
              <div className="relative w-full h-32 rounded-md overflow-hidden bg-gray-100 border border-border">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setImage(null);
                    setImagePreview('');
                    if (fileInputRef.current) {
                      fileInputRef.current.value = '';
                    }
                  }}
                  className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                >
                  ✕
                </button>
              </div>
            )}

            {/* File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              disabled={isLoading}
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded file:border-0
                file:text-sm file:font-semibold
                file:bg-primary file:text-white
                hover:file:bg-primary/90
                disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <p className="text-xs text-muted-foreground">
              {image ? `${image.name} (${(image.size / 1024).toFixed(2)}KB)` : 'Formato: JPG, PNG, WebP (Máx 5MB)'}
            </p>
          </div>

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
