'use client';

import type { CustomerDetail } from '../../types/customer-detail.types';
import type { CustomerSummary } from '../../types/customer-summary.types';
import { formatClp, getSellerName } from '../../utils/customer-format';

interface CustomerHeaderProps {
  customer: CustomerDetail | null;
  summary?: CustomerSummary | null;
}

function Indicator({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="min-w-[7rem]">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className={`text-lg font-semibold ${tone}`}>{value}</div>
    </div>
  );
}

export function CustomerHeader({ customer, summary }: CustomerHeaderProps) {
  if (!customer) return null;

  const personName =
    customer.person?.type === 'COMPANY'
      ? customer.person.businessName
      : `${customer.person?.firstName || ''} ${customer.person?.lastName || ''}`.trim();

  const sellerName = getSellerName(customer.assignedSeller);
  const creditLimit = summary?.creditLimit ?? customer.creditLimit ?? 0;
  const debt = summary?.currentBalance ?? customer.currentBalance ?? 0;
  const available = summary?.availableCredit ?? creditLimit - debt;
  const overdue = summary?.overdueAmount ?? 0;
  const usage = creditLimit > 0 ? Math.min(100, Math.round((debt / creditLimit) * 100)) : 0;
  const overLimit = creditLimit > 0 && debt > creditLimit;

  return (
    <div className="border-b border-gray-200 bg-white px-6 py-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-neutral-900">{personName}</h2>
          <p className="mt-1 text-sm text-neutral-500">RUT/DNI: {customer.person?.documentNumber}</p>
          {sellerName && <p className="mt-1 text-sm text-neutral-500">Vendedor: {sellerName}</p>}
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-right">
          <Indicator label="Deuda" value={formatClp(debt)} tone={debt > 0 ? 'text-red-600' : 'text-neutral-900'} />
          <Indicator
            label="Disponible"
            value={formatClp(available)}
            tone={available < 0 ? 'text-red-600' : 'text-green-700'}
          />
          <Indicator
            label="Vencido"
            value={formatClp(overdue)}
            tone={overdue > 0 ? 'text-red-600' : 'text-neutral-900'}
          />
        </div>
      </div>

      {creditLimit > 0 && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>Uso del crédito ({formatClp(creditLimit)} de límite)</span>
            <span className={overLimit ? 'font-semibold text-red-600' : ''}>
              {overLimit ? 'Límite excedido' : `${usage}%`}
            </span>
          </div>
          <div className="mt-1 h-2 w-full rounded-full bg-gray-200">
            <div
              className={`h-2 rounded-full transition-all ${
                usage > 90 ? 'bg-red-600' : usage > 70 ? 'bg-orange-500' : 'bg-green-600'
              }`}
              style={{ width: `${usage}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
