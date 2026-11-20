'use server';

import { authorizationHeaders } from '@/lib/auth/server-auth';
import { SERVER_API_URL } from '@/lib/api/config';
import type { GoalProgress } from '@/features/seller-goals/actions/seller-goals.actions';

export type SellerHealth = 'ACHIEVED' | 'ON_TRACK' | 'AT_RISK' | 'BEHIND' | 'MISSED' | 'NOT_STARTED' | 'NO_GOALS';
export type CommissionType = 'SALES' | 'COLLECTION';

export interface DashboardSeller {
  sellerId: string;
  sellerName: string;
  ranking: number;
  netSales: number;
  previousNetSales: number;
  salesGrowthPercent: number | null;
  commission: {
    type: CommissionType;
    percentage: number;
    planName: string | null;
    planApplied: boolean;
    amount: number;
    previousAmount: number;
  };
  goals: GoalProgress[];
  health: SellerHealth;
  alerts: Array<{ goalId: string; metric: string; percent: number }>;
}

export interface CommissionDashboard {
  period: string;
  previousPeriod: string;
  summary: {
    netSales: number;
    previousNetSales: number;
    salesGrowthPercent: number | null;
    commission: number;
    previousCommission: number;
    commissionRatePercent: number | null;
    goalsTotal: number;
    goalsAchieved: number;
    goalsAtRisk: number;
    goalsBehind: number;
    alertsCount: number;
  };
  sellers: DashboardSeller[];
}

export interface SimulateInput {
  sellerId: string;
  period?: string;
  commissionType?: CommissionType;
  commissionPercentage?: number;
  /** Un id simula ese plan; null simula sin plan; omitirlo mantiene el actual. */
  commissionPlanId?: string | null;
}

export interface SimulationResult {
  sellerId: string;
  sellerName: string;
  period: string;
  current: { amount: number; type: CommissionType; percentage: number; planName: string | null };
  simulated: { amount: number; type: CommissionType; percentage: number; planName: string | null; planApplied: boolean };
  delta: number;
  deltaPercent: number | null;
  totalCommission: { current: number; simulated: number };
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

export async function getDashboardAction(period: string): Promise<CommissionDashboard> {
  return call<CommissionDashboard>(`/commission-dashboard?period=${encodeURIComponent(period)}`);
}

export async function simulateCommissionAction(input: SimulateInput): Promise<SimulationResult> {
  return call<SimulationResult>('/commission-dashboard/simulate', { method: 'POST', body: JSON.stringify(input) });
}
