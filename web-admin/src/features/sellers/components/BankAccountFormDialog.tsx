'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import Dialog from '@/shared/components/ui/Dialog/Dialog';
import { TextField } from '@/shared/components/ui/TextField/TextField';
import Select from '@/shared/components/ui/Select/Select';
import { Button } from '@/shared/components/ui/Button/Button';
import type { BankAccount } from '../types/seller-detail.types';

interface BankAccountFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  account?: BankAccount;
  isPending?: boolean;
}

const ACCOUNT_TYPES = [
  { id: 'Cuenta Corriente', label: 'Cuenta Corriente' },
  { id: 'Cuenta de Ahorro', label: 'Cuenta de Ahorro' },
  { id: 'Cuenta de Inversión', label: 'Cuenta de Inversión' },
];

const BANKS = [
  { id: 'Banco Estado', label: 'Banco Estado' },
  { id: 'Banco Santander', label: 'Banco Santander' },
  { id: 'BancoIFE', label: 'BancoIFE' },
  { id: 'Banco Security', label: 'Banco Security' },
  { id: 'Banco Falabella', label: 'Banco Falabella' },
  { id: 'Scotiabank', label: 'Scotiabank' },
  { id: 'BBVA', label: 'BBVA' },
  { id: 'Otro', label: 'Otro' },
];

export function BankAccountFormDialog({
  isOpen,
  onClose,
  onSubmit,
  account,
  isPending = false,
}: BankAccountFormDialogProps) {
  const [formData, setFormData] = useState({
    bankName: account?.bankName || '',
    accountType: account?.accountType || '',
    accountNumber: account?.accountNumber || '',
    accountHolderName: account?.accountHolderName || '',
    isPrimary: account?.isPrimary || false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.bankName.trim()) newErrors.bankName = 'El banco es requerido';
    if (!formData.accountType.trim()) newErrors.accountType = 'El tipo de cuenta es requerido';
    if (!formData.accountNumber.trim()) newErrors.accountNumber = 'El número de cuenta es requerido';
    if (!formData.accountHolderName.trim()) newErrors.accountHolderName = 'El titular es requerido';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      await onSubmit(formData);
      setFormData({
        bankName: '',
        accountType: '',
        accountNumber: '',
        accountHolderName: '',
        isPrimary: false,
      });
      setErrors({});
    } catch (error) {
      console.error('Error submitting form:', error);
    }
  };

  const handleClose = () => {
    setFormData({
      bankName: account?.bankName || '',
      accountType: account?.accountType || '',
      accountNumber: account?.accountNumber || '',
      accountHolderName: account?.accountHolderName || '',
      isPrimary: account?.isPrimary || false,
    });
    setErrors({});
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      title={account ? 'Editar Cuenta Bancaria' : 'Agregar Cuenta Bancaria'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Banco
          </label>
          <Select
            options={BANKS}
            value={formData.bankName}
            onChange={(value) => {
              setFormData((prev) => ({ ...prev, bankName: String(value) }));
              if (errors.bankName) setErrors((prev) => ({ ...prev, bankName: '' }));
            }}
            placeholder="Selecciona un banco"
          />
          {errors.bankName && (
            <p className="text-xs text-red-600 mt-1">{errors.bankName}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Tipo de Cuenta
          </label>
          <Select
            options={ACCOUNT_TYPES}
            value={formData.accountType}
            onChange={(value) => {
              setFormData((prev) => ({ ...prev, accountType: String(value) }));
              if (errors.accountType) setErrors((prev) => ({ ...prev, accountType: '' }));
            }}
            placeholder="Selecciona el tipo de cuenta"
          />
          {errors.accountType && (
            <p className="text-xs text-red-600 mt-1">{errors.accountType}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Número de Cuenta
          </label>
          <TextField
            type="text"
            label="Número de Cuenta"
            value={formData.accountNumber}
            onChange={(e) => {
              setFormData((prev) => ({ ...prev, accountNumber: e.target.value }));
              if (errors.accountNumber) setErrors((prev) => ({ ...prev, accountNumber: '' }));
            }}
            placeholder="Ej: 12345678901"
          />
          {errors.accountNumber && (
            <p className="text-xs text-red-600 mt-1">{errors.accountNumber}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Titular
          </label>
          <TextField
            type="text"
            label="Titular"
            value={formData.accountHolderName}
            onChange={(e) => {
              setFormData((prev) => ({ ...prev, accountHolderName: e.target.value }));
              if (errors.accountHolderName)
                setErrors((prev) => ({ ...prev, accountHolderName: '' }));
            }}
            placeholder="Nombre del titular"
          />
          {errors.accountHolderName && (
            <p className="text-xs text-red-600 mt-1">{errors.accountHolderName}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="isPrimary"
            checked={formData.isPrimary}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, isPrimary: e.target.checked }))
            }
            className="w-4 h-4 rounded border-gray-300"
          />
          <label htmlFor="isPrimary" className="text-sm text-foreground">
            Establecer como cuenta principal
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outlined" onClick={handleClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isPending} loading={isPending}>
            {account ? 'Actualizar' : 'Agregar'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
