import type { SellerDetail } from '../../types/seller-detail.types';

interface CommissionSectionProps {
  seller: SellerDetail | null;
}

export function CommissionSection({ seller }: CommissionSectionProps) {
  if (!seller) return null;

  const commissionPercentage = typeof seller.commissionPercentage === 'number' ? seller.commissionPercentage : 0;
  const history = (seller.commissionHistory || []).map(entry => ({
    ...entry,
    oldCommission: typeof entry.oldCommission === 'number' ? entry.oldCommission : 0,
    newCommission: typeof entry.newCommission === 'number' ? entry.newCommission : 0,
  }));

  return (
    <div className="space-y-4">
      {/* Tarjeta: Comisión Actual */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-foreground mb-3">Comisión Actual</h3>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-neutral-600">Porcentaje</p>
            <p className="text-2xl font-bold text-primary mt-1">
              {commissionPercentage.toFixed(2)}%
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-neutral-600 uppercase">Última actualización</p>
            <p className="text-sm font-medium text-foreground mt-1">
              {new Date(seller.updatedAt).toLocaleDateString('es-CL')}
            </p>
          </div>
        </div>
      </div>

      {/* Tarjeta: Historial */}
      {history.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="text-sm font-semibold text-foreground mb-4">Historial de Cambios</h3>
          <div className="space-y-2">
            {history.map((entry, idx) => (
              <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {entry.oldCommission.toFixed(2)}% → {entry.newCommission.toFixed(2)}%
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {new Date(entry.date).toLocaleDateString('es-CL', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
                <span className={`font-medium text-sm ${
                  entry.newCommission > entry.oldCommission
                    ? 'text-green-600'
                    : 'text-orange-600'
                }`}>
                  {entry.newCommission > entry.oldCommission ? '+' : '-'}
                  {Math.abs(entry.newCommission - entry.oldCommission).toFixed(2)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {history.length === 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
          <p className="text-sm text-neutral-500">No hay historial de cambios de comisión</p>
        </div>
      )}
    </div>
  );
}
