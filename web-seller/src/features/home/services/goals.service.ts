import { Session } from 'next-auth';

export type GoalMetric = 'SALES' | 'COLLECTION' | 'NEW_CUSTOMERS';
export type GoalStatus = 'ACHIEVED' | 'ON_TRACK' | 'AT_RISK' | 'BEHIND' | 'MISSED' | 'NOT_STARTED';

export interface SellerGoal {
  id: string;
  metric: GoalMetric;
  actual: number;
  target: number;
  /** Avance sobre la meta, en %. */
  percent: number;
  /** Cierre estimado del mes según el ritmo actual. */
  projected: number;
  status: GoalStatus;
}

const getBackendUrl = () => process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export const goalsService = {
  /** Metas del mes en curso del vendedor autenticado, con su avance. */
  async getMyGoals(session: Session | null): Promise<SellerGoal[]> {
    if (!session?.user?.accessToken) throw new Error('No authenticated user');

    const response = await fetch(`${getBackendUrl()}/seller-goals/me`, {
      headers: { Authorization: `Bearer ${session.user.accessToken}` },
    });
    if (!response.ok) throw new Error('Failed to load goals');

    const body = await response.json();
    return Array.isArray(body?.goals) ? body.goals : [];
  },
};
