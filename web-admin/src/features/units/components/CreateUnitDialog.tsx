'use client';

import { useState, useEffect } from 'react';
import { createUnitAction } from '../actions/units.action';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button, Alert, Dialog } from '@felipechandiadev/ui';
import type { CreateUnitDTO, Unit } from '../types/unit.types';

interface CreateUnitDialogProps {
  open: boolean;
  onClose: () => void;
  allUnits: Unit[];
}

const DIMENSION_OPTIONS = [
  { id: 'MASS', label: 'Peso (Kg, g, t)' },
  { id: 'VOLUME', label: 'Volumen (l, ml)' },
  { id: 'COUNT', label: 'Cantidad (unidades, docenas)' },
];

export default function CreateUnitDialog({ open, onClose, allUnits }: CreateUnitDialogProps) {
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [dimension, setDimension] = useState('');
  const [conversionFactor, setConversionFactor] = useState('1');
  const [allowDecimals, setAllowDecimals] = useState(true);
  const [isBase, setIsBase] = useState(false);
  const [baseUnitId, setBaseUnitId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const resetForm = () => {
    setName('');
    setSymbol('');
    setDimension('');
    setConversionFactor('1');
    setAllowDecimals(true);
    setIsBase(false);
    setBaseUnitId('');
    setError(null);
    setIsLoading(false);
  };

  useEffect(() => {
    if (!open) resetForm();
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    if (!dimension) {
      setError('Por favor selecciona una dimensión');
      setIsLoading(false);
      return;
    }

    try {
      const result = await createUnitAction({
        name,
        symbol,
        dimension: dimension as 'MASS' | 'VOLUME' | 'COUNT',
        conversionFactor: parseFloat(conversionFactor),
        allowDecimals,
        isBase,
        baseUnitId: isBase ? undefined : baseUnitId || undefined,
      } as CreateUnitDTO);

      if (!result.success) {
        setError(result.error || 'Error al crear unidad');
        return;
      }

      // Reset form and close
      setName('');
      setSymbol('');
      setDimension('');
      setConversionFactor('1');
      setAllowDecimals(true);
      setIsBase(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Crear Unidad" size="xs" hideActions>
        <form onSubmit={handleSubmit} className="space-y-4">

          <TextField
            label="Nombre"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Kilogramo"
          />

          <TextField
            label="Símbolo"
            required
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            placeholder="Ej: kg"
          />

          <Select
            label="Dimensión"
            required
            value={dimension || null}
            onChange={(value) => setDimension(value ? String(value) : '')}
            options={DIMENSION_OPTIONS}
            placeholder="Seleccionar dimensión"
          />

          <TextField
            label="Factor de Conversión"
            required
            type="number"
            value={conversionFactor}
            onChange={(e) => setConversionFactor(e.target.value)}
            placeholder="1"
            min="0"
            step="0.001"
          />

          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={allowDecimals}
                onChange={(e) => setAllowDecimals(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300"
              />
              <span className="text-sm font-medium text-foreground">Permite decimales</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isBase}
                onChange={(e) => {
                  setIsBase(e.target.checked);
                  if (e.target.checked) setBaseUnitId('');
                }}
                className="w-4 h-4 rounded border-gray-300"
              />
              <span className="text-sm font-medium text-foreground">Unidad base</span>
            </label>

            {!isBase && (
              <Select
                label="Unidad Base"
                value={baseUnitId || null}
                onChange={(v) => setBaseUnitId(v ? String(v) : '')}
                options={allUnits.map((u) => ({ id: u.id, label: u.name }))}
                placeholder="Seleccionar unidad base"
                allowClear={true}
              />
            )}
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
              {isLoading ? 'Creando...' : 'Crear'}
            </Button>
          </div>
        </form>
    </Dialog>
  );
}
