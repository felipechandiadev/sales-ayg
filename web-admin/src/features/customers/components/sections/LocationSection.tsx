'use client';

import type { CustomerDetail } from '../../types/customer-detail.types';

interface LocationSectionProps {
  customer: CustomerDetail | null;
}

export function LocationSection({ customer }: LocationSectionProps) {
  if (!customer || !customer.person) return null;

  const person = customer.person;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-neutral-900 mb-4">Ubicación</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-neutral-500 uppercase">Región</label>
            <p className="text-sm text-neutral-900 mt-1">{person.region || '-'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-500 uppercase">Comuna</label>
            <p className="text-sm text-neutral-900 mt-1">{person.commune || '-'}</p>
          </div>
          <div className="col-span-2">
            <label className="text-xs font-medium text-neutral-500 uppercase">Dirección</label>
            <p className="text-sm text-neutral-900 mt-1">{person.address || '-'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
