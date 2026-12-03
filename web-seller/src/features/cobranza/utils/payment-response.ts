import type { PaymentResponse } from '../types/cobranza.types';

/**
 * El backend responde `{ data: <cobro>, timestamp }` y el cobro trae `remainingBalance` y
 * `newDebtCommitmentId` si fue parcial. Esta función deja la forma plana que usa la pantalla;
 * antes se leía `remainingBalance` de la raíz y nunca llegaba.
 */
export function normalizePaymentResponse(json: unknown): PaymentResponse {
  const body = (json ?? {}) as { data?: Record<string, unknown> } & Record<string, unknown>;
  const payment = (body.data ?? body) as Record<string, unknown>;
  const remaining = payment.remainingBalance;
  return {
    id: String(payment.id ?? ''),
    debtCommitmentId: String(payment.debtCommitmentId ?? ''),
    amount: Number(payment.amount ?? 0),
    createdAt: String(payment.createdAt ?? ''),
    status: remaining !== undefined && remaining !== null && Number(remaining) > 0 ? 'partial' : 'success',
    documentNumber: payment.documentNumber ? String(payment.documentNumber) : undefined,
    remainingBalance: remaining === undefined || remaining === null ? undefined : Number(remaining),
    newDebtCommitmentId: payment.newDebtCommitmentId ? String(payment.newDebtCommitmentId) : undefined,
  };
}

/** Nombre del archivo del recibo que se descarga. */
export function receiptFileName(documentNumber?: string): string {
  return `recibo-${(documentNumber || 'cobro').replace(/[^A-Za-z0-9-]/g, '')}.pdf`;
}
