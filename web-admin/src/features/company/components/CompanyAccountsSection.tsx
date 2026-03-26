'use client';

import { useState } from 'react';
import { Plus, Edit2, Trash2, DollarSign } from 'lucide-react';
import type { CompanyBankAccount } from '../types/company-accounts.types';
import { Button } from '@/shared/components/ui/Button/Button';
import {
  useCompanyAccounts,
  useCreateCompanyAccount,
  useUpdateCompanyAccount,
  useDeleteCompanyAccount,
} from '../hooks/useCompanyAccounts';
import { CompanyAccountFormDialog } from './CompanyAccountFormDialog';
import type { CreateCompanyBankAccountDTO, UpdateCompanyBankAccountDTO } from '../types/company-accounts.types';

interface CompanyAccountsSectionProps {
  companyId: string;
}

export function CompanyAccountsSection({ companyId }: CompanyAccountsSectionProps) {
  const { data: accounts = [], isLoading } = useCompanyAccounts(companyId);
  const createMutation = useCreateCompanyAccount(companyId);
  const updateMutation = useUpdateCompanyAccount(companyId);
  const deleteMutation = useDeleteCompanyAccount(companyId);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<CompanyBankAccount | undefined>();

  const handleCreate = async (data: CreateCompanyBankAccountDTO) => {
    await createMutation.mutateAsync(data);
    setIsFormOpen(false);
  };

  const handleEdit = async (data: CreateCompanyBankAccountDTO) => {
    if (!editingAccount) return;
    await updateMutation.mutateAsync({
      accountId: editingAccount.id,
      data: data as UpdateCompanyBankAccountDTO,
    });
    setEditingAccount(undefined);
    setIsFormOpen(false);
  };

  const handleDelete = async (accountId: string) => {
    if (confirm('¿Está seguro de que desea eliminar esta cuenta bancaria?')) {
      await deleteMutation.mutateAsync(accountId);
    }
  };

  const handleOpenForm = (account?: CompanyBankAccount) => {
    setEditingAccount(account);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setEditingAccount(undefined);
    setIsFormOpen(false);
  };

  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-secondary/10 rounded-lg">
            <DollarSign className="w-5 h-5 text-secondary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Cuentas Corrientes</h3>
            <p className="text-sm text-muted">Gestionar cuentas bancarias para recibir pagos</p>
          </div>
        </div>
        <Button
          onClick={() => handleOpenForm()}
          className="flex items-center gap-2 bg-secondary hover:bg-secondary/90"
        >
          <Plus className="w-4 h-4" />
          Agregar Cuenta
        </Button>
      </div>

      {/* Accounts List */}
      {isLoading ? (
        <div className="text-center py-8 text-muted">Cargando cuentas...</div>
      ) : accounts.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-gray-300 rounded-lg bg-gray-50">
          <p className="text-muted mb-3">No hay cuentas bancarias registradas</p>
          <Button
            onClick={() => handleOpenForm()}
            variant="outlined"
            size="sm"
            className="inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Crear primera cuenta
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {accounts.map((account) => (
            <div
              key={account.id}
              className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-semibold text-foreground">{account.bankName}</h4>
                    <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                      {account.currency}
                    </span>
                    {!account.isActive && (
                      <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">
                        Inactiva
                      </span>
                    )}
                  </div>

                  {/* Account Details Grid */}
                  <div className="grid grid-cols-2 gap-4 text-sm mb-2">
                    <div>
                      <p className="text-muted mb-1">Número de Cuenta</p>
                      <p className="font-mono text-foreground">{account.accountNumber}</p>
                    </div>
                    <div>
                      <p className="text-muted mb-1">Tipo de Cuenta</p>
                      <p className="text-foreground">{account.accountType}</p>
                    </div>
                    <div>
                      <p className="text-muted mb-1">Titular</p>
                      <p className="text-foreground">{account.accountHolder}</p>
                    </div>
                  </div>

                  {account.notes && (
                    <div className="text-sm">
                      <p className="text-muted mb-1">Notas</p>
                      <p className="text-foreground text-xs italic">{account.notes}</p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => handleOpenForm(account)}
                    disabled={isPending}
                    className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors disabled:opacity-50"
                    title="Editar"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(account.id)}
                    disabled={isPending}
                    className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition-colors disabled:opacity-50"
                    title="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Dialog */}
      <CompanyAccountFormDialog
        isOpen={isFormOpen}
        onClose={handleCloseForm}
        onSubmit={editingAccount ? handleEdit : handleCreate}
        account={editingAccount}
        isPending={isPending}
      />
    </div>
  );
}
