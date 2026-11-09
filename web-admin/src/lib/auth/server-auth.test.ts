import { describe, it, expect, vi, beforeEach } from 'vitest';

const { getServerSession } = vi.hoisted(() => ({ getServerSession: vi.fn() }));
vi.mock('next-auth/next', () => ({ getServerSession }));
vi.mock('@/lib/auth/auth-options', () => ({ authOptions: {} }));

import { authorizationHeaders } from '@/lib/auth/server-auth';

describe('authorizationHeaders (web-admin)', () => {
  beforeEach(() => getServerSession.mockReset());

  it('returns the session access token as a Bearer header', async () => {
    getServerSession.mockResolvedValue({ user: { accessToken: 'tok-123' } });
    await expect(authorizationHeaders()).resolves.toEqual({ Authorization: 'Bearer tok-123' });
  });

  it('refuses to call the backend without an authenticated session', async () => {
    getServerSession.mockResolvedValue(null);
    await expect(authorizationHeaders()).rejects.toThrow('No autenticado');
  });

  it('refuses when the session has no access token', async () => {
    getServerSession.mockResolvedValue({ user: { name: 'x' } });
    await expect(authorizationHeaders()).rejects.toThrow('No autenticado');
  });
});
