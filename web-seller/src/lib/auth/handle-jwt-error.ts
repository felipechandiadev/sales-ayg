import { logger } from '@/shared/utils/logger';
/**
 * JWT Error Handler
 * Provides detailed error handling and recovery for NextAuth JWT errors
 */

export function handleJWTError(error: unknown) {
  const errorMessage = String(error).toLowerCase();
  const errorObj = error instanceof Error ? error : new Error(String(error));

  // JWT Decryption Errors
  if (
    errorMessage.includes('decryption operation failed') ||
    errorMessage.includes('unable to decrypt')
  ) {
    console.error(
      '[JWT_DECRYPTION_ERROR] Failed to decrypt session token.\n' +
      'Possible causes:\n' +
      '1. NEXTAUTH_SECRET is not configured in .env.local\n' +
      '2. NEXTAUTH_SECRET was changed after token was created\n' +
      '3. Session token is corrupted or tampered\n' +
      '4. Different servers using different secrets\n' +
      'Solution: Ensure NEXTAUTH_SECRET is set consistently'
    );
    return null;
  }

  // Invalid Signature Errors
  if (
    errorMessage.includes('invalid signature') ||
    errorMessage.includes('jwt malformed')
  ) {
    console.error(
      '[JWT_INVALID_SIGNATURE_ERROR] Session token signature is invalid.\n' +
      'This usually means the token was created with a different secret.\n' +
      'User will need to login again.'
    );
    return null;
  }

  // Token Expired
  if (errorMessage.includes('token expired')) {
    logger.debug('[JWT_EXPIRED] Session token has expired. User needs to login again.');
    return null;
  }

  // Generic JWT Error
  if (
    errorMessage.includes('jwt') ||
    errorMessage.includes('token') ||
    errorMessage.includes('session')
  ) {
    console.error('[JWT_ERROR]', {
      name: errorObj.name,
      message: errorObj.message,
      type: typeof error,
    });
    return null;
  }

  // Re-throw if not a known JWT error
  throw error;
}
