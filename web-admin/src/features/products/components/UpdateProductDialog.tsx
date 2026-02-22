'use client';

import { useState, useEffect } from 'react';
import { updateProductAction } from '../actions/products.action';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import MultimediaUploader from '@/shared/components/ui/FileUploader/MultimediaUploader';
import { Product, UpdateProductDTO } from '../types/product.types';
import { Category } from '@/features/categories/types/category.types';
import { Unit } from '@/features/units/types/unit.types';

interface UpdateProductDialogProps {
  open: boolean;
  onClose: () => void;
  product: Product;
  categories?: Category[];
  units?: Unit[];
}

export default function UpdateProductDialog({ open, onClose, product, categories = [], units = [] }: UpdateProductDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [unitId, setUnitId] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setName('');
      setDescription('');
      setPrice('');
      setCategory('');
      setUnitId('');
      setImageFile(null);
      setError(null);
      setIsLoading(false);
    }
  }, [open]);

  // Populate form when dialog opens
  useEffect(() => {
    if (open) {
      setName(product.name);
      setDescription(product.description || '');
      setPrice(product.price.toString());
      setCategory(product.category || '');
      setUnitId(product.unitId || '');
      setImageFile(null);
      setError(null);
    }
  }, [open, product]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!unitId || !uuidRegex.test(unitId)) {
      setError('Por favor selecciona una unidad de medida válida');
      setIsLoading(false);
      return;
    }

    try {
      const data: UpdateProductDTO = {
        id: product.id,
        name,
        description: description || undefined,
        price: parseFloat(price),
        category: category || undefined,
        unitId: unitId || undefined,
      };

      const result = await updateProductAction(data, imageFile || undefined);

      if (!result.success) {
        setError(result.error || 'Error al actualizar producto');
        return;
      }

      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-foreground">Editar Producto</h2>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">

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
            type="currency"
            currencySymbol="$"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Precio"
          />

          <Select
            label="Unidad de Medida"
            required
            value={unitId || null}
            onChange={(v) => setUnitId(v ? String(v) : '')}
            options={units.map((u) => ({ id: u.id, label: `${u.name} (${u.symbol})` }))}
            placeholder="Seleccionar unidad"
          />

          <Select
            label="Categoría"
            value={category || null}
            onChange={(v) => setCategory(v ? String(v) : '')}
            options={categories.map((cat) => ({ id: cat.id, label: cat.name }))}
            placeholder="Seleccionar categoría"
            allowClear={true}
          />

          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">
              Imagen del Producto
            </label>
            {product.imageUrl && !imageFile && (
              <div className="w-full h-32 mb-2">
                <img
                  src={product.imageUrl}
                  alt="Producto"
                  className="w-full h-full object-cover rounded"
                />
              </div>
            )}
            <MultimediaUploader
              uploadPath="products"
              onChange={(files) => setImageFile(files[0] || null)}
              variant="banner"
              accept="image/*"
              maxFiles={1}
            />
          </div>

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
