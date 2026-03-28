'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/auth-options';
import type { Sale, SalesResponse } from '../types/accounting.types';

export async function getSalesAction(): Promise<Sale[]> {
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
      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020'}/transactions/sales`,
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

    const result = (await response.json()) as SalesResponse;
    return result.data || [];
  } catch (error) {
    console.error('Error fetching sales:', error);
    throw new Error(
      error instanceof Error ? error.message : 'Error al obtener las ventas'
    );
  }
}
