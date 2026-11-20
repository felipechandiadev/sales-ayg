'use server';

import { authorizationHeaders } from '@/lib/auth/server-auth';
import { SERVER_API_URL } from '@/lib/api/config';

export type GoalMetric = 'SALES' | 'COLLECTION' | 'NEW_CUSTOMERS';
export type GoalStatus = 'ACHIEVED' | 'ON_TRACK' | 'AT_RISK' | 'BEHIND' | 'MISSED' | 'NOT_STARTED';

export interface GoalProgress {
  id: string;
  sellerId: string;
  period: string;
  metric: GoalMetric;
  actual: number;
  target: number;
  percent: number;
  projected: number;
  projectedPercent: number;
  daysElapsed: number;
  daysInMonth: number;
  status: GoalStatus;
}

export interface SellerGoalsView {
  sellerId: string;
  sellerName: string;
  goals: GoalProgress[];
}

export interface GoalsOverview {
  period: string;
  sellers: SellerGoalsView[];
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

export async function getGoalsAction(period: string): Promise<GoalsOverview> {
  return call<GoalsOverview>(`/seller-goals?period=${encodeURIComponent(period)}`);
}

export async function saveGoalAction(input: {
  sellerId: string;
  period: string;
  metric: GoalMetric;
  targetAmount: number;
}): Promise<GoalProgress> {
  return call<GoalProgress>('/seller-goals', { method: 'PUT', body: JSON.stringify(input) });
}

export async function saveGoalsBulkAction(
  period: string,
  goals: Array<{ sellerId: string; metric: GoalMetric; targetAmount: number }>,
): Promise<GoalProgress[]> {
  return call<GoalProgress[]>('/seller-goals/bulk', { method: 'PUT', body: JSON.stringify({ period, goals }) });
}

export async function deleteGoalAction(id: string): Promise<void> {
  await call(`/seller-goals/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function copyGoalsAction(fromPeriod: string, toPeriod: string): Promise<{ created: number }> {
  return call<{ created: number }>('/seller-goals/copy', {
    method: 'POST',
    body: JSON.stringify({ fromPeriod, toPeriod }),
  });
}
