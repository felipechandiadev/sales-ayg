'use client';

import { Card } from '@/shared/components/ui/Card';
import { Button } from '@/shared/components/ui/Button';
import { useChartOfAccounts } from '@/features/accounting/hooks/useChartOfAccounts';
import { useInitializeChartOfAccounts } from '@/features/accounting/hooks/useInitializeChartOfAccounts';
import { ChartOfAccountsTable } from '@/features/accounting/components/ChartOfAccountsTable';
import { useEffect } from 'react';

export default function ChartOfAccountsPage() {
  const { data: accounts = [], isLoading, error } = useChartOfAccounts();
  const initMutation = useInitializeChartOfAccounts();

  // Debug logs
  useEffect(() => {
    console.log('[ChartOfAccountsPage] Page mounted');
    console.log('[ChartOfAccountsPage] isLoading:', isLoading);
    console.log('[ChartOfAccountsPage] accounts:', accounts);
    console.log('[ChartOfAccountsPage] error:', error);
  }, [isLoading, accounts, error]);

  const handleInitialize = async () => {
    console.log('[ChartOfAccountsPage] Initialize button clicked');
    try {
      await initMutation.mutateAsync();
      console.log('[ChartOfAccountsPage] Initialization successful');
    } catch (err) {
      console.error('[ChartOfAccountsPage] Error initializing:', err);
    }
  };

  const isEmpty = !isLoading && accounts.length === 0;

  if (isLoading) {
    console.log('[ChartOfAccountsPage] Rendering loading state');
  }

  if (error) {
    console.error('[ChartOfAccountsPage] Error state:', {
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
      errorType: error?.constructor?.name,
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Plan de Cuentas</h1>
          <p className="text-muted mt-1">Estructura contable del sistema con saldos actuales</p>
        </div>
        {!isEmpty && (
          <Button
            onClick={handleInitialize}
            disabled={initMutation.isPending}
            className="bg-secondary hover:bg-secondary/90"
          >
            {initMutation.isPending ? 'Inicializando...' : 'Reinicializar'}
          </Button>
        )}
      </div>

      {/* Debug Info Box */}
      <Card className="p-4 bg-gray-100 border-gray-300">
        <p className="text-xs text-gray-600 font-mono">
          Estado: Loading={isLoading}, Cuentas={accounts.length}, Error={error ? 'SÍ' : 'NO'}<br/>
          Backend URL: {process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020'}<br/>
          Endpoint: /accounting/accounts
        </p>
      </Card>

      {/* Error State */}
      {error && (
        <Card className="border-error bg-error/5 p-6">
          <h3 className="font-semibold text-error mb-2">Error al cargar las cuentas</h3>
          <p className="text-error/80 text-sm mb-4">
            {error instanceof Error ? error.message : 'Ocurrió un error al conectar con el servidor'}
          </p>
          <p className="text-xs text-error/60 font-mono mb-4">
            {error instanceof Error ? error.stack : 'No hay stack trace'}
          </p>
          {isEmpty && (
            <div>
              <p className="text-error/80 text-sm mb-4">
                El plan de cuentas aún no ha sido inicializado. Haga clic en el botón para crear la estructura contable.
              </p>
              <Button
                onClick={handleInitialize}
                disabled={initMutation.isPending}
                className="bg-secondary hover:bg-secondary/90"
              >
                {initMutation.isPending ? 'Inicializando...' : 'Inicializar Plan de Cuentas'}
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Empty State */}
      {isEmpty && !error && (
        <Card className="p-8 text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">Plan de Cuentas no inicializado</h3>
          <p className="text-muted mb-6">
            El plan de cuentas aún no ha sido configurado. Haga clic en el botón para crear la estructura contable estándar.
          </p>
          <Button
            onClick={handleInitialize}
            disabled={initMutation.isPending}
            className="bg-secondary hover:bg-secondary/90"
          >
            {initMutation.isPending ? 'Inicializando...' : 'Inicializar Plan de Cuentas'}
          </Button>
        </Card>
      )}

      {/* Content */}
      {!isEmpty && (
        <ChartOfAccountsTable 
          accounts={accounts} 
          isLoading={isLoading}
        />
      )}

      {/* Summary Stats */}
      {!isEmpty && !isLoading && accounts.length > 0 && (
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
              <p className="text-sm text-muted mb-1">Gastos e Ingresos</p>
              <p className="text-2xl font-bold text-secondary">
                {accounts.filter(a => ['REVENUE', 'EXPENSE'].includes(a.type)).length}
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
