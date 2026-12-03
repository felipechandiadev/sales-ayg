'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';
import type { Payment, ReceivedPaymentsResponse } from '../types/accounting.types';
import { SERVER_API_URL } from '@/lib/api/config';

export async function getReceivedPaymentsAction(
  query: { page?: string; limit?: string } = {},
): Promise<{ data: Payment[]; total: number }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      throw new Error('No autorizado');
    }

    const token = session.user.accessToken;
    if (!token) {
      throw new Error('Token no disponible');
    }

    const params = new URLSearchParams();
    if (query.page) params.set('page', query.page);
    if (query.limit) params.set('limit', query.limit);
    const qs = params.toString();

    const response = await fetch(
      `${SERVER_API_URL}/transactions/received-payments${qs ? `?${qs}` : ''}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      }
    );

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }

    const result = (await response.json()) as ReceivedPaymentsResponse;
    const data = result.data || [];
    return { data, total: result.total ?? data.length };
  } catch (error) {
    console.error('Error fetching received payments:', error);
    throw new Error(
      error instanceof Error ? error.message : 'Error al obtener los pagos recibidos'
    );
  }
}
