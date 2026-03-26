'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import type { Account } from '../types/account.types';

const BACKEND_API_URL =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:3020';

export async function getChartOfAccountsAction(): Promise<Account[]> {
  try {
    console.log('[getChartOfAccountsAction] Starting...');
    const session = await getServerSession(authOptions);

    if (!session) {
      console.error('[getChartOfAccountsAction] No session found');
      throw new Error('Usuario no autenticado. Por favor, inicia sesión.');
    }

    if (!session.user) {
      console.error('[getChartOfAccountsAction] No user in session');
      throw new Error('Usuario no encontrado en la sesión.');
    }

    const token = (session.user as any).accessToken;
    if (!token) {
      console.error('[getChartOfAccountsAction] No access token in session', { user: session.user });
      throw new Error('Token de acceso no disponible. Por favor, inicia sesión de nuevo.');
    }

    const url = `${BACKEND_API_URL}/accounting/accounts`;
    console.log(`[getChartOfAccountsAction] Fetching from: ${url}`);
    console.log(`[getChartOfAccountsAction] BACKEND_API_URL: ${BACKEND_API_URL}`);
    console.log(`[getChartOfAccountsAction] Token present: yes`);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      next: { revalidate: 5 * 60 }, // Cache for 5 minutes
    });

    console.log(`[getChartOfAccountsAction] Response status: ${response.status} ${response.statusText}`);

    if (response.status === 404) {
      console.warn('[getChartOfAccountsAction] Chart of accounts not found (404). Trying to initialize...');
      const initUrl = `${BACKEND_API_URL}/accounting/init`;
      console.log(`[getChartOfAccountsAction] Initializing at: ${initUrl}`);
      
      const initializeResponse = await fetch(initUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      console.log(`[getChartOfAccountsAction] Init response status: ${initializeResponse.status} ${initializeResponse.statusText}`);

      if (!initializeResponse.ok) {
        const initErrorText = await initializeResponse.text();
        console.error(
          `[getChartOfAccountsAction] Failed to initialize chart of accounts: ${initializeResponse.status} ${initializeResponse.statusText}`,
          initErrorText,
        );
        throw new Error(`No se puede inicializar plan de cuentas (status ${initializeResponse.status})`);
      }

      // Retry fetch after initialization
      console.log(`[getChartOfAccountsAction] Retrying fetch after init...`);
      const response2 = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        next: { revalidate: 5 * 60 },
      });

      console.log(`[getChartOfAccountsAction] Retry response status: ${response2.status} ${response2.statusText}`);

      if (!response2.ok) {
        const errorText = await response2.text();
        console.error(`[getChartOfAccountsAction] Backend error after init: ${response2.status} ${response2.statusText}`, errorText);
        throw new Error(`Error del servidor (${response2.status}): ${response2.statusText}`);
      }

      const data2 = await response2.json();
      console.log(`[getChartOfAccountsAction] Retry successful! Got ${Array.isArray(data2) ? data2.length : 1} items`);
      return Array.isArray(data2) ? data2 : [data2];
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[getChartOfAccountsAction] Backend error: ${response.status} ${response.statusText}`, errorText);
      throw new Error(`Error del servidor (${response.status}): ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`[getChartOfAccountsAction] Success! Got ${Array.isArray(data) ? data.length : 1} accounts`);
    return Array.isArray(data) ? data : [data];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
    console.error('[getChartOfAccountsAction] Error fetching chart of accounts:', errorMessage);
    throw new Error(errorMessage);
  }
}

export async function getAccountBalanceAction(accountId: string): Promise<{ accountId: string; balance: number }> {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accessToken) {
      throw new Error('No autenticado - Token no disponible');
    }

    const response = await fetch(`${BACKEND_API_URL}/accounting/accounts/${accountId}/balance`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.accessToken}`,
      },
      next: { revalidate: 1 * 60 }, // Cache for 1 minute
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch account balance: ${response.statusText}`);
    }

    return response.json();
  } catch (error) {
    console.error('Error fetching account balance:', error);
    throw error;
  }
}
