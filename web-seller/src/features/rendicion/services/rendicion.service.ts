import { BACKEND_API_URL } from '@/lib/config';

export type SettlementStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';

export interface CashBalance {
  collected: number;
  confirmed: number;
  pending: number;
  available: number;
  collectedThisMonth: number;
}

export interface CashSettlement {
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
}

async function request<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BACKEND_API_URL}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...init?.headers },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new Error(message || 'No se pudo completar la operación');
  }
  return body as T;
}

export const rendicionService = {
  async getBalance(token: string): Promise<CashBalance> {
    return (await request<{ data: CashBalance }>('/cash-settlements/my-balance', token)).data;
  },

  async getMine(token: string): Promise<CashSettlement[]> {
    return (await request<{ data: CashSettlement[] }>('/cash-settlements/mine', token)).data;
  },

  async create(token: string, payload: { amount: number; notes?: string }): Promise<CashSettlement> {
    return (
      await request<{ data: CashSettlement }>('/cash-settlements', token, {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    ).data;
  },
};
