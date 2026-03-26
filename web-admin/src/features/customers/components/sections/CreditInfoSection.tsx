'use client';

import type { CustomerDetail } from '../../types/customer-detail.types';

interface CreditInfoSectionProps {
  customer: CustomerDetail | null;
}

export function CreditInfoSection({ customer }: CreditInfoSectionProps) {
  if (!customer) return null;

  const availableCredit = (customer.creditLimit || 0) - (customer.currentBalance || 0);
  const creditUsagePercentage =
    customer.creditLimit > 0
      ? Math.round(((customer.currentBalance || 0) / customer.creditLimit) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-neutral-900 mb-4">Información de Crédito</h3>

        <div className="space-y-4">
          {/* Límite de Crédito */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <label className="text-xs font-medium text-neutral-500 uppercase">Límite de Crédito</label>
            <p className="text-2xl font-semibold text-blue-600 mt-1">
              ${customer.creditLimit?.toLocaleString('es-CL') || '0'}
            </p>
          </div>

          {/* Deuda Actual */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <label className="text-xs font-medium text-neutral-500 uppercase">Deuda Actual</label>
            <p className="text-2xl font-semibold text-red-600 mt-1">
              ${customer.currentBalance?.toLocaleString('es-CL') || '0'}
            </p>
          </div>

          {/* Crédito Disponible */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <label className="text-xs font-medium text-neutral-500 uppercase">Crédito Disponible</label>
            <p className="text-2xl font-semibold text-green-600 mt-1">
              ${availableCredit.toLocaleString('es-CL')}
            </p>
          </div>

          {/* Uso de Crédito */}
          <div>
            <label className="text-xs font-medium text-neutral-500 uppercase">Uso de Crédito</label>
            <div className="mt-2 flex items-center gap-4">
              <div className="flex-1">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${
                      creditUsagePercentage > 90
                        ? 'bg-red-600'
                        : creditUsagePercentage > 70
                          ? 'bg-orange-500'
                          : 'bg-green-600'
                    }`}
                    style={{ width: `${creditUsagePercentage}%` }}
                  ></div>
                </div>
              </div>
              <span className="text-sm font-semibold text-neutral-900 w-12">{creditUsagePercentage}%</span>
            </div>
          </div>

          {/* Plazo de Pago */}
          <div>
            <label className="text-xs font-medium text-neutral-500 uppercase">Plazo de Pago</label>
            <p className="text-lg font-semibold text-neutral-900 mt-1">
              {customer.paymentTermsDays} días
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
