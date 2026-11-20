import { BACKEND_API_URL } from '@/lib/config';

export type StatementStatus = 'DRAFT' | 'APPROVED' | 'PAID';
export type StatementLineKind = 'SALE' | 'PAYMENT' | 'CREDIT_NOTE' | 'ADJUSTMENT';

export interface CommissionStatement {
  id: string;
  documentNumber: string;
  /** YYYY-MM */
  period: string;
  status: StatementStatus;
  commissionType: 'SALES' | 'COLLECTION';
  percentage: number;
  planName?: string | null;
  attainmentPercent?: number | null;
  netSales: number;
  creditNotesNet: number;
  netCollected: number;
  base: number;
  commissionAmount: number;
  adjustmentsAmount: number;
  totalAmount: number;
  approvedAt?: string | null;
  paidAt?: string | null;
  paymentReference?: string | null;
}

export interface CommissionStatementLine {
  id: string;
  kind: StatementLineKind;
  documentNumber?: string | null;
  documentDate?: string | null;
  net: number;
  commissionAmount?: number | null;
  note?: string | null;
}

export type CommissionStatementDetail = CommissionStatement & { lines: CommissionStatementLine[] };

async function request<T>(path: string, token: string): Promise<T> {
  const response = await fetch(`${BACKEND_API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;
    throw new Error(message || 'No se pudo completar la operación');
  }
  return body as T;
}

export const liquidacionesService = {
  /** Liquidaciones aprobadas o pagadas del vendedor, la más reciente primero. */
  getMine(token: string): Promise<CommissionStatement[]> {
    return request<CommissionStatement[]>('/commission-statements/me', token);
  },

  getDetail(token: string, id: string): Promise<CommissionStatementDetail> {
    return request<CommissionStatementDetail>(`/commission-statements/me/${encodeURIComponent(id)}`, token);
  },
};
