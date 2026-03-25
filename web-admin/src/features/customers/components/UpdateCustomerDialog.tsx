'use client';

import { useState, useEffect } from 'react';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';
import { Customer } from '../types/customer.types';

interface UpdateCustomerDialogProps {
  open: boolean;
  onClose: () => void;
  customer: Customer;
  onUpdated?: (row: Customer) => void;
}

export default function UpdateCustomerDialog({ open, onClose, customer, onUpdated }: UpdateCustomerDialogProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [balance, setBalance] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open && customer) {
      setFirstName(customer.person?.firstName || '');
      setLastName(customer.person?.lastName || '');
      setDocumentNumber(customer.person?.documentNumber || '');
      setBalance(String(customer.currentBalance || 0));
      setError(null);
    }
  }, [open, customer]);

  useEffect(() => {
    if (!open) {
      setFirstName('');
      setLastName('');
      setDocumentNumber('');
      setBalance('0');
      setError(null);
      setIsLoading(false);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      // const updated = await updateCustomer(customer.id, { firstName, lastName, documentNumber, currentBalance: parseFloat(balance) });
      const updated = { ...customer, firstName, lastName, documentNumber, currentBalance: parseFloat(balance) };
      onUpdated?.(updated as Customer);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    }
    setIsLoading(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-foreground">Editar Cliente</h2>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          <TextField
            label="Nombre"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
          />
          <TextField
            label="Apellido"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
          <TextField
            label="DNI"
            value={documentNumber}
            onChange={(e) => setDocumentNumber(e.target.value)}
          />
          <TextField
            label="Saldo"
            type="currency"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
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
      </div>
    </div>
  );
}
