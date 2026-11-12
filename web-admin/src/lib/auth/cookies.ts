import type { NextAuthOptions } from 'next-auth';

/**
 * Cookies con nombre propio para web-admin.
 *
 * Las cookies no se aíslan por puerto: web-admin (3021) y web-seller (3022) en
 * `localhost` compartían `next-auth.session-token` y se cerraban la sesión entre sí.
 */
const secure = (process.env.NEXTAUTH_URL ?? '').startsWith('https://');
const options = { httpOnly: true, sameSite: 'lax', path: '/', secure } as const;

export const authCookies = {
  sessionToken: { name: 'ayg-admin.session-token', options },
  callbackUrl: { name: 'ayg-admin.callback-url', options: { ...options, httpOnly: false } },
  csrfToken: { name: 'ayg-admin.csrf-token', options },
} satisfies NonNullable<NextAuthOptions['cookies']>;
