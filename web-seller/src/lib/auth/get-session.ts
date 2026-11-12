/**
 * Server-side session getter with improved error handling
 * Use this in server components to safely get the current user session
 * 
 * This handles JWT decryption failures gracefully by:
 * 1. Catching JWEDecryptionFailed errors (old cookies with wrong secret)
 * 2. Removing invalid session cookies
 * 3. Returning null to allow the user to log in fresh
 */

import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth-options';
import { handleJWTError } from './handle-jwt-error';
import { cookies } from 'next/headers';
import { authCookies } from './cookies';

export async function getSession() {
  try {
    const session = await getServerSession(authOptions);
    return session;
  } catch (error) {
    // Log detailed error information for debugging
    console.error('[Auth] getSession failed:', {
      error: String(error),
      type: error instanceof Error ? error.name : typeof error,
      message: error instanceof Error ? error.message : String(error),
      timestamp: new Date().toISOString(),
    });

    // Handle JWT-specific errors gracefully
    const result = handleJWTError(error);
    
    // 🔥 CRÍTICO: Si hay un error de desencriptación, limpiar las cookies de sesión
    // Esto previene que NextAuth continúe intentando desencriptar cookies viejas
    if (error instanceof Error && error.message.includes('decryption operation failed')) {
      console.warn('[Auth] Clearing invalid session cookies due to decryption error');
      try {
        const cookieStore = await cookies();
        // Eliminar cookies de NextAuth que podrían estar corruptas
        cookieStore.delete(authCookies.sessionToken.name);
        cookieStore.delete(authCookies.csrfToken.name);
        cookieStore.delete(authCookies.callbackUrl.name);
        // También intentar eliminar todas las cookies que empiezan con "next-auth"
        // (podría haber variantes según la configuración)
      } catch (e) {
        console.warn('[Auth] Could not clear session cookies:', e);
      }
    }
    
    return result;
  }
}
