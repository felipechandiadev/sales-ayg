'use client';

import { Card } from '@/shared/components/ui/Card';
import { useChartOfAccounts } from '@/features/accounting/hooks/useChartOfAccounts';
import { ChartOfAccountsTable } from '@/features/accounting/components/ChartOfAccountsTable';
import { useEffect } from 'react';

export default function ChartOfAccountsPage() {
  const { data: accounts = [], isLoading, error } = useChartOfAccounts();

  // Debug logs
  useEffect(() => {
    console.log('[ChartOfAccountsPage] Page mounted');
    console.log('[ChartOfAccountsPage] isLoading:', isLoading);
    console.log('[ChartOfAccountsPage] accounts:', accounts);
    console.log('[ChartOfAccountsPage] error:', error);
  }, [isLoading, accounts, error]);

  if (error) {
    console.error('[ChartOfAccountsPage] Error state:', {
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
      errorType: error?.constructor?.name,
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Plan de Cuentas</h1>
        <p className="text-muted mt-1">Estructura contable del sistema con saldos actuales</p>
      </div>

      {/* Loading State */}
      {isLoading && (
        <Card className="p-8 text-center">
          <p className="text-muted">Cargando plan de cuentas...</p>
        </Card>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <Card className="border-error bg-error/5 p-6">
          <h3 className="font-semibold text-error mb-2">Error al cargar las cuentas</h3>
          <p className="text-error/80 text-sm">{error instanceof Error ? error.message : 'Ocurrió un error desconocido'}</p>
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && !error && accounts.length === 0 && (
        <Card className="p-8 text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">No hay cuentas disponibles</h3>
          <p className="text-muted">Verifica que el seed de datos se haya ejecutado correctamente.</p>
        </Card>
      )}

      {/* Content */}
      {!isLoading && !error && accounts.length > 0 && (
        <>
          <ChartOfAccountsTable 
            accounts={accounts} 
            isLoading={isLoading}
          />

          {/* Summary Stats */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Resumen</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <p className="text-sm text-muted mb-1">Total de Cuentas</p>
                <p className="text-2xl font-bold text-foreground">{accounts.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">Activos</p>
                <p className="text-2xl font-bold text-primary">
                  {accounts.filter(a => a.type === 'ASSET').length}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">Pasivos</p>
                <p className="text-2xl font-bold text-error">
                  {accounts.filter(a => a.type === 'LIABILITY').length}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">Patrimonio</p>
                <p className="text-2xl font-bold text-success">
                  {accounts.filter(a => a.type === 'EQUITY').length}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted mb-1">Ingresos/Gastos</p>
                <p className="text-2xl font-bold text-warning">
                  {accounts.filter(a => a.type === 'REVENUE' || a.type === 'EXPENSE').length}
                </p>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
