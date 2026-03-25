import type { SellerDetail } from '../../types/seller-detail.types';

interface BankAccountsSectionProps {
  seller: SellerDetail | null;
}

export function BankAccountsSection({ seller }: BankAccountsSectionProps) {
  if (!seller) return null;

  const accounts = seller.bankAccounts || [];

  return (
    <div className="space-y-4">
      {accounts.length > 0 ? (
        <>
          {accounts.map((account, idx) => (
            <div
              key={idx}
              className="bg-white rounded-lg border border-gray-200"
            >
              {/* Header de la tarjeta */}
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {account.bankName || 'Banco S/N'}
                  </h3>
                  <p className="text-xs text-neutral-600 mt-1">
                    {account.accountType || 'Tipo de cuenta no especificado'}
                  </p>
                </div>

                {account.isPrimary && (
                  <span className="text-xs font-medium text-primary px-2 py-1 bg-primary/10 rounded">
                    Principal
                  </span>
                )}
              </div>

              {/* Contenido */}
              <div className="px-4 py-3 space-y-3">
                {/* Número de cuenta */}
                <div>
                  <label className="text-xs font-semibold text-neutral-600 uppercase block mb-1">
                    Número de Cuenta
                  </label>
                  <p className="text-sm font-mono text-foreground">
                    {account.accountNumber || '—'}
                  </p>
                </div>

                {/* Titular */}
                <div>
                  <label className="text-xs font-semibold text-neutral-600 uppercase block mb-1">
                    Titular
                  </label>
                  <p className="text-sm text-foreground">
                    {account.accountHolderName || '—'}
                  </p>
                </div>

                {/* Saldo si está disponible */}
                {account.currentBalance !== undefined && (
                  <div>
                    <label className="text-xs font-semibold text-neutral-600 uppercase block mb-1">
                      Saldo Actual
                    </label>
                    <p className="text-sm font-bold text-primary">
                      ${account.currentBalance.toLocaleString('es-CL')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
          <p className="text-sm text-neutral-600">No hay cuentas bancarias registradas</p>
        </div>
      )}
    </div>
  );
}
