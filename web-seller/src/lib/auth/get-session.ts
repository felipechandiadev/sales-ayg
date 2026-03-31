import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth-options';

export async function getSession() {
  try {
    return await getServerSession(authOptions);
  } catch (error) {
    console.error('[Auth] getSession error', error);
    return null;
  }
}
