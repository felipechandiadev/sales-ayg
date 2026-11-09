'use client';

import { useState } from 'react';
import { deleteUnitAction } from '../actions/units.action';
import { DeleteDialog } from '@felipechandiadev/ui';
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

  return (
    <DeleteDialog
      open={open}
      onClose={onClose}
      onConfirm={handleDelete}
      title="Eliminar Unidad"
      message={
        <>
          ¿Estás seguro de que deseas eliminar la unidad <strong>{unit.name}</strong>? Esta acción no se puede deshacer.
        </>
      }
      isSubmitting={isLoading}
      errors={error ? [error] : []}
    />
  );
}
