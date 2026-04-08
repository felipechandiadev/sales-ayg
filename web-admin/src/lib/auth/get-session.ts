/**
 * Server-side session getter with improved error handling
 * Use this in server components to safely get the current user session
 */

import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth-options';
import { handleJWTError } from './handle-jwt-error';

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
    return handleJWTError(error);
  }
}
