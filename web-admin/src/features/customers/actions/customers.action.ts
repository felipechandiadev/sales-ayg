'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import { logger } from '@/shared/utils/logger';
import { SERVER_API_URL } from '@/lib/api/config';

const API_URL = SERVER_API_URL;

export async function getCustomers(params: Record<string, unknown> = {}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.accessToken) throw new Error('No autenticado');

  // URLSearchParams throws if non-string/symbol values are passed (e.g. Symbols).
  const qp = new URLSearchParams();
  // paged=1: el backend responde { data, total, limit, offset } para la tabla con paginación real
  qp.append('paged', '1');
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'symbol') return; // skip
    qp.append(k, String(v));
  });
  const qs = qp.toString();
  const url = `${API_URL}/customers${qs ? `?${qs}` : ''}`;
  if (process.env.NODE_ENV === 'development') {
    logger.debug('[getCustomers] fetching', url);
  }
  const resp = await fetch(url, {
    headers: {
      Authorization: `Bearer ${session.user.accessToken}`,
      'Content-Type': 'application/json',
    },
    // disable caching so that queries like ?search=abc always fetch fresh data
    cache: 'no-store',
  });
  if (!resp.ok) throw new Error('Error al cargar clientes');
  const json = await resp.json();
  if (process.env.NODE_ENV === 'development') {
    logger.debug('[getCustomers] response', JSON.stringify(json, null, 2));
  }
  // backend currently returns plain array; wrap to {data,total}
  if (Array.isArray(json)) {
    return { data: json, total: json.length };
  }
  // otherwise assume already in shape
  return json;
}

export async function createCustomer(data: Record<string, unknown>) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.accessToken) throw new Error('No autenticado');

  // Remove undefined and null values before sending to backend
  const cleanData = Object.fromEntries(
    Object.entries(data).filter(([key, v]) => {
      const isValid = v !== undefined && v !== null && v !== '';
      if (!isValid) {
        logger.debug(`[createCustomer] Removing field "${key}" (value: ${JSON.stringify(v)})`);
      }
      return isValid;
    })
  );

  logger.debug('[createCustomer] Final payload:', JSON.stringify(cleanData, null, 2));
  logger.debug('[createCustomer] Payload fields:', Object.keys(cleanData));

  const resp = await fetch(`${API_URL}/customers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.user.accessToken}`,
    },
    body: JSON.stringify(cleanData),
  });

  if (!resp.ok) {
    const err = await resp.json();
    console.error('[createCustomer] Backend error:', err);
    throw new Error(err.message || 'Error al crear cliente');
  }

  return resp.json();
}

export async function updateCustomer(id: string, data: Record<string, unknown>) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.accessToken) throw new Error('No autenticado');

  const resp = await fetch(`${API_URL}/customers/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.user.accessToken}`,
    },
    body: JSON.stringify(data),
  });

  if (!resp.ok) {
    const err = await resp.json();
    throw new Error(err.message || 'Error al actualizar cliente');
  }
  return resp.json();
}

export async function deleteCustomer(id: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.accessToken) throw new Error('No autenticado');

  const resp = await fetch(`${API_URL}/customers/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${session.user.accessToken}`,
    },
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(err || 'Error al eliminar cliente');
  }
  return { success: true };
}
