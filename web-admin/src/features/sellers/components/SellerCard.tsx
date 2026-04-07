'use client';

import Link from 'next/link';
import Badge from '@/shared/components/ui/Badge/Badge';
import IconButton from '@/shared/components/ui/IconButton/IconButton';
import type { Seller } from '../types/seller.types';

interface SellerCardProps {
  seller: Seller;
  onViewDetail: (seller: Seller) => void;
  dataTestId?: string;
}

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
  const commission = seller.commissionPercentage || 0;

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

      {/* Información de comisión */}
      <div className="bg-primary/5 rounded-md p-3 mb-4 border border-primary/10">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-neutral-700">Comisión:</span>
          <span className="text-lg font-bold text-primary">{commission}%</span>
        </div>
      </div>

      {/* Botones de acción */}
      <div className="flex gap-2 justify-end pt-2 border-t border-gray-100">
        <Link
          href={`/admin/reports/sellers/${seller.id}/sales?name=${encodeURIComponent(fullName)}`}
        >
          <IconButton
            icon="trending_up"
            variant="ghost"
            title="Ver ventas del vendedor"
          />
        </Link>
        <IconButton
          icon="more_horiz"
          variant="ghost"
          onClick={() => onViewDetail(seller)}
          title="Ver detalles del vendedor"
        />
      </div>
    </article>
  );
};

export default SellerCard;
