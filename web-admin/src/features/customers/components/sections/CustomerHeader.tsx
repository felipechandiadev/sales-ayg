'use client';

import type { CustomerDetail } from '../../types/customer-detail.types';

interface CustomerHeaderProps {
  customer: CustomerDetail | null;
}

export function CustomerHeader({ customer }: CustomerHeaderProps) {
  if (!customer) return null;

  const personName =
    customer.person?.type === 'COMPANY'
      ? customer.person.businessName
      : `${customer.person?.firstName || ''} ${customer.person?.lastName || ''}`.trim();

  return (
    <div className="border-b border-gray-200 bg-white px-6 py-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold text-neutral-900">{personName}</h2>
          <p className="text-sm text-neutral-500 mt-1">
            RUT/DNI: {customer.person?.documentNumber}
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-neutral-500">Límite de Crédito</div>
          <div className="text-lg font-semibold text-primary">
            ${customer.creditLimit?.toLocaleString('es-CL') || '0'}
          </div>
          <div className="text-xs text-neutral-500 mt-2">Deuda</div>
          <div className="text-lg font-semibold text-red-600">
            ${customer.currentBalance?.toLocaleString('es-CL') || '0'}
          </div>
        </div>
      </div>
    </div>
  );
}
