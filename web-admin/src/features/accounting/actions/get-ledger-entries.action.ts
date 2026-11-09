'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import type { LedgerEntry, LedgerResponse } from '../types/accounting.types';
import { logger } from '@/shared/utils/logger';

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:3020';

export async function getLedgerEntriesAction(
  options?: {
    accountCode?: string;
    from?: string;
    to?: string;
  },
): Promise<LedgerResponse> {
  try {
    logger.debug('[getLedgerEntriesAction] Starting...');
    const session = await getServerSession(authOptions);

    logger.debug('[getLedgerEntriesAction] Session:', {
      hasSession: !!session,
      hasUser: !!session?.user,
      userName: (session?.user as any)?.name,
      hasAccessToken: !!((session?.user as any)?.accessToken),
      tokenlength: ((session?.user as any)?.accessToken || '').length,
    });

    if (!session) {
      console.error('[getLedgerEntriesAction] No session found');
      throw new Error('Usuario no autenticado. Por favor, inicia sesión.');
    }

    if (!session.user) {
      console.error('[getLedgerEntriesAction] No user in session');
      throw new Error('Usuario no encontrado en la sesión.');
    }

    const token = (session.user as any).accessToken;
    if (!token) {
      console.error('[getLedgerEntriesAction] No access token in session', { user: session.user });
      throw new Error('Token de acceso no disponible. Por favor, inicia sesión de nuevo.');
    }

    // Build query string
    const params = new URLSearchParams();
    if (options?.accountCode) params.append('accountCode', options.accountCode);
    if (options?.from) params.append('from', options.from);
    if (options?.to) params.append('to', options.to);

    const queryString = params.toString();
    const url = `${BACKEND_API_URL}/accounting/ledger-entries${queryString ? `?${queryString}` : ''}`;
    
    logger.debug(`[getLedgerEntriesAction] Fetching from: ${url}`);
    logger.debug(`[getLedgerEntriesAction] BACKEND_API_URL: ${BACKEND_API_URL}`);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      next: { revalidate: 5 * 60 }, // Cache for 5 minutes
    });

    if (response.status === 401) {
      console.error('[getLedgerEntriesAction] Unauthorized (401)');
      throw new Error('Tu sesión ha expirado. Por favor, inicia sesión de nuevo.');
    }

    if (response.status === 404) {
      console.error('[getLedgerEntriesAction] Endpoint not found (404)');
      throw new Error('El servicio está temporalmente no disponible.');
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[getLedgerEntriesAction] Response error:', {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
      });
      throw new Error(
        `Error del servidor: ${response.status} ${response.statusText}`,
      );
    }

    const data = await response.json();
    logger.debug('[getLedgerEntriesAction] Success:', {
      entryCount: data.entries?.length || 0,
      hasTotals: !!data.totals,
    });

    return data;
  } catch (error) {
    console.error('[getLedgerEntriesAction] Error:', error);
    throw error;
  }
}
