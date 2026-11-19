'use server';

import { authorizationHeaders } from '@/lib/auth/server-auth';
import { SERVER_API_URL } from '@/lib/api/config';

export type SettlementStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';

export interface AdminCashSettlement {
  id: string;
  documentNumber: string;
  amount: number;
  expectedAmount: number;
  difference: number;
  status: SettlementStatus;
  notes?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  seller?: { userName: string; person?: { firstName: string; lastName?: string | null } | null };
}

export interface SellerCashBalance {
  userId: string;
  vendor: string;
  collected: number;
  confirmed: number;
  pending: number;
  available: number;
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${SERVER_API_URL}${path}`, {
    cache: 'no-store',
    ...init,
    headers: { 'Content-Type': 'application/json', ...(await authorizationHeaders()), ...init?.headers },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const message = Array.isArray(error.message) ? error.message.join(', ') : error.message;
    throw new Error(message || `Error ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function getCashSettlementsAction(): Promise<AdminCashSettlement[]> {
  return (await call<{ data: AdminCashSettlement[] }>('/cash-settlements')).data;
}

export async function getSellerCashBalancesAction(): Promise<SellerCashBalance[]> {
  return (await call<{ data: SellerCashBalance[] }>('/cash-settlements/balances')).data;
}

export async function confirmCashSettlementAction(id: string): Promise<void> {
  await call(`/cash-settlements/${encodeURIComponent(id)}/confirm`, { method: 'POST' });
}

export async function rejectCashSettlementAction(id: string, reason: string): Promise<void> {
  await call(`/cash-settlements/${encodeURIComponent(id)}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}
