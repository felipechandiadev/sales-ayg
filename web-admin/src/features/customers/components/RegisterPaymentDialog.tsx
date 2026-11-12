'use client';

import { useEffect, useState } from 'react';
import { Alert, Button, Dialog, Select, TextField } from '@felipechandiadev/ui';
import type { CustomerPendingCommitment } from '../types/customer-summary.types';
import {
  registerCustomerPaymentAction,
  type CustomerPaymentMethod,
} from '../actions/registerCustomerPayment.action';
import { formatClp, formatShortDate } from '../utils/customer-format';

interface RegisterPaymentDialogProps {
  open: boolean;
  onClose: () => void;
  customerId: string;
  commitment: CustomerPendingCommitment | null;
  onRegistered: () => void;
}

const METHODS: Array<{ id: CustomerPaymentMethod; label: string }> = [
  { id: 'TRANSFER', label: 'Transferencia' },
  { id: 'CASH', label: 'Efectivo' },
  { id: 'CHECK', label: 'Cheque' },
  { id: 'DEBIT', label: 'Débito' },
];

/** The backend accepts up to 10% over the commitment. */
const TOLERANCE = 0.1;

export function RegisterPaymentDialog({
  open,
  onClose,
  customerId,
  commitment,
  onRegistered,
}: RegisterPaymentDialogProps) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<CustomerPaymentMethod>('TRANSFER');
  const [reference, setReference] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open && commitment) {
      setAmount(String(commitment.amount));
      setMethod('TRANSFER');
      setReference('');
      setError(null);
      setIsLoading(false);
    }
  }, [open, commitment]);

  if (!commitment) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    const max = Math.floor(commitment.amount * (1 + TOLERANCE));

    if (!Number.isFinite(value) || value <= 0) {
      setError('Ingresa un monto mayor a 0');
      return;
    }
    if (value > max) {
      setError(`El monto no puede superar ${formatClp(max)} (compromiso más 10%)`);
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      await registerCustomerPaymentAction({
        debtCommitmentId: commitment.id,
        customerId,
        amount: value,
        paymentMethod: method,
        reference,
      });
      onRegistered();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el pago');
    } finally {
      setIsLoading(false);
    }
  };

  const isPartial = Number(amount) > 0 && Number(amount) < commitment.amount;

  return (
    <Dialog open={open} onClose={onClose} title="Registrar pago" size="xs" hideActions>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-lg bg-neutral-50 p-3 text-sm text-neutral-700">
          <p>
            Compromiso de <strong>{formatClp(commitment.amount)}</strong>
            {commitment.saleFolio ? ` · venta ${commitment.saleFolio}` : ''}
          </p>
          <p className="text-xs text-neutral-500">Vence el {formatShortDate(commitment.dueDate)}</p>
        </div>

        <TextField label="Monto pagado" type="currency" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <Select
          label="Medio de pago"
          value={method}
          onChange={(value) => setMethod(value as CustomerPaymentMethod)}
          options={METHODS}
        />
        <TextField
          label="Referencia (opcional)"
          placeholder="N° de transferencia o de cheque"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />

        {isPartial && (
          <Alert variant="warning">
            Pago parcial: quedará un nuevo compromiso por {formatClp(commitment.amount - Number(amount))} con el mismo
            vencimiento.
          </Alert>
        )}
        {error && <Alert variant="error">{error}</Alert>}

        <div className="flex gap-3 pt-2 justify-between">
          <Button type="button" variant="outlined" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? 'Registrando...' : 'Registrar pago'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
