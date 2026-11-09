'use client';

import { useState } from 'react';
import { Badge } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import { Switch } from '@felipechandiadev/ui';
import DeleteUnitDialog from './DeleteUnitDialog';
import EditUnitDialog from './EditUnitDialog';
import { Unit } from '../types/unit.types';

interface UnitCardProps {
  unit: Unit;
  allUnits?: Unit[];
  onEdit?: () => void;
  onDelete?: () => void;
  onToggleActive?: (checked: boolean) => void;
  pending?: boolean;
  dataTestId?: string;
}

const DIMENSION_LABELS = {
  MASS: 'Peso',
  VOLUME: 'Volumen',
  COUNT: 'Cantidad',
};

export default function UnitCard({
  unit,
  allUnits = [],
  onEdit,
  onDelete,
  onToggleActive,
  pending = false,
  dataTestId,
}: UnitCardProps) {
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);

  // derived values
  const dimensionLabel = DIMENSION_LABELS[unit.dimension as keyof typeof DIMENSION_LABELS] || unit.dimension;
  let baseUnit = allUnits.find((u) => u.id === unit.baseUnitId);
  // if server search filtered out base unit, maybe API returned name properties
  if (!baseUnit && (unit as any).baseUnitName) {
    baseUnit = { id: unit.baseUnitId || '', name: (unit as any).baseUnitName, symbol: (unit as any).baseUnitSymbol || '', dimension: unit.dimension, conversionFactor: 1, allowDecimals: false, isBase: false, active: true, createdAt: '', updatedAt: '' } as Unit;
  }
  const derivedCount = allUnits.filter((u) => u.baseUnitId === unit.id).length;
  const conversionInfo = unit.baseUnitId
    ? `1 ${unit.symbol} = ${unit.conversionFactor} ${baseUnit?.symbol || ''}`
    : `Factor de conversión: ${unit.conversionFactor}`;

  return (
    <>
      <div
        className="bg-white border border-neutral-200 rounded-lg p-2 shadow-sm flex flex-col justify-between h-full"
        data-test-id={dataTestId}
      >
        {/* main content area grows to push footer down */}
        <div className="flex-grow">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold text-neutral-900">{unit.name}</h3>
                <Badge variant="primary-outlined">{unit.symbol}</Badge>
                <Badge variant={unit.isBase ? 'info' : 'secondary-outlined'}>
                  {unit.isBase ? 'Base' : 'Derivada'}
                </Badge>
                <Badge variant="secondary-outlined">{dimensionLabel}</Badge>
                <Badge
                  variant={unit.allowDecimals ? 'success-outlined' : 'warning-outlined'}
                >
                  {unit.allowDecimals ? 'Decimales permitidos' : 'Solo enteros'}
                </Badge>
              </div>
              <p className="mt-2 text-sm text-neutral-600">{conversionInfo}</p>
              {!unit.isBase && (
                <p className="mt-1 text-xs text-neutral-500">
                  {baseUnit
                    ? `Unidad base: ${baseUnit.name}${baseUnit.symbol ? ` (${baseUnit.symbol})` : ''}`
                    : 'Sin unidad base asignada'}
                </p>
              )}
              {unit.isBase && (
                <p className="mt-1 text-xs text-neutral-500">
                  Derivadas activas: {derivedCount}
                </p>
              )}
            </div>
            <div className="flex gap-1">
              <IconButton
                icon="Pencil"
                variant="basicSecondary"
                size="sm"
                onClick={onEdit ? onEdit : () => setOpenEditDialog(true)}
                aria-label="Editar unidad"
                data-test-id={`unit-card-edit-${unit.id}`}
              />
              <IconButton
                icon="Trash2"
                variant="basicSecondary"
                size="sm"
                onClick={onDelete ? onDelete : () => setOpenDeleteDialog(true)}
                aria-label="Eliminar unidad"
                data-test-id={`unit-card-delete-${unit.id}`}
              />
            </div>
          </div>
        </div>

        {/* footer always at bottom */}
        <div className="mt-4 pt-4 border-t border-neutral-100 flex items-center justify-between">
          <Badge variant={unit.active ? 'success' : 'secondary'}>
            {unit.active ? 'Activa' : 'Inactiva'}
          </Badge>
          <Switch
            label="Unidad activa"
            checked={unit.active}
            onChange={(checked) => onToggleActive?.(checked)}
            disabled={pending}
            data-test-id={`unit-card-toggle-${unit.id}`}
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
        allUnits={allUnits}
      />
    </>
  );
}
