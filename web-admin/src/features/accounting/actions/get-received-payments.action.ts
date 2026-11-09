'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';
import type { Payment, ReceivedPaymentsResponse } from '../types/accounting.types';
import { SERVER_API_URL } from '@/lib/api/config';

export async function getReceivedPaymentsAction(): Promise<Payment[]> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      throw new Error('No autorizado');
    }

    const token = session.user.accessToken;
    if (!token) {
      throw new Error('Token no disponible');
    }

    const response = await fetch(
      `${SERVER_API_URL}/transactions/received-payments`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`);
    }

    const result = (await response.json()) as ReceivedPaymentsResponse;
    return result.data || [];
  } catch (error) {
    console.error('Error fetching received payments:', error);
    throw new Error(
      error instanceof Error ? error.message : 'Error al obtener los pagos recibidos'
    );
  }
}
