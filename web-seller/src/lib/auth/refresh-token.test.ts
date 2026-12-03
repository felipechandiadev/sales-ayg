import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { JWT } from 'next-auth/jwt';
import { accessTokenExpiry, refreshIfNeeded, revokeRefreshToken } from './refresh-token';

const jwtWithExp = (expSeconds: number) =>
  `h.${Buffer.from(JSON.stringify({ exp: expSeconds })).toString('base64url')}.s`;

const baseToken = (over: Partial<JWT> = {}): JWT => ({ id: 'u1', role: 'ADMIN', accessToken: 'old', refreshToken: 'r-old', accessTokenExpires: Date.now() - 1000, ...over });

describe('accessTokenExpiry', () => {
  it('lee exp en milisegundos y tolera valores inválidos', () => {
    expect(accessTokenExpiry(jwtWithExp(2000))).toBe(2_000_000);
    expect(accessTokenExpiry('basura')).toBe(0);
    expect(accessTokenExpiry(undefined)).toBe(0);
  });
});

describe('refreshIfNeeded', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  const ok = (access: string, refresh: string) => ({ ok: true, status: 200, json: async () => ({ access_token: access, refresh_token: refresh }) });

  it('no llama al backend mientras el access token está vigente', async () => {
    const token = baseToken({ accessTokenExpires: Date.now() + 5 * 60_000 });
    expect(await refreshIfNeeded(token, 'http://api')).toBe(token);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('renueva cuando venció y guarda los tokens nuevos', async () => {
    const newAccess = jwtWithExp(Math.floor(Date.now() / 1000) + 900);
    fetchMock.mockResolvedValueOnce(ok(newAccess, 'r-new-1'));
    const out = await refreshIfNeeded(baseToken({ refreshToken: 'r-a' }), 'http://api');
    expect(out).toMatchObject({ accessToken: newAccess, refreshToken: 'r-new-1', error: undefined });
    expect(out.accessTokenExpires).toBeGreaterThan(Date.now());
    expect(fetchMock).toHaveBeenCalledWith('http://api/auth/refresh', expect.objectContaining({ method: 'POST' }));
  });

  it('peticiones simultáneas con el mismo refresh token rotan una sola vez', async () => {
    fetchMock.mockResolvedValue(ok(jwtWithExp(Math.floor(Date.now() / 1000) + 900), 'r-new-2'));
    const results = await Promise.all([
      refreshIfNeeded(baseToken({ refreshToken: 'r-b' }), 'http://api'),
      refreshIfNeeded(baseToken({ refreshToken: 'r-b' }), 'http://api'),
      refreshIfNeeded(baseToken({ refreshToken: 'r-b' }), 'http://api'),
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(new Set(results.map((r) => r.refreshToken))).toEqual(new Set(['r-new-2']));
  });

  it('si el backend rechaza, marca el error y quita el access token', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) });
    const out = await refreshIfNeeded(baseToken({ refreshToken: 'r-c' }), 'http://api');
    expect(out.error).toBe('RefreshAccessTokenError');
    expect(out.accessToken).toBeUndefined();
    // Una vez marcado el error no se vuelve a intentar.
    await refreshIfNeeded(out, 'http://api');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('si el backend no responde, conserva la sesión y reintenta después', async () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    const token = baseToken({ refreshToken: 'r-d' });
    const out = await refreshIfNeeded(token, 'http://api');
    expect(out).toBe(token);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) });
    expect(await refreshIfNeeded(token, 'http://api')).toBe(token);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('revokeRefreshToken', () => {
  it('avisa al backend y no falla si no hay conexión', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);
    await expect(revokeRefreshToken('http://api', 'r-x')).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith('http://api/auth/logout', expect.anything());
    await revokeRefreshToken('http://api', undefined);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
