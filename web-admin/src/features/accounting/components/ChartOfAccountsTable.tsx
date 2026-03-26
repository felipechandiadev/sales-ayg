'use client';

import { Card } from '@/shared/components/ui/Card';
import { Badge } from '@/shared/components/ui/Badge';
import type { Account } from '../types/account.types';
import { ACCOUNT_TYPE_LABELS, ACCOUNT_TYPE_COLORS, NORMAL_BALANCE_LABELS } from '../types/account.types';

interface ChartOfAccountsTableProps {
  accounts: Account[];
  isLoading?: boolean;
}

export function ChartOfAccountsTable({ accounts, isLoading = false }: ChartOfAccountsTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted">Cargando plan de cuentas...</p>
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 border border-dashed border-gray-300 rounded-lg bg-gray-50">
        <p className="text-muted">No hay cuentas disponibles. Inicialice el plan de cuentas.</p>
      </div>
    );
  }

  // Group accounts by type
  const groupedAccounts = accounts.reduce(
    (acc, account) => {
      if (!acc[account.type]) {
        acc[account.type] = [];
      }
      acc[account.type].push(account);
      return acc;
    },
    {} as Record<Account['type'], Account[]>
  );

  return (
    <div className="space-y-6">
      {Object.entries(groupedAccounts).map(([type, typeAccounts]) => {
        const typedType = type as Account['type'];
        const typeColor = ACCOUNT_TYPE_COLORS[typedType];

        return (
          <Card key={type} className="overflow-hidden">
            {/* Header */}
            <div className={`px-6 py-4 border-b border-gray-200 bg-${typeColor}/5`}>
              <h3 className={`font-semibold text-${typeColor} text-lg`}>
                {ACCOUNT_TYPE_LABELS[typedType]}
              </h3>
              <p className="text-sm text-muted mt-1">
                {typeAccounts.length} cuenta{typeAccounts.length !== 1 ? 's' : ''}
              </p>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Código</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Nombre</th>
                    <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Balance Normal</th>
                    <th className="px-6 py-3 text-right text-sm font-semibold text-foreground">Saldo Actual</th>
                  </tr>
                </thead>
                <tbody>
                  {typeAccounts.map((account, idx) => (
                    <tr
                      key={account.id}
                      className={`border-b border-gray-200 hover:bg-gray-50 transition-colors ${
                        idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                      }`}
                    >
                      <td className="px-6 py-4 text-sm font-mono text-foreground">{account.code}</td>
                      <td className="px-6 py-4 text-sm text-foreground">{account.name}</td>
                      <td className="px-6 py-4 text-sm">
                        <Badge variant="secondary-outlined">
                          {NORMAL_BALANCE_LABELS[account.normalBalance]}
                        </Badge>
                      </td>
                      <td className={`px-6 py-4 text-sm font-semibold text-right ${
                        account.balance >= 0 ? 'text-success' : 'text-error'
                      }`}>
                        ${account.balance.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
