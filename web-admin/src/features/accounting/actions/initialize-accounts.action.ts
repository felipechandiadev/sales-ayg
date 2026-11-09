'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import { SERVER_API_URL } from '@/lib/api/config';

const BACKEND_API_URL = SERVER_API_URL;

export async function initializeChartOfAccountsAction() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      throw new Error('No autenticado - Token no disponible');
    }

    const response = await fetch(`${BACKEND_API_URL}/accounting/init`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.accessToken}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Backend error: ${response.status} ${errorText}`);
      throw new Error(`Failed to initialize chart of accounts: ${response.statusText}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : [data];
  } catch (error) {
    console.error('Error initializing chart of accounts:', error);
    throw error;
  }
}
