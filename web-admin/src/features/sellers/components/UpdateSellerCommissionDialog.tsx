"use client";

import { useEffect, useState } from 'react';
import Dialog from '@/shared/components/ui/Dialog/Dialog';
import Alert from '@/shared/components/ui/Alert/Alert';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import { Button } from '@/shared/components/ui/Button/Button';
import type { Seller } from '../types/seller.types';

interface UpdateSellerCommissionDialogProps {
  open: boolean;
  onClose: () => void;
  seller: Seller;
  onSubmit: (sellerId: string, newCommission: number) => Promise<void>;
}

export default function UpdateSellerCommissionDialog({
  open,
  onClose,
  seller,
  onSubmit,
}: UpdateSellerCommissionDialogProps) {
  const [commission, setCommission] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setCommission(String(seller.commissionPercentage ?? 0));
    setError(null);
    setIsLoading(false);
  }, [open, seller.commissionPercentage]);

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

    setIsLoading(true);

    try {
      await onSubmit(seller.id, Number(parsed.toFixed(2)));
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
        <TextField
          label="Comisión (%)"
          value={commission}
          onChange={(e) => setCommission(e.target.value)}
          type="number"
          min={0}
          max={100}
          step="0.01"
          required
          autoFocus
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
