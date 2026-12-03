'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import type { AccountsReceivableResponse } from '../types/accounting.types';
import { logger } from '@/shared/utils/logger';
import { SERVER_API_URL } from '@/lib/api/config';

const BACKEND_API_URL = SERVER_API_URL;

export async function getAccountsReceivableAction(
  query: { page?: string; limit?: string; sortField?: string; sort?: string } = {},
): Promise<AccountsReceivableResponse> {
  try {
    logger.debug('[getAccountsReceivableAction] Starting...');
    const session = await getServerSession(authOptions);

    logger.debug('[getAccountsReceivableAction] Session:', {
      hasSession: !!session,
      hasUser: !!session?.user,
      userName: (session?.user as any)?.name,
      hasAccessToken: !!((session?.user as any)?.accessToken),
      tokenlength: ((session?.user as any)?.accessToken || '').length,
    });

    if (!session) {
      console.error('[getAccountsReceivableAction] No session found');
      throw new Error('Usuario no autenticado. Por favor, inicia sesión.');
    }

    if (!session.user) {
      console.error('[getAccountsReceivableAction] No user in session');
      throw new Error('Usuario no encontrado en la sesión.');
    }

    const token = (session.user as any).accessToken;
    if (!token) {
      console.error('[getAccountsReceivableAction] No access token in session', { user: session.user });
      throw new Error('Token de acceso no disponible. Por favor, inicia sesión de nuevo.');
    }

    // Siempre se pide paginado: sin page/limit el servidor devuelve todo (eso es para los reportes).
    const params = new URLSearchParams({ page: query.page || '1', limit: query.limit || '25' });
    if (query.sortField) params.set('sortField', query.sortField);
    if (query.sort) params.set('sort', query.sort);
    const url = `${BACKEND_API_URL}/transactions/pending-payments-summary?${params.toString()}`;
    logger.debug(`[getAccountsReceivableAction] Fetching from: ${url}`);
    logger.debug(`[getAccountsReceivableAction] BACKEND_API_URL: ${BACKEND_API_URL}`);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store', // cada página se pide al servidor: no se cachea
    });

    if (response.status === 401) {
      console.error('[getAccountsReceivableAction] Unauthorized (401)');
      throw new Error('Tu sesión ha expirado. Por favor, inicia sesión de nuevo.');
    }

    if (response.status === 404) {
      console.error('[getAccountsReceivableAction] Endpoint not found (404)');
      throw new Error('El servicio está temporalmente no disponible.');
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[getAccountsReceivableAction] Response error:', {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
      });
      throw new Error(
        `Error del servidor: ${response.status} ${response.statusText}`,
      );
    }

    const data = await response.json();
    logger.debug('[getAccountsReceivableAction] Success:', {
      itemCount: data.data?.length || 0,
      timestamp: data.timestamp,
    });

    return data;
  } catch (error) {
    console.error('[getAccountsReceivableAction] Error:', error);
    throw error;
  }
}
