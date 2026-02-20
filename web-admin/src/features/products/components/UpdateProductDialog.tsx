'use client';

import { useState, useEffect } from 'react';
import { updateProductAction } from '../actions/products.action';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import { Product } from '../types/product.types';

interface UpdateProductDialogProps {
  open: boolean;
  onClose: () => void;
  product: Product;
}

export default function UpdateProductDialog({ open, onClose, product }: UpdateProductDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Populate form when dialog opens
  useEffect(() => {
    if (open) {
      setName(product.name);
      setDescription(product.description || '');
      setPrice(product.price.toString());
      setCategory(product.category || '');
      setImageUrl(product.imageUrl || '');
      setError(null);
    }
  }, [open, product]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const result = await updateProductAction({
        id: product.id,
        name,
        description: description || undefined,
        price: parseFloat(price),
        category: category || undefined,
        imageUrl: imageUrl || undefined,
      });

      if (!result.success) {
        setError(result.error || 'Error al actualizar producto');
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
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-foreground">Editar Producto</h2>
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

          <TextField
            label="Categoría"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Categoría"
          />

          <TextField
            label="URL de Imagen"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="URL de Imagen"
          />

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
