import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { authorizationHeaders, getSession } = vi.hoisted(() => ({
  authorizationHeaders: vi.fn(),
  getSession: vi.fn(),
}));
vi.mock('@/lib/auth/server-auth', () => ({ authorizationHeaders }));
vi.mock('next-auth/react', () => ({ getSession }));

import { apiClient } from './client';
import { clearBrowserTokenCache } from './access-token';

const fetchMock = vi.fn();

function lastAuthHeader(): string | undefined {
  const init = fetchMock.mock.calls.at(-1)?.[1] as RequestInit;
  return (init.headers as Record<string, string>)['Authorization'];
}

describe('apiClient (web-admin)', () => {
  beforeEach(() => {
    fetchMock.mockReset().mockImplementation(async () =>
      new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    vi.stubGlobal('fetch', fetchMock);
    authorizationHeaders.mockReset();
    getSession.mockReset();
    clearBrowserTokenCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('uses an explicit token over the session', async () => {
    await apiClient.get('/x', 'explicit-token');
    expect(lastAuthHeader()).toBe('Bearer explicit-token');
    expect(authorizationHeaders).not.toHaveBeenCalled();
  });

  it('server side: sends the session token when none is passed', async () => {
    authorizationHeaders.mockResolvedValue({ Authorization: 'Bearer server-token' });
    await apiClient.get('/payments');
    expect(lastAuthHeader()).toBe('Bearer server-token');
  });

  it('server side: sends no Authorization header when there is no session, and does not throw', async () => {
    authorizationHeaders.mockRejectedValue(new Error('No autenticado'));
    await expect(apiClient.get('/health')).resolves.toEqual({ ok: true });
    expect(lastAuthHeader()).toBeUndefined();
  });

  it('browser side: sends the client session token', async () => {
    vi.stubGlobal('window', {});
    getSession.mockResolvedValue({ user: { accessToken: 'browser-token' } });
    await apiClient.get('/notifications');
    expect(lastAuthHeader()).toBe('Bearer browser-token');
    expect(authorizationHeaders).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('browser side: caches the session token for a short time', async () => {
    vi.stubGlobal('window', {});
    getSession.mockResolvedValue({ user: { accessToken: 'cached-token' } });
    await apiClient.get('/a');
    await apiClient.get('/b');
    expect(getSession).toHaveBeenCalledTimes(1);
    expect(lastAuthHeader()).toBe('Bearer cached-token');
    vi.unstubAllGlobals();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('keeps a manually set Authorization header and skips the session lookup', async () => {
    authorizationHeaders.mockResolvedValue({ Authorization: 'Bearer should-not-win' });
    await (apiClient as unknown as { request: (u: string, o: RequestInit) => Promise<unknown> }).request('/y', {
      headers: { Authorization: 'Bearer manual' },
    });
    expect(lastAuthHeader()).toBe('Bearer manual');
    expect(authorizationHeaders).not.toHaveBeenCalled();
  });
});
