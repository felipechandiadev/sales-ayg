'use client';

import { useState } from 'react';
import { Edit2, Trash2, Plus, CreditCard } from 'lucide-react';
import type { SellerDetail, BankAccount } from '../../types/seller-detail.types';
import { Button } from '@/shared/components/ui/Button/Button';
import { BankAccountFormDialog } from '../BankAccountFormDialog';
import { sellerBankAccountsService } from '../../services/seller-bank-accounts.service';

interface BankAccountsSectionProps {
  seller: SellerDetail | null;
}

export function BankAccountsSection({ seller }: BankAccountsSectionProps) {
  if (!seller) return null;

  const [accounts, setAccounts] = useState<BankAccount[]>(seller.bankAccounts || []);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | undefined>();
  const [isPending, setIsPending] = useState(false);

  const handleAddClick = () => {
    setEditingIndex(undefined);
    setIsFormOpen(true);
  };

  const handleEditClick = (index: number) => {
    setEditingIndex(index);
    setIsFormOpen(true);
  };

  const handleDeleteClick = (index: number) => {
    if (confirm('¿Está seguro de que desea eliminar esta cuenta bancaria?')) {
      const newAccounts = accounts.filter((_, i) => i !== index);
      setAccounts(newAccounts);
      saveAccounts(newAccounts);
    }
  };

  const handleFormSubmit = async (data: any) => {
    let newAccounts: BankAccount[];

    if (editingIndex !== undefined) {
      // Editar
      newAccounts = accounts.map((account, idx) =>
        idx === editingIndex ? { ...data, id: account.id } : account
      );
    } else {
      // Crear
      newAccounts = [...accounts, { ...data, id: Math.random().toString() }];
    }

    setAccounts(newAccounts);
    await saveAccounts(newAccounts);
    setIsFormOpen(false);
  };

  const saveAccounts = async (newAccounts: BankAccount[]) => {
    setIsPending(true);
    try {
      await sellerBankAccountsService.updateBankAccounts(seller.id, newAccounts);
    } catch (error) {
      console.error('Error saving bank accounts:', error);
      alert('Error al guardar las cuentas bancarias');
    } finally {
      setIsPending(false);
    }
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingIndex(undefined);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <CreditCard className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Cuentas Bancarias</h3>
            <p className="text-sm text-muted">Gestionar cuentas bancarias del vendedor</p>
          </div>
        </div>
        <Button
          onClick={handleAddClick}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90"
          disabled={isPending}
        >
          <Plus className="w-4 h-4" />
          Agregar Cuenta
        </Button>
      </div>

      {/* Accounts List */}
      {accounts.length > 0 ? (
        <div className="space-y-3">
          {accounts.map((account, idx) => (
            <div
              key={idx}
              className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-semibold text-foreground">{account.bankName}</h4>
                    <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                      {account.accountType}
                    </span>
                    {account.isPrimary && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                        Principal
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
                      <p className="text-muted mb-1">Titular</p>
                      <p className="text-foreground">{account.accountHolderName}</p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => handleEditClick(idx)}
                    disabled={isPending}
                    className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors disabled:opacity-50"
                    title="Editar"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteClick(idx)}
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
      ) : (
        <div className="text-center py-8 border border-dashed border-gray-300 rounded-lg bg-gray-50">
          <p className="text-muted mb-3">No hay cuentas bancarias registradas</p>
          <Button
            onClick={handleAddClick}
            variant="outlined"
            size="sm"
            className="inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Agregar primera cuenta
          </Button>
        </div>
      )}

      {/* Form Dialog */}
      <BankAccountFormDialog
        isOpen={isFormOpen}
        onClose={handleCloseForm}
        onSubmit={handleFormSubmit}
        account={editingIndex !== undefined ? accounts[editingIndex] : undefined}
        isPending={isPending}
      />
    </div>
  );
}

