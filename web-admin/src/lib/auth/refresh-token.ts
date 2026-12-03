import type { JWT } from 'next-auth/jwt';

/**
 * Renovación del access token con el refresh token del backend.
 *
 * El backend rota el refresh token en cada uso y, si recibe uno ya usado, cierra toda la sesión.
 * Varias peticiones de una misma página pueden llegar con el token vencido a la vez (y las del
 * servidor no pueden guardar la cookie nueva), así que el resultado de cada rotación se recuerda
 * un minuto: las demás peticiones reciben los mismos tokens en vez de reutilizar el viejo.
 */
const EXPIRY_SKEW_MS = 30_000;
const RESULT_TTL_MS = 60_000;

interface RotatedTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpires: number;
}

/** `null`: el backend rechazó el token (hay que volver a entrar). `'unavailable'`: no respondió (se reintenta luego). */
type RotationResult = RotatedTokens | null | 'unavailable';

const rotations = new Map<string, { at: number; promise: Promise<RotationResult> }>();

/** Momento (ms) en que vence un access token, leído de su claim `exp`. 0 si no se puede leer. */
export function accessTokenExpiry(accessToken: string | undefined): number {
  try {
    const payload = JSON.parse(Buffer.from(String(accessToken).split('.')[1], 'base64url').toString());
    return typeof payload.exp === 'number' ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

async function rotate(backendUrl: string, refreshToken: string): Promise<RotationResult> {
  const now = Date.now();
  for (const [key, entry] of rotations) if (now - entry.at > RESULT_TTL_MS) rotations.delete(key);

  const cached = rotations.get(refreshToken);
  if (cached) return cached.promise;

  const promise = (async () => {
    try {
      const response = await fetch(`${backendUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (response.status >= 500) return 'unavailable';
      if (!response.ok) return null;
      const data = await response.json();
      return {
        accessToken: data.access_token as string,
        refreshToken: data.refresh_token as string,
        accessTokenExpires: accessTokenExpiry(data.access_token),
      };
    } catch {
      return 'unavailable';
    }
  })();
  rotations.set(refreshToken, { at: now, promise });
  const result = await promise;
  if (!result || result === 'unavailable') rotations.delete(refreshToken);
  return result;
}

/** Devuelve el token tal cual si el access token sigue vigente; si venció, lo renueva o marca el error. */
export async function refreshIfNeeded(token: JWT, backendUrl: string): Promise<JWT> {
  if (token.error) return token;
  if (!token.refreshToken) return token;
  const expires = token.accessTokenExpires ?? 0;
  if (expires && Date.now() < expires - EXPIRY_SKEW_MS) return token;

  const rotated = await rotate(backendUrl, token.refreshToken);
  // El backend no respondió (reinicio, red): se conserva la sesión y se reintenta en la próxima lectura.
  if (rotated === 'unavailable') return token;
  if (!rotated) return { ...token, accessToken: undefined, error: 'RefreshAccessTokenError' };
  return { ...token, ...rotated, error: undefined };
}

/** Avisa al backend que la sesión terminó para que el refresh token deje de servir. */
export async function revokeRefreshToken(backendUrl: string, refreshToken: string | undefined): Promise<void> {
  if (!refreshToken) return;
  try {
    await fetch(`${backendUrl}/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  } catch {
    // Sin conexión con el backend: el token vence solo.
  }
}
