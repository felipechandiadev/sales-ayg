'use server';

import { authorizationHeaders } from '@/lib/auth/server-auth';
import { SERVER_API_URL } from '@/lib/api/config';

export type StatementStatus = 'DRAFT' | 'APPROVED' | 'PAID';
export type StatementLineKind = 'SALE' | 'PAYMENT' | 'CREDIT_NOTE' | 'ADJUSTMENT';

export interface CommissionStatement {
  id: string;
  documentNumber: string;
  sellerId: string;
  sellerName: string;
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

export interface GenerateResult {
  generated: number;
  skipped: Array<{ sellerId: string; sellerName: string; reason: string }>;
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

export async function getStatementsAction(period: string): Promise<CommissionStatement[]> {
  return call<CommissionStatement[]>(`/commission-statements?period=${encodeURIComponent(period)}`);
}

export async function getStatementAction(id: string): Promise<CommissionStatementDetail> {
  return call<CommissionStatementDetail>(`/commission-statements/${encodeURIComponent(id)}`);
}

export async function generateStatementsAction(period: string, sellerId?: string): Promise<GenerateResult> {
  return call<GenerateResult>('/commission-statements/generate', {
    method: 'POST',
    body: JSON.stringify({ period, ...(sellerId ? { sellerId } : {}) }),
  });
}

export async function approveStatementAction(id: string): Promise<void> {
  await call(`/commission-statements/${encodeURIComponent(id)}/approve`, { method: 'POST' });
}

export async function payStatementAction(id: string, reference?: string): Promise<void> {
  await call(`/commission-statements/${encodeURIComponent(id)}/pay`, {
    method: 'POST',
    body: JSON.stringify(reference?.trim() ? { reference: reference.trim() } : {}),
  });
}

export async function approveAllStatementsAction(period: string): Promise<{ approved: number; failed: number }> {
  return call('/commission-statements/approve-all', { method: 'POST', body: JSON.stringify({ period }) });
}

export async function payAllStatementsAction(period: string, reference?: string): Promise<{ paid: number; failed: number }> {
  return call('/commission-statements/pay-all', {
    method: 'POST',
    body: JSON.stringify({ period, ...(reference?.trim() ? { reference: reference.trim() } : {}) }),
  });
}

export async function deleteStatementAction(id: string): Promise<void> {
  await call(`/commission-statements/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/** Archivo de la liquidación (Excel o PDF), para que el navegador lo descargue. */
export async function exportStatementAction(id: string, format: 'xlsx' | 'pdf'): Promise<ArrayBuffer> {
  const response = await fetch(`${SERVER_API_URL}/commission-statements/${encodeURIComponent(id)}/export?format=${format}`, {
    cache: 'no-store',
    headers: await authorizationHeaders(),
  });
  if (!response.ok) throw new Error(`No se pudo descargar el archivo (${response.status})`);
  return response.arrayBuffer();
}
