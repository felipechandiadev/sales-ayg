'use server';

import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import { SERVER_API_URL } from '@/lib/api/config';
import type { AuditFilters, AuditPage } from '../types/audit.types';

/** Una página de la auditoría. Solo la puede pedir un administrador (el backend lo exige). */
export async function getAuditLogsAction(filters: AuditFilters = {}): Promise<AuditPage> {
  const session = await getServerSession(authOptions);
  const token = session?.user?.accessToken;
  if (!token) throw new Error('Tu sesión ha expirado. Por favor, inicia sesión de nuevo.');

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.append(key, value);
  // Las fechas llegan como día (yyyy-mm-dd): "hasta" incluye todo ese día.
  if (filters.to && /^\d{4}-\d{2}-\d{2}$/.test(filters.to)) params.set('to', `${filters.to}T23:59:59.999`);

  const response = await fetch(`${SERVER_API_URL}/audit?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (response.status === 401) throw new Error('Tu sesión ha expirado. Por favor, inicia sesión de nuevo.');
  if (response.status === 403) throw new Error('Solo los administradores pueden ver la auditoría.');
  if (!response.ok) throw new Error(`Error del servidor: ${response.status}`);
  return response.json();
}
