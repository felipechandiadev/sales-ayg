'use client';

import type { SellerDetail } from '../types/seller-detail.types';

interface SellerHeaderProps {
  seller: SellerDetail | null;
}

export function SellerHeader({ seller }: SellerHeaderProps) {
  if (!seller) return null;

  const displayName = seller.person?.firstName
    ? `${seller.person.firstName} ${seller.person.lastName || ''}`.trim()
    : seller.person?.businessName || seller.user?.userName || 'Vendedor';

  const totalSales = seller.assignedCustomers?.reduce((sum, customer) => sum + (customer.totalSales || 0), 0) || 0;
  const totalCustomers = seller.assignedCustomers?.length || 0;
  const commissionPercentage = typeof seller.commissionPercentage === 'number' ? seller.commissionPercentage : 0;
  const commissionTypeLabel = seller.commissionType === 'COLLECTION' ? 'Cobranza' : 'Ventas';

  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between gap-6">
        {/* Left: Vendor Info */}
        <div>
          <h2 className="text-lg font-bold text-foreground">{displayName}</h2>
          <p className="text-sm text-neutral-600 mt-1 flex gap-4">
            <span>{seller.user?.mail || 'Sin email'}</span>
            <span>•</span>
            <span className="text-neutral-500">{totalCustomers} clientes</span>
          </p>
        </div>

        {/* Right: Quick Stats */}
        <div className="flex gap-8 text-sm">
          <div>
            <p className="text-neutral-600 text-xs font-medium">Ventas Totales</p>
            <p className="font-semibold text-foreground mt-1">
              ${(totalSales / 1000000).toFixed(1)}M
            </p>
          </div>
          <div>
            <p className="text-neutral-600 text-xs font-medium">Comisión</p>
            <p className="font-semibold text-primary mt-1">
              {commissionPercentage.toFixed(1)}%
              <span className="ml-1.5 text-xs font-normal text-neutral-500">({commissionTypeLabel})</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
