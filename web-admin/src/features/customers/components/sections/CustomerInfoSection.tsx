'use client';

import type { CustomerDetail } from '../../types/customer-detail.types';

interface CustomerInfoSectionProps {
  customer: CustomerDetail | null;
}

export function CustomerInfoSection({ customer }: CustomerInfoSectionProps) {
  if (!customer) return null;

  const person = customer.person;
  const personName =
    person?.type === 'COMPANY'
      ? person.businessName
      : `${person?.firstName || ''} ${person?.lastName || ''}`.trim();

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-neutral-900 mb-4">Información General</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-neutral-500 uppercase">Nombre / Razón Social</label>
            <p className="text-sm text-neutral-900 mt-1">{personName}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-500 uppercase">Tipo de Persona</label>
            <p className="text-sm text-neutral-900 mt-1">
              {person?.type === 'COMPANY' ? 'Empresa' : 'Persona Natural'}
            </p>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-500 uppercase">Tipo de Documento</label>
            <p className="text-sm text-neutral-900 mt-1">{person?.documentType || '-'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-500 uppercase">RUT/DNI</label>
            <p className="text-sm text-neutral-900 mt-1">{person?.documentNumber || '-'}</p>
          </div>
        </div>
      </div>

      {customer.assignedSeller && (
        <div>
          <h3 className="font-semibold text-neutral-900 mb-4">Vendedor Asignado</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-neutral-500 uppercase">Nombre</label>
              <p className="text-sm text-neutral-900 mt-1">
                {customer.assignedSeller.person
                  ? `${customer.assignedSeller.person.firstName} ${customer.assignedSeller.person.lastName}`
                  : customer.assignedSeller.userName}
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-500 uppercase">Usuario</label>
              <p className="text-sm text-neutral-900 mt-1">{customer.assignedSeller.userName}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
