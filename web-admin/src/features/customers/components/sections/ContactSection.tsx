'use client';

import type { CustomerDetail } from '../../types/customer-detail.types';

interface ContactSectionProps {
  customer: CustomerDetail | null;
}

export function ContactSection({ customer }: ContactSectionProps) {
  if (!customer || !customer.person) return null;

  const person = customer.person;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-neutral-900 mb-4">Información de Contacto</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-neutral-500 uppercase">Email</label>
            <p className="text-sm text-neutral-900 mt-1">
              {person.email ? (
                <a href={`mailto:${person.email}`} className="text-primary hover:underline">
                  {person.email}
                </a>
              ) : (
                '-'
              )}
            </p>
          </div>
          <div>
            <label className="text-xs font-medium text-neutral-500 uppercase">Teléfono</label>
            <p className="text-sm text-neutral-900 mt-1">
              {person.phone ? (
                <a href={`tel:${person.phone}`} className="text-primary hover:underline">
                  {person.phone}
                </a>
              ) : (
                '-'
              )}
            </p>
          </div>
        </div>
      </div>

      {person.bankAccounts && person.bankAccounts.length > 0 && (
        <div>
          <h3 className="font-semibold text-neutral-900 mb-4">Datos Bancarios</h3>
          <div className="space-y-3">
            {person.bankAccounts.map((account, idx) => (
              <div key={idx} className="border border-gray-200 rounded-lg p-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-neutral-900">{account.bankName}</p>
                    <p className="text-xs text-neutral-500 mt-1">
                      {account.accountType} • {account.accountNumber}
                    </p>
                    {account.accountHolderName && (
                      <p className="text-xs text-neutral-500">Titular: {account.accountHolderName}</p>
                    )}
                  </div>
                  {account.isPrimary && (
                    <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-1 rounded">
                      Principal
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
