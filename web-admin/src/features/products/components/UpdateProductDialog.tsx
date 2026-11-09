'use client';

import { useState, useEffect } from 'react';
import { updateProductAction } from '../actions/products.action';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import MultimediaUpdater from '@/shared/components/ui/FileUploader/MultimediaUpdater';
import { Product, UpdateProductDTO } from '../types/product.types';
import { Category } from '@/features/categories/types/category.types';
import { Unit } from '@/features/units/types/unit.types';
import { useProductImages } from '../hooks/useProductImages';
import { logger } from '@/shared/utils/logger';

interface UpdateProductDialogProps {
  open: boolean;
  onClose: () => void;
  product: Product;
  categories?: Category[];
  units?: Unit[];
  onUpdated?: (prod: Product) => void;
  onImageUpdated?: () => void;
}

export default function UpdateProductDialog({ open, onClose, product, categories = [], units = [], onUpdated, onImageUpdated }: UpdateProductDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [unitId, setUnitId] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { primaryImageUrl, refetch } = useProductImages(product.id);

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
      // product.category may be id or object
      if (typeof product.category === 'object' && product.category !== null) {
        setCategory((product.category as { id: string; name: string }).id);
      } else {
        setCategory((product.category as string) || '');
      }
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
      // build payload explicitly so we can send empty values when the user
      // wants to clear a field.  the backend will convert '' into null.
      const data: UpdateProductDTO = {
        id: product.id,
        name,
        // always include description (even empty) so user can clear it
        description: description,
        price: parseFloat(price),
        // when category is cleared we store '' instead of undefined so that
        // the interceptor sees the key; backend treats '' as null and
        // removes the relation.
        categoryId: category === '' ? '' : category,
        unitId: unitId || undefined, // unit can't be removed
      };

      logger.debug('UpdateProductDialog submitting data', data, imageFile);
      const result = await updateProductAction(data, imageFile || undefined);
      logger.debug('UpdateProductDialog result', result);
      // also log the updated product reference for clarity
      if (result.data) {
        logger.debug('Updated product from API', JSON.stringify(result.data));
      }

      if (!result.success) {
        setError(result.error || 'Error al actualizar producto');
        return;
      }

      // Refetch images if image was changed
      if (imageFile) {
        logger.debug('Image was updated, refetching...');
        await refetch();
        onImageUpdated?.();
      }

      // notify parent list of updated product
      if (result.data) {
        onUpdated?.(result.data);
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
            <MultimediaUpdater
              currentUrl={primaryImageUrl || ''}
              currentType={primaryImageUrl ? 'image' : undefined}
              onFileChange={(file) => setImageFile(file || null)}
              buttonText="Cambiar imagen"
              variant="banner"
              acceptedTypes={[ 'image/*' ]}
              maxSize={10}
              allowDragDrop={true}
              previewSize="lg"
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
