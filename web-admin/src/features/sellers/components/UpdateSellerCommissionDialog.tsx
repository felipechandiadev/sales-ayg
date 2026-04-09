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
  onSubmit: (sellerId: string, data: { commissionType?: 'SALES' | 'COLLECTION'; commissionPercentage?: number }) => Promise<void>;
}

const COMMISSION_TYPE_OPTIONS = [
  { id: 'SALES', label: 'Ventas' },
  { id: 'COLLECTION', label: 'Cobranza' },
];

/** Returns true if the seller already changed their commission TYPE this calendar month */
function hasTypeChangeThisMonth(seller: Seller): boolean {
  const now = new Date();
  return (seller.commissionHistory || []).some((entry) => {
    if (!entry.oldCommissionType || !entry.newCommissionType) return false;
    if (entry.oldCommissionType === entry.newCommissionType) return false;
    const entryDate = new Date(entry.date);
    return (
      entryDate.getFullYear() === now.getFullYear() &&
      entryDate.getMonth() === now.getMonth()
    );
  });
}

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

  const typeChangeLocked = hasTypeChangeThisMonth(seller);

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

    const normalized = commission.replace(',', '.').trim();
    const parsed = Number(normalized);

    if (Number.isNaN(parsed)) {
      setError('La comisión debe ser un número válido.');
      return;
    }

    if (parsed < 0 || parsed > 100) {
      setError('La comisión debe estar entre 0 y 100.');
      return;
    }

    if (!commissionType) {
      setError('Debes seleccionar un tipo de comisión.');
      return;
    }

    // Guard: type change already done this month
    const type = commissionType as 'SALES' | 'COLLECTION';
    if (typeChangeLocked && type !== seller.commissionType) {
      setError('El tipo de comisión ya fue modificado este mes. Solo puedes actualizar el porcentaje.');
      return;
    }

    setIsLoading(true);

    try {
      await onSubmit(seller.id, {
        commissionType: type,
        commissionPercentage: Number(parsed.toFixed(2)),
      });
      onClose();
    } catch (submitError) {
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
        {typeChangeLocked && (
          <Alert variant="warning">
            El tipo de comisión ya fue modificado este mes. Solo puedes actualizar el porcentaje hasta el próximo mes.
          </Alert>
        )}

        <Select
          label="Tipo de comisión"
          value={commissionType}
          onChange={(id) => setCommissionType(id)}
          options={COMMISSION_TYPE_OPTIONS}
          required
          disabled={typeChangeLocked}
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
