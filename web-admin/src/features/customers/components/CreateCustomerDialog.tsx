'use client';

import { useState, useEffect } from 'react';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import Alert from '@/shared/components/ui/Alert/Alert';

interface CreateCustomerDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (row: any) => void;
}

export default function CreateCustomerDialog({ open, onClose, onCreated }: CreateCustomerDialogProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [balance, setBalance] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const resetForm = () => {
    setFirstName('');
    setLastName('');
    setDocumentNumber('');
    setBalance('0');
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
    try {
      const result = await fetch('/api/placeholder', { method: 'POST' }); // placeholder
      // in reality call createCustomer action on server
      // const newRow = await createCustomer({ firstName, lastName, documentNumber, initialBalance: parseFloat(balance) });
      const newRow = { id: Date.now().toString(), firstName, lastName, documentNumber, currentBalance: parseFloat(balance) };
      onCreated?.(newRow);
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
          <h2 className="text-lg font-bold text-foreground">Crear Cliente</h2>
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
            label="Saldo inicial"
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
              {isLoading ? 'Guardando...' : 'Crear'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
