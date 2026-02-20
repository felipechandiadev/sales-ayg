'use client';

import { useState } from 'react';
import { deleteUnitAction } from '../actions/units.action';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import { Unit } from '../types/unit.types';

interface DeleteUnitDialogProps {
  open: boolean;
  onClose: () => void;
  unit: Unit;
}

export default function DeleteUnitDialog({ open, onClose, unit }: DeleteUnitDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async () => {
    setError(null);
    setIsLoading(true);

    try {
      const result = await deleteUnitAction(unit.id);

      if (!result.success) {
        setError(result.error || 'Error al eliminar unidad');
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
      <div className="bg-white rounded-lg shadow-xl max-w-sm w-full mx-4">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-foreground">Eliminar Unidad</h2>
        </div>

        <div className="px-6 py-4 space-y-4">
          {error && (
            <Alert variant="error">
              {error}
            </Alert>
          )}

          <p className="text-neutral-700">
            ¿Estás seguro de que deseas eliminar la unidad <strong>{unit.name}</strong>? Esta acción no se puede deshacer.
          </p>

          <div className="flex gap-3 justify-between pt-4">
            <Button
              type="button"
              variant="outlined"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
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
