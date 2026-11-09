import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';

/**
 * Authorization header for server-side calls to the backend.
 * Every backend route requires a JWT, so server actions must forward the
 * session token. Throws when there is no authenticated session.
 */
export async function authorizationHeaders(): Promise<Record<string, string>> {
  const session = await getServerSession(authOptions);
  const token = (session?.user as { accessToken?: string } | undefined)?.accessToken;
  if (!token) throw new Error('No autenticado');
  return { Authorization: `Bearer ${token}` };
}
