import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { logger } from '@/shared/utils/logger';
import { SERVER_API_URL } from '@/lib/api/config';
import { authCookies } from '@/lib/auth/cookies';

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
          };
        } catch (error) {
          console.error('Login error:', error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      // CRÍTICO: Cuando authorize devuelve user con accessToken,
      // DEBE guardarse aquí en el token JWT que se encriptará y enviará al navegador
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        token.role = (user as any).role;
        // ✅ ESTO ES CRÍTICO: Guardar accessToken del backend
        token.accessToken = (user as any).accessToken;
        
        logger.debug('[✅ NextAuth JWT Callback] Token updated:', {
          userId: token.id,
          hasAccessToken: !!token.accessToken,
          accessTokenLength: String(token.accessToken || '').length,
        });
      }
      return token;
    },
    async session({ session, token }) {
      // Propagar datos del token a la sesión que recibe el frontend
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        // ✅ Pasar accessToken del token JWT a la sesión
        (session.user as any).accessToken = token.accessToken;
        
        logger.debug('[✅ NextAuth Session Callback] Session populated:', {
          userId: session.user?.id,
          hasAccessToken: !!(session.user as any).accessToken,
        });
      }
      return session;
    },
  },
  pages: {
    signIn: '/',
  },
  cookies: authCookies,
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours - matches backend JWT expiresIn
  },
  jwt: {
    /**
     * CRITICAL: NEXTAUTH_SECRET must be configured in .env.local
     * Never use fallback defaults in production!
     *
     * Generate with: node -e "logger.debug(require('crypto').randomBytes(32).toString('hex'))"
     */
    secret: process.env.NEXTAUTH_SECRET,
    maxAge: 24 * 60 * 60, // 24 hours - matches backend JWT expiresIn
  },
  secret: process.env.NEXTAUTH_SECRET,
};
