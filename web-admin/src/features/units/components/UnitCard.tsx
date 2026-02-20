'use client';

import { useState } from 'react';
import Badge from '@/shared/components/ui/Badge/Badge';
import IconButton from '@/shared/components/ui/IconButton/IconButton';
import DeleteUnitDialog from './DeleteUnitDialog';
import EditUnitDialog from './EditUnitDialog';
import { Unit } from '../types/unit.types';

interface UnitCardProps {
  unit: Unit;
  dataTestId?: string;
}

const DIMENSION_LABELS = {
  MASS: 'Peso',
  VOLUME: 'Volumen',
  COUNT: 'Cantidad',
};

export default function UnitCard({ unit, dataTestId }: UnitCardProps) {
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);

  return (
    <>
      <div
        className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-200 border border-gray-200"
        data-test-id={dataTestId}
      >
        {/* Unit Symbol */}
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-2xl font-bold text-primary">{unit.symbol.toUpperCase()}</span>
          </div>
        </div>

        {/* Unit Name */}
        <div className="text-center mb-2">
          <h3 className="text-lg font-bold text-foreground">{unit.name}</h3>
          <Badge variant="primary-outlined" className="mt-1">
            {DIMENSION_LABELS[unit.dimension as keyof typeof DIMENSION_LABELS] || unit.dimension}
          </Badge>
        </div>

        {/* Unit Info */}
        <div className="space-y-2 mb-4 text-sm text-neutral-700">
          <div className="flex items-center justify-between">
            <span className="text-neutral-600">Factor:</span>
            <span className="font-medium">{unit.conversionFactor}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-600">Decimales:</span>
            <span className="font-medium">{unit.allowDecimals ? 'Sí' : 'No'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-neutral-600">Base:</span>
            <span className="font-medium">{unit.isBase ? 'Sí' : 'No'}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 justify-end pt-4 border-t border-gray-200">
          <IconButton
            icon="edit"
            variant="ghost"
            onClick={() => setOpenEditDialog(true)}
            title="Editar unidad"
          />
          <IconButton
            icon="delete"
            variant="ghost"
            onClick={() => setOpenDeleteDialog(true)}
            title="Eliminar unidad"
          />
        </div>
      </div>

      {/* Dialogs */}
      <DeleteUnitDialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        unit={unit}
      />
      <EditUnitDialog
        open={openEditDialog}
        onClose={() => setOpenEditDialog(false)}
        unit={unit}
      />
    </>
  );
}
