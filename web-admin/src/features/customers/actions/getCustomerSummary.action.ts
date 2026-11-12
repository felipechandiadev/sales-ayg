'use server';

import type { CustomerSummary } from '../types/customer-summary.types';
import { authorizationHeaders } from '@/lib/auth/server-auth';
import { SERVER_API_URL } from '@/lib/api/config';

export async function getCustomerSummaryAction(customerId: string): Promise<CustomerSummary> {
  const response = await fetch(`${SERVER_API_URL}/customers/${customerId}/summary`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(await authorizationHeaders()),
    },
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    throw new Error(`No se pudo cargar el resumen del cliente (${response.status})`);
  }

  return (await response.json()) as CustomerSummary;
}
