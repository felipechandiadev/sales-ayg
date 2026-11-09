import * as bcrypt from 'bcryptjs';

const BCRYPT_PATTERN = /^\$2[aby]\$\d{2}\$/;
const COST = 12;

export function isPasswordHash(stored: string): boolean {
  return BCRYPT_PATTERN.test(stored);
}

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, COST);
}

/**
 * Checks a password against the stored value.
 *
 * Accounts created before hashing was introduced still hold plaintext. Such a
 * value is accepted once, and `needsRehash` tells the caller to store a hash
 * for it. Hashed values are verified with bcrypt and never need a rehash.
 */
export async function verifyPassword(
  plain: string,
  stored: string,
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (isPasswordHash(stored)) {
    return { valid: await bcrypt.compare(plain, stored), needsRehash: false };
  }
  const valid = plain === stored;
  return { valid, needsRehash: valid };
}
