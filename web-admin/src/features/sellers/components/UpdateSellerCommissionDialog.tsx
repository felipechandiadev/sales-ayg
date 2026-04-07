"use client";

import { useEffect, useState } from 'react';
import Dialog from '@/shared/components/ui/Dialog/Dialog';
import Alert from '@/shared/components/ui/Alert/Alert';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import type { Seller } from '../types/seller.types';

interface UpdateSellerCommissionDialogProps {
  open: boolean;
  onClose: () => void;
  seller: Seller;
  onSubmit: (sellerId: string, data: { commissionType?: string; commissionPercentage?: number }) => Promise<void>;
}

const COMMISSION_TYPE_OPTIONS = [
  { id: 'SALES', label: 'Ventas' },
  { id: 'COLLECTION', label: 'Cobranza' },
];

export default function UpdateSellerCommissionDialog({
  open,
  onClose,
  seller,
  onSubmit,
}: UpdateSellerCommissionDialogProps) {
  const [commissionType, setCommissionType] = useState<string | number | null>(seller.commissionType || 'SALES');
  const [commission, setCommission] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setCommissionType(seller.commissionType || 'SALES');
    setCommission(String(seller.commissionPercentage ?? 0));
    setError(null);
    setIsLoading(false);
  }, [open, seller.commissionPercentage, seller.commissionType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    console.log('[UpdateSellerCommissionDialog] handleSubmit - Iniciando...');
    console.log('[UpdateSellerCommissionDialog] seller.id:', seller.id);
    console.log('[UpdateSellerCommissionDialog] commissionType (antes):', commissionType);
    console.log('[UpdateSellerCommissionDialog] commission (antes):', commission);

    const normalized = commission.replace(',', '.').trim();
    const parsed = Number(normalized);

    console.log('[UpdateSellerCommissionDialog] normalized:', normalized);
    console.log('[UpdateSellerCommissionDialog] parsed:', parsed);

    if (Number.isNaN(parsed)) {
      console.error('[UpdateSellerCommissionDialog] Error: comisión no es un número válido');
      setError('La comisión debe ser un número válido.');
      return;
    }

    if (parsed < 0 || parsed > 100) {
      console.error('[UpdateSellerCommissionDialog] Error: comisión fuera de rango');
      setError('La comisión debe estar entre 0 y 100.');
      return;
    }

    if (!commissionType) {
      console.error('[UpdateSellerCommissionDialog] Error: tipo de comisión no seleccionado');
      setError('Debes seleccionar un tipo de comisión.');
      return;
    }

    setIsLoading(true);

    const submitData = {
      commissionType: String(commissionType),
      commissionPercentage: Number(parsed.toFixed(2)),
    };
    
    console.log('[UpdateSellerCommissionDialog] Enviando datos:', submitData);

    try {
      console.log('[UpdateSellerCommissionDialog] Llamando onSubmit...');
      await onSubmit(seller.id, submitData);
      console.log('[UpdateSellerCommissionDialog] onSubmit completado exitosamente');
      onClose();
    } catch (submitError) {
      console.error('[UpdateSellerCommissionDialog] Error en onSubmit:', submitError);
      setError(submitError instanceof Error ? submitError.message : 'No se pudo actualizar la comisión.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Editar comisión"
      size="sm"
      hideActions
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Tipo de comisión"
          value={commissionType}
          onChange={(id) => setCommissionType(id)}
          options={COMMISSION_TYPE_OPTIONS}
          required
        />

        <TextField
          label="Comisión (%)"
          value={commission}
          onChange={(e) => setCommission(e.target.value)}
          type="number"
          min={0}
          max={100}
          step="0.01"
          required
        />

        {error && <Alert variant="error">{error}</Alert>}

        <div className="flex items-center justify-between pt-2">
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
            loading={isLoading}
            disabled={isLoading}
          >
            Guardar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
