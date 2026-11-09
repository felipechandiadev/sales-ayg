import { describe, it, expect, vi, beforeEach } from 'vitest';

const { getServerSession } = vi.hoisted(() => ({ getServerSession: vi.fn() }));
vi.mock('next-auth', () => ({ getServerSession }));
vi.mock('@/lib/auth/auth-options', () => ({ authOptions: {} }));

import { authorizationHeaders } from '@/lib/auth/server-auth';

describe('authorizationHeaders (web-seller)', () => {
  beforeEach(() => getServerSession.mockReset());

  it('returns the session access token as a Bearer header', async () => {
    getServerSession.mockResolvedValue({ user: { accessToken: 'seller-tok' } });
    await expect(authorizationHeaders()).resolves.toEqual({ Authorization: 'Bearer seller-tok' });
  });

  it('refuses to call the backend without an authenticated session', async () => {
    getServerSession.mockResolvedValue(null);
    await expect(authorizationHeaders()).rejects.toThrow('No autenticado');
  });
});
