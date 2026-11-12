'use client';

import type { CustomerPendingCommitment, CustomerSummary } from '../../types/customer-summary.types';
import { formatClp, formatShortDate } from '../../utils/customer-format';

interface CollectionsSectionProps {
  summary: CustomerSummary | null;
  isLoading: boolean;
  error: Error | null;
  onRegisterPayment?: (commitment: CustomerPendingCommitment) => void;
}

export function CollectionsSection({ summary, isLoading, error, onRegisterPayment }: CollectionsSectionProps) {
  if (isLoading) return <p className="text-sm text-neutral-600">Cargando cobranza...</p>;
  if (error || !summary) {
    return <p className="text-sm text-red-600">No se pudo cargar la cobranza del cliente.</p>;
  }

  const { pendingCommitments } = summary;
  const showFolio = pendingCommitments.some((c) => c.documentNumber);

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-neutral-900">Compromisos pendientes</h3>

      {pendingCommitments.length === 0 ? (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          Sin deuda pendiente. Este cliente está al día.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-left text-xs uppercase text-neutral-500">
              <tr>
                {showFolio && <th className="px-4 py-2 font-medium">Folio</th>}
                <th className="px-4 py-2 font-medium">Venta</th>
                <th className="px-4 py-2 text-right font-medium">Monto</th>
                <th className="px-4 py-2 font-medium">Vence</th>
                <th className="px-4 py-2 font-medium">Estado</th>
                {onRegisterPayment && <th className="px-4 py-2 print:hidden" />}
              </tr>
            </thead>
            <tbody>
              {pendingCommitments.map((c) => (
                <tr key={c.id} className="border-t border-neutral-100">
                  {showFolio && <td className="px-4 py-2 text-neutral-900">{c.documentNumber ?? '-'}</td>}
                  <td className="px-4 py-2 text-neutral-600">{c.saleFolio ?? '-'}</td>
                  <td className="px-4 py-2 text-right font-medium text-neutral-900">{formatClp(c.amount)}</td>
                  <td className="px-4 py-2 text-neutral-600">{formatShortDate(c.dueDate)}</td>
                  <td className="px-4 py-2">
                    {c.daysOverdue > 0 ? (
                      <span className="font-medium text-red-600">Vencido hace {c.daysOverdue} d</span>
                    ) : (
                      <span className="text-green-700">Al día</span>
                    )}
                  </td>
                  {onRegisterPayment && (
                    <td className="px-4 py-2 text-right print:hidden">
                      <button
                        type="button"
                        onClick={() => onRegisterPayment(c)}
                        className="rounded-md border border-neutral-300 px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                      >
                        Registrar pago
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
