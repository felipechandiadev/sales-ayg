'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import type { CompanyBankAccount, CreateCompanyBankAccountDTO } from '../types/company-accounts.types';
import { Button } from '@/shared/components/ui/Button/Button';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';

interface CompanyAccountFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateCompanyBankAccountDTO) => Promise<void>;
  account?: CompanyBankAccount;
  isPending?: boolean;
}

const ACCOUNT_TYPES = [
  { id: 'Cuenta Corriente', label: 'Cuenta Corriente' },
  { id: 'Cuenta de Ahorro', label: 'Cuenta de Ahorro' },
  { id: 'Cuenta de Inversión', label: 'Cuenta de Inversión' },
];

const CURRENCIES = [
  { id: 'CLP', label: 'CLP (Pesos)' },
  { id: 'UF', label: 'UF (Unidad de Fomento)' },
  { id: 'USD', label: 'USD (Dólares)' },
  { id: 'EUR', label: 'EUR (Euros)' },
];

export function CompanyAccountFormDialog({
  isOpen,
  onClose,
  onSubmit,
  account,
  isPending = false,
}: CompanyAccountFormDialogProps) {
  const [formData, setFormData] = useState<CreateCompanyBankAccountDTO>({
    accountNumber: account?.accountNumber || '',
    bankName: account?.bankName || '',
    accountHolder: account?.accountHolder || '',
    accountType: account?.accountType || 'Cuenta Corriente',
    currency: account?.currency || 'CLP',
    notes: account?.notes || '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
    setFormData({
      accountNumber: '',
      bankName: '',
      accountHolder: '',
      accountType: 'Cuenta Corriente',
      currency: 'CLP',
      notes: '',
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-xl w-full shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-foreground">
            {account ? 'Editar Cuenta Bancaria' : 'Nueva Cuenta Bancaria'}
          </h2>
          <button
            onClick={onClose}
            disabled={isPending}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-muted" />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <TextField
            label="Número de Cuenta"
            placeholder="1234567890"
            value={formData.accountNumber}
            onChange={(e) =>
              setFormData({ ...formData, accountNumber: e.target.value })
            }
            required
          />

          <TextField
            label="Nombre del Banco"
            placeholder="Ej: Banco Chile"
            value={formData.bankName}
            onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
            required
          />

          <TextField
            label="Titular de la Cuenta"
            placeholder="Nombre del titular"
            value={formData.accountHolder}
            onChange={(e) =>
              setFormData({ ...formData, accountHolder: e.target.value })
            }
            required
          />

          <Select
            label="Tipo de Cuenta"
            value={formData.accountType}
            onChange={(value) =>
              setFormData({
                ...formData,
                accountType: value as 'Cuenta Corriente' | 'Cuenta de Ahorro' | 'Cuenta de Inversión',
              })
            }
            options={ACCOUNT_TYPES}
          />

          <Select
            label="Moneda"
            value={formData.currency}
            onChange={(value) =>
              setFormData({
                ...formData,
                currency: value as 'UF' | 'CLP' | 'USD' | 'EUR',
              })
            }
            options={CURRENCIES}
          />

          <TextField
            label="Notas (Opcional)"
            placeholder="Información adicional..."
            value={formData.notes || ''}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            type="textarea"
            rows={3}
          />

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4">
            <Button
              variant="outlined"
              onClick={onClose}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-secondary hover:bg-secondary/90"
            >
              {isPending ? 'Guardando...' : account ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
