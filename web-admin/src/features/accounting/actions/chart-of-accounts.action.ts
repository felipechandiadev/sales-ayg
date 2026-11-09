'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import type { Account } from '../types/account.types';
import { logger } from '@/shared/utils/logger';
import { SERVER_API_URL } from '@/lib/api/config';

const BACKEND_API_URL = SERVER_API_URL;

export async function getChartOfAccountsAction(): Promise<Account[]> {
  try {
    logger.debug('[getChartOfAccountsAction] Starting...');
    const session = await getServerSession(authOptions);

    logger.debug('[getChartOfAccountsAction] Session:', {
      hasSession: !!session,
      hasUser: !!session?.user,
      userName: (session?.user as any)?.name,
      hasAccessToken: !!((session?.user as any)?.accessToken),
      tokenlength: ((session?.user as any)?.accessToken || '').length,
    });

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
    logger.debug(`[getChartOfAccountsAction] Fetching from: ${url}`);
    logger.debug(`[getChartOfAccountsAction] BACKEND_API_URL: ${BACKEND_API_URL}`);
    logger.debug(`[getChartOfAccountsAction] Token present: yes (length: ${token.length})`);
    logger.debug(`[getChartOfAccountsAction] Token first 20 chars: ${token.substring(0, 20)}...`);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      next: { revalidate: 5 * 60 }, // Cache for 5 minutes
    });

    logger.debug(`[getChartOfAccountsAction] Response status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[getChartOfAccountsAction] Backend error: ${response.status} ${response.statusText}`, errorText);
      throw new Error(`Error del servidor (${response.status}): ${response.statusText}`);
    }

    const data = await response.json();
    logger.debug(`[getChartOfAccountsAction] Success! Got ${Array.isArray(data) ? data.length : 1} accounts`);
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
