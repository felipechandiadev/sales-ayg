'use client';

import type { CustomerSummary } from '../../types/customer-summary.types';
import { formatClp, formatShortDate } from '../../utils/customer-format';

interface ActivitySectionProps {
  summary: CustomerSummary | null;
  isLoading: boolean;
  error: Error | null;
}

const TYPE_LABELS: Record<string, string> = {
  SALE: 'Venta',
  CUSTOMER_PAYMENT: 'Pago',
  CREDIT_NOTE: 'Nota de crédito',
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendiente',
  PAID: 'Pagada',
  VOIDED: 'Anulada',
  CONFIRMED: 'Confirmada',
  PARTIALLY_PAID: 'Pago parcial',
  OVERDUE: 'Vencida',
};

export function ActivitySection({ summary, isLoading, error }: ActivitySectionProps) {
  if (isLoading) return <p className="text-sm text-neutral-600">Cargando actividad...</p>;
  if (error || !summary) {
    return <p className="text-sm text-red-600">No se pudo cargar la actividad del cliente.</p>;
  }

  const { recentTransactions } = summary;

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-neutral-900">Últimas operaciones</h3>

      {recentTransactions.length === 0 ? (
        <div className="rounded-lg border border-neutral-200 bg-white p-4 text-sm text-neutral-600">
          Este cliente aún no tiene ventas ni pagos registrados.
        </div>
      ) : (
        <ul className="divide-y divide-neutral-100 rounded-lg border border-neutral-200 bg-white">
          {recentTransactions.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <div>
                <p className="font-medium text-neutral-900">
                  {TYPE_LABELS[t.type] ?? t.type} · {t.documentNumber}
                </p>
                <p className="text-xs text-neutral-500">
                  {formatShortDate(t.date)} · {STATUS_LABELS[t.status] ?? t.status}
                </p>
              </div>
              <span
                className={`font-semibold ${t.type === 'SALE' ? 'text-neutral-900' : 'text-green-700'}`}
              >
                {t.type === 'SALE' ? '' : '-'}
                {formatClp(t.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
