import type { SellerDetail } from '../../types/seller-detail.types';

interface LocationSectionProps {
  seller: SellerDetail | null;
}

export function LocationSection({ seller }: LocationSectionProps) {
  if (!seller) return null;

  const hasLocation =
    seller.person?.address || seller.person?.commune || seller.person?.region;

  return (
    <div className="space-y-4">
      {hasLocation ? (
        <>
          {/* Tarjeta: Ubicación geográfica */}
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <h3 className="text-sm font-semibold text-foreground mb-4">Ubicación Geográfica</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Región */}
              <div>
                <label className="text-xs font-semibold text-neutral-600 uppercase block mb-1">
                  Región
                </label>
                <p className="text-sm font-medium text-foreground">
                  {seller.person?.region || '—'}
                </p>
              </div>

              {/* Comuna */}
              <div>
                <label className="text-xs font-semibold text-neutral-600 uppercase block mb-1">
                  Comuna
                </label>
                <p className="text-sm font-medium text-foreground">
                  {seller.person?.commune || '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Tarjeta: Dirección */}
          {seller.person?.address && (
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-foreground mb-3">Dirección</h3>
              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                {seller.person.address}
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
          <p className="text-sm text-neutral-600">No hay información de ubicación registrada</p>
        </div>
      )}
    </div>
  );
}
