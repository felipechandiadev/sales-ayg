import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { logger } from '@/shared/utils/logger';
import { SERVER_API_URL } from '@/lib/api/config';
import { authCookies } from '@/lib/auth/cookies';
import { accessTokenExpiry, refreshIfNeeded, revokeRefreshToken } from '@/lib/auth/refresh-token';

/** Igual que el refresh token del backend (7 días): mientras exista, la sesión se puede renovar. */
const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        userName: { label: 'Usuario', type: 'text' },
        password: { label: 'Contraseña', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.userName || !credentials?.password) {
          throw new Error('Credenciales inválidas');
        }

        try {
          // Call backend API
          const backendUrl =
            SERVER_API_URL;

          const password = credentials.password || (credentials as any).pass || '';

          const response = await fetch(`${backendUrl}/auth/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              userName: credentials.userName,
              pass: password,
            }),
          });

          if (!response.ok) {
            const details = await response.text();
            console.error('Login failed:', {
              status: response.status,
              statusText: response.statusText,
              body: details,
              attemptedUserName: credentials.userName,
            });
            throw new Error('Credenciales inválidas');
          }

          const data = await response.json();

          // Return user object with token
          return {
            id: data.user.id,
            name: data.user.userName,
            email: data.user.mail,
            role: data.user.rol,
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
          };
        } catch (error) {
          console.error('Login error:', error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      // Al iniciar sesión, authorize devuelve el usuario con los tokens del backend; se guardan en el
      // JWT de NextAuth (cookie cifrada). Después, cada lectura de la sesión renueva el access token si venció.
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        token.role = user.role;
        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
        token.accessTokenExpires = accessTokenExpiry(user.accessToken);
        token.error = undefined;
        
        logger.debug('[✅ NextAuth JWT Callback] Token updated:', {
          userId: token.id,
          hasAccessToken: !!token.accessToken,
          accessTokenLength: String(token.accessToken || '').length,
        });
        return token;
      }
      return refreshIfNeeded(token, SERVER_API_URL);
    },
    async session({ session, token }) {
      // Propagar datos del token a la sesión que recibe el frontend
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        // ✅ Pasar accessToken del token JWT a la sesión
        session.user.accessToken = token.accessToken as string;
        session.error = token.error;
        
        logger.debug('[✅ NextAuth Session Callback] Session populated:', {
          userId: session.user?.id,
          hasAccessToken: !!session.user.accessToken,
        });
      }
      return session;
    },
  },
  events: {
    async signOut({ token }) {
      await revokeRefreshToken(SERVER_API_URL, token.refreshToken);
    },
  },
  pages: {
    signIn: '/',
  },
  cookies: authCookies,
  session: {
    strategy: 'jwt',
    maxAge: SESSION_MAX_AGE,
  },
  jwt: {
    /**
     * CRITICAL: NEXTAUTH_SECRET must be configured in .env.local
     * Never use fallback defaults in production!
     *
     * Generate with: node -e "logger.debug(require('crypto').randomBytes(32).toString('hex'))"
     */
    secret: process.env.NEXTAUTH_SECRET,
    maxAge: SESSION_MAX_AGE,
  },
  secret: process.env.NEXTAUTH_SECRET,
};
