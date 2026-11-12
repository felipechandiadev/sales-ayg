'use client';

import { useState, useEffect } from 'react';
import { TextField } from '@felipechandiadev/ui';
import { Button, Dialog } from '@felipechandiadev/ui';
import { Alert } from '@felipechandiadev/ui';
import { Customer } from '../types/customer.types';
import { updateCustomer } from '../actions/customers.action';

interface UpdateCustomerDialogProps {
  open: boolean;
  onClose: () => void;
  customer: Customer;
  onUpdated?: (row: Customer) => void;
}

const customerName = (customer: Customer): string =>
  customer.person?.businessName ||
  `${customer.person?.firstName || ''} ${customer.person?.lastName || ''}`.trim() ||
  'Cliente';

/**
 * Edits the credit terms of a customer (credit limit and payment term).
 * The balance is derived from sales and payments, so it is not editable here,
 * and personal data is not editable through the customers API.
 */
export default function UpdateCustomerDialog({ open, onClose, customer, onUpdated }: UpdateCustomerDialogProps) {
  const [creditLimit, setCreditLimit] = useState('0');
  const [paymentTermsDays, setPaymentTermsDays] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open && customer) {
      setCreditLimit(String(customer.creditLimit ?? 0));
      setPaymentTermsDays(String(customer.paymentTermsDays ?? 0));
      setError(null);
      setIsLoading(false);
    }
  }, [open, customer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer.id) return;

    const limit = Number(creditLimit);
    const days = Number(paymentTermsDays);
    if (!Number.isFinite(limit) || limit < 0) {
      setError('El límite de crédito debe ser un número mayor o igual a 0');
      return;
    }
    if (!Number.isInteger(days) || days < 0) {
      setError('El plazo de pago debe ser un número entero de días');
      return;
    }

    setError(null);
    setIsLoading(true);
    try {
      await updateCustomer(customer.id, { creditLimit: limit, paymentTermsDays: days });
      onUpdated?.({ ...customer, creditLimit: limit, paymentTermsDays: days });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Editar condiciones de crédito" size="xs" hideActions>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-neutral-600">{customerName(customer)}</p>

        <TextField
          label="Límite de crédito"
          type="currency"
          value={creditLimit}
          onChange={(e) => setCreditLimit(e.target.value)}
        />
        <TextField
          label="Plazo de pago (días)"
          type="number"
          value={paymentTermsDays}
          onChange={(e) => setPaymentTermsDays(e.target.value)}
        />

        {error && <Alert variant="error">{error}</Alert>}

        <div className="flex gap-3 pt-4 justify-between">
          <Button type="button" variant="outlined" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? 'Guardando...' : 'Guardar'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
