import type { SellerDetail } from '../../types/seller-detail.types';

interface SellerInfoSectionProps {
  seller: SellerDetail | null;
}

interface InfoFieldProps {
  label: string;
  value: string | undefined;
}

function InfoField({ label, value }: InfoFieldProps) {
  return (
    <div>
      <label className="text-xs font-semibold text-neutral-600 uppercase tracking-wide block mb-1">
        {label}
      </label>
      <p className="text-sm text-foreground">
        {value || <span className="text-neutral-400">No disponible</span>}
      </p>
    </div>
  );
}

export function SellerInfoSection({ seller }: SellerInfoSectionProps) {
  if (!seller) return null;

  const displayName = seller.person?.firstName
    ? `${seller.person.firstName} ${seller.person.lastName || ''}`.trim()
    : seller.person?.businessName || seller.user?.userName || '-';

  return (
    <div className="space-y-4">
      {/* Card 1: Información Personal */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-foreground mb-4">Información Personal</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InfoField label="Nombre Completo" value={displayName} />
          <InfoField label="Usuario de Sistema" value={seller.user?.userName} />
          <InfoField label="Email" value={seller.user?.mail} />
          <InfoField label="Teléfono" value={seller.person?.phoneNumber} />
          <InfoField label="Tipo de Documento" value={seller.person?.documentType} />
          <InfoField label="Número de Documento" value={seller.person?.documentNumber} />
        </div>
      </div>

      {/* Card 2: Información del Sistema */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-foreground mb-4">Información del Sistema</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InfoField
            label="Fecha de Creación"
            value={new Date(seller.createdAt).toLocaleDateString('es-CL')}
          />
          <InfoField
            label="ID del Vendedor"
            value={seller.id.slice(0, 16)}
          />
        </div>
      </div>
    </div>
  );
}
