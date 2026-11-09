import { hashPassword, verifyPassword, isPasswordHash } from '../src/shared/utils/password.util';

describe('password hashing', () => {
  it('stores a bcrypt hash that is not the plain password', async () => {
    const hash = await hashPassword('s3cret-pass');
    expect(isPasswordHash(hash)).toBe(true);
    expect(hash).not.toContain('s3cret-pass');
  });

  it('verifies the right password and rejects a wrong one for hashed values', async () => {
    const hash = await hashPassword('s3cret-pass');
    expect(await verifyPassword('s3cret-pass', hash)).toEqual({ valid: true, needsRehash: false });
    expect((await verifyPassword('wrong', hash)).valid).toBe(false);
  });

  it('accepts a legacy plaintext value once and asks for a rehash', async () => {
    expect(await verifyPassword('legacy-pass', 'legacy-pass')).toEqual({ valid: true, needsRehash: true });
    expect((await verifyPassword('other', 'legacy-pass')).valid).toBe(false);
  });
});
