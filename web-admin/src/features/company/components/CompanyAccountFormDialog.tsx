'use client';

import { useState } from 'react';
import type { CompanyBankAccount, CreateCompanyBankAccountDTO } from '../types/company-accounts.types';
import { Button, Dialog } from '@felipechandiadev/ui';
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
      notes: '',
    });
  };

  return (
    <Dialog open={isOpen} onClose={onClose} title={account ? 'Editar Cuenta Bancaria' : 'Nueva Cuenta Bancaria'} size="sm" hideActions>
        <form onSubmit={handleSubmit} className="space-y-4">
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
    </Dialog>
  );
}
