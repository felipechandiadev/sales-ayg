'use server';

import { authorizationHeaders } from '@/lib/auth/server-auth';
import { SERVER_API_URL } from '@/lib/api/config';

export type CustomerPaymentMethod = 'CASH' | 'TRANSFER' | 'CHECK' | 'DEBIT';

export interface RegisterCustomerPaymentInput {
  debtCommitmentId: string;
  customerId: string;
  amount: number;
  paymentMethod: CustomerPaymentMethod;
  reference?: string;
}

/** POST /transactions/payment: registers a customer payment against one pending commitment. */
export async function registerCustomerPaymentAction(input: RegisterCustomerPaymentInput): Promise<void> {
  const response = await fetch(`${SERVER_API_URL}/transactions/payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(await authorizationHeaders()),
    },
    body: JSON.stringify({
      debtCommitmentId: input.debtCommitmentId,
      customerId: input.customerId,
      amount: input.amount,
      paymentMethod: input.paymentMethod,
      reference: input.reference?.trim() || undefined,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const message = Array.isArray(error.message) ? error.message.join(', ') : error.message;
    throw new Error(message || `No se pudo registrar el pago (${response.status})`);
  }
}
