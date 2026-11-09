/**
 * Token de acceso para llamar al backend desde el código que corre en el servidor o en el navegador.
 *
 * El apiClient se importa desde servicios que usan tanto componentes de cliente como acciones de servidor,
 * así que el origen del token depende del entorno:
 * - Servidor: la sesión de NextAuth del request (vía authorizationHeaders).
 * - Navegador: la sesión del cliente (getSession de next-auth/react), cacheada unos segundos.
 *
 * Devuelve undefined si no hay sesión; el llamador decide si eso es un error.
 */

const BROWSER_TTL_MS = 30_000;

let browserCache: { token: string | undefined; at: number } | null = null;

export async function resolveAccessToken(): Promise<string | undefined> {
  if (typeof window === 'undefined') {
    try {
      const { authorizationHeaders } = await import('@/lib/auth/server-auth');
      const { Authorization } = await authorizationHeaders();
      return Authorization.replace(/^Bearer /, '');
    } catch {
      return undefined;
    }
  }

  const now = Date.now();
  if (browserCache && now - browserCache.at < BROWSER_TTL_MS) {
    return browserCache.token;
  }

  try {
    const { getSession } = await import('next-auth/react');
    const session = await getSession();
    const token = (session?.user as { accessToken?: string } | undefined)?.accessToken;
    browserCache = { token, at: now };
    return token;
  } catch {
    return undefined;
  }
}

/** Solo para tests y para cerrar sesión: olvida el token cacheado del navegador. */
export function clearBrowserTokenCache(): void {
  browserCache = null;
}
