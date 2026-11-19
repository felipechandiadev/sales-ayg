'use client';

import Link from 'next/link';
import { Badge } from '@felipechandiadev/ui';
import { IconButton } from '@felipechandiadev/ui';
import type { Seller } from '../types/seller.types';

interface SellerCardProps {
  seller: Seller;
  onViewDetail: (seller: Seller) => void;
  dataTestId?: string;
}

const COMMISSION_TYPE_LABELS: Record<string, string> = {
  SALES: 'Por Ventas',
  COLLECTION: 'Por Cobranza',
};

const COMMISSION_TYPE_VARIANTS: Record<string, 'primary' | 'secondary' | 'success' | 'warning'> = {
  SALES: 'primary',
  COLLECTION: 'secondary',
};

const SellerCard: React.FC<SellerCardProps> = ({
  seller,
  onViewDetail,
  dataTestId,
}) => {
  const fullName =
    (seller.user?.person?.firstName || '') +
    (seller.user?.person?.lastName ? ' ' + seller.user.person.lastName : '') ||
    seller.user?.userName ||
    'Sin nombre';

  const email = seller.user?.mail || 'Sin email';
  const commissionPercentage = seller.commissionPercentage || 0;
  const commissionType = seller.commissionType || 'SALES';
  const monthlyVentas = seller.monthlyVentas || 0;
  const monthlyCollected = seller.monthlyCollected || 0;
  const monthlySalesCount = seller.monthlySalesCount || 0;

  // La comisión la calcula el backend; aquí solo se muestra
  const commissionAmount = seller.commission?.amount ?? 0;

  return (
    <article
      className="border border-gray-200 bg-white rounded-lg shadow-sm p-4 flex flex-col justify-between hover:shadow-md transition-shadow"
      data-test-id={dataTestId}
    >
      {/* Header con nombre y badge */}
      <div className="mb-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-lg font-bold text-foreground truncate flex-1">
            {fullName}
          </h3>
          <Badge variant="secondary">
            Vendedor
          </Badge>
        </div>

        {/* Email */}
        <p className="text-sm text-neutral-600 truncate">{email}</p>
      </div>

      {/* Tipo de comisión */}
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-neutral-700 uppercase">Comisión:</span>
          <Badge variant={COMMISSION_TYPE_VARIANTS[commissionType] || 'primary'}>
            {COMMISSION_TYPE_LABELS[commissionType]}
          </Badge>
        </div>
        <span className="text-lg font-bold text-primary">{commissionPercentage.toFixed(2)}%</span>
      </div>

      {seller.commission?.plan && (
        <p className="mb-3 text-xs text-neutral-600">
          Plan: <span className="font-medium">{seller.commission.plan.name}</span>
          {!seller.commission.planApplied && ' · sin meta este mes, rige el porcentaje plano'}
        </p>
      )}

      {/* Indicadores clave */}
      <div className="space-y-2 mb-4">
        {/* Total de notas de venta */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-neutral-700">Notas de venta:</span>
          <span className="font-semibold text-foreground">
            {monthlySalesCount}
          </span>
        </div>

        {/* Ventas del mes */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-neutral-700">Ventas mes:</span>
          <span className="font-semibold text-foreground">
            ${monthlyVentas.toLocaleString('es-CL')}
          </span>
        </div>

        {/* Recaudado del mes */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-neutral-700">Recaudado mes:</span>
          <span className="font-semibold text-foreground">
            ${monthlyCollected.toLocaleString('es-CL')}
          </span>
        </div>

        {/* Total comisión del mes */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-neutral-700">Total comisión mes:</span>
          <span className="font-semibold text-foreground">
            ${commissionAmount.toLocaleString('es-CL')}
          </span>
        </div>
      </div>

      {/* Botones de acción */}
      <div className="flex gap-2 justify-end pt-2 border-t border-gray-100">
        <Link
          href={`/admin/reports/sellers/${seller.user.id}/sales?name=${encodeURIComponent(fullName)}`}
        >
          <IconButton
            icon="TrendingUp" ariaLabel="Ver ventas del vendedor"
            variant="ghost"
            title="Ver ventas del vendedor"
          />
        </Link>
        <IconButton
          icon="Ellipsis" ariaLabel="Ver detalle del vendedor"
          variant="ghost"
          onClick={() => onViewDetail(seller)}
          title="Ver detalles del vendedor"
        />
      </div>
    </article>
  );
};

export default SellerCard;
