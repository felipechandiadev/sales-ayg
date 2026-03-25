"use client";

import { useEffect, useState } from 'react';
import Dialog from '@/shared/components/ui/Dialog/Dialog';
import Alert from '@/shared/components/ui/Alert/Alert';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import { Button } from '@/shared/components/ui/Button/Button';
import type { CreatePaymentDTO } from '../types/payment.types';

interface CreatePaymentDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: CreatePaymentDTO) => Promise<void>;
}

function toDateInputValue(date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function CreatePaymentDialog({ open, onClose, onSubmit }: CreatePaymentDialogProps) {
  const [supplier, setSupplier] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(toDateInputValue());
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setSupplier('');
    setAmount('');
    setPaymentDate(toDateInputValue());
    setError(null);
    setIsLoading(false);
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanSupplier = supplier.trim();
    const parsedAmount = Number(amount.replace(',', '.'));

    if (!cleanSupplier) {
      setError('El proveedor es obligatorio.');
      return;
    }

    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('El monto debe ser mayor a 0.');
      return;
    }

    if (!paymentDate) {
      setError('La fecha de pago es obligatoria.');
      return;
    }

    setIsLoading(true);

    try {
      await onSubmit({
        supplier: cleanSupplier,
        amount: Number(parsedAmount.toFixed(2)),
        paymentDate: `${paymentDate}T00:00:00.000Z`,
      });
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'No se pudo crear el pago.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Registrar pago"
      size="sm"
      hideActions
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Proveedor"
          value={supplier}
          onChange={(e) => setSupplier(e.target.value)}
          required
        />

        <TextField
          label="Monto"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          type="number"
          min={0}
          step="0.01"
          required
        />

        <TextField
          label="Fecha de pago"
          value={paymentDate}
          onChange={(e) => setPaymentDate(e.target.value)}
          type="date"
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
