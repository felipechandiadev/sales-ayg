'use server';

import { authorizationHeaders } from '@/lib/auth/server-auth';
import { SERVER_API_URL } from '@/lib/api/config';

export interface PlanTier {
  /** Cumplimiento de la meta (%) desde el que rige el tramo. */
  fromPercent: number;
  /** Porcentaje de comisión del tramo. */
  percentage: number;
}

export interface CommissionPlan {
  id: string;
  name: string;
  description: string | null;
  bonusAmount: number;
  tiers: PlanTier[];
  sellersCount: number;
}

export interface SavePlanInput {
  name: string;
  description?: string;
  bonusAmount: number;
  tiers: PlanTier[];
}

export interface PlanPreviewRow {
  attainmentPercent: number;
  base: number;
  amount: number;
  bonusApplied: boolean;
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

export async function getPlansAction(): Promise<CommissionPlan[]> {
  return call<CommissionPlan[]>('/commission-plans');
}

export async function createPlanAction(input: SavePlanInput): Promise<CommissionPlan> {
  return call<CommissionPlan>('/commission-plans', { method: 'POST', body: JSON.stringify(input) });
}

export async function updatePlanAction(id: string, input: SavePlanInput): Promise<CommissionPlan> {
  return call<CommissionPlan>(`/commission-plans/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(input) });
}

export async function deletePlanAction(id: string): Promise<void> {
  await call(`/commission-plans/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function previewPlanAction(input: { target: number; bonusAmount: number; tiers: PlanTier[] }): Promise<PlanPreviewRow[]> {
  return call<PlanPreviewRow[]>('/commission-plans/preview', { method: 'POST', body: JSON.stringify(input) });
}
