import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { logger } from '@/shared/utils/logger';
import { authCookies } from '@/lib/auth/cookies';

declare module 'next-auth' {
  interface User {
    accessToken?: string;
    id?: string;
  }
  interface Session {
    user: {
      id?: string;
      email?: string | null;
      name?: string | null;
      image?: string | null;
      accessToken?: string;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    accessToken?: string;
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        userName: { label: 'Usuario (tipo seller)', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        logger.debug('[NextAuth] authorize credentials:', credentials);
        if (!credentials?.userName || !credentials?.password) {
          console.warn('[NextAuth] Missing username or password');
          return null;
        }

        const backendUrl = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

        try {
          const response = await fetch(`${backendUrl}/auth/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              userName: credentials.userName,
              pass: credentials.password,
            }),
          });

          logger.debug('[NextAuth] backend login status:', response.status);

          if (!response.ok) {
            const text = await response.text();
            console.warn('[NextAuth] backend login failed response:', response.status, text);
            return null;
          }

          const data = await response.json();
          logger.debug('[NextAuth] backend login response (full user object):', JSON.stringify(data.user, null, 2));
          logger.debug('[NextAuth] data.user keys:', Object.keys(data.user || {}));

          if (!data.user || String(data.user.rol).toLowerCase() !== 'seller') {
            console.warn('[NextAuth] user is not seller or no user in response', { rol: data.user?.rol });
            return null;
          }

          // Use the correct UUID field - check all possible fields
          const userId = data.user.uuid || data.user.userId || data.user.sellerId || data.user.id;
          logger.debug('[NextAuth] Using userId for session:', userId);

          return {
            id: userId, // This should be the UUID
            name: data.user.userName || data.user.name || data.user.email,
            email: data.user.mail || data.user.email,
            role: data.user.rol,
            accessToken: data.access_token || data.token,
          };
        } catch (error) {
          console.error('Login failed:', error);
          return null;
        }
      },
    }),
  ],
  pages: {
    signIn: '/login',
  },
  cookies: authCookies,
  callbacks: {
    async jwt({ token, user }) {
      // Al iniciar sesión, authorize devuelve el usuario con el token del backend.
      if (user) {
        logger.debug('[✅ JWT Callback] User received from authorize:', {
          id: user.id,
          name: user.name,
          role: (user as any).role,
          hasAccessToken: !!(user as any).accessToken,
        });
        
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        token.role = (user as any).role;
        // El token del backend se guarda en el JWT y de ahí pasa a la sesión.
        token.accessToken = (user as any).accessToken;
        
        logger.debug('[✅ JWT Callback] Token updated with backend accessToken:', {
          hasAccessToken: !!token.accessToken,
          tokenLength: String(token.accessToken || '').length,
        });
      }
      return token;
    },
    async session({ session, token }) {
      // Pasar token JWT (con accessToken) a la sesión del navegador
      if (session.user) {
        session.user.id = (token.id as string | undefined) || session.user.id;
        session.user.email = (token.email as string | undefined) || session.user.email;
        session.user.name = (token.name as string | undefined) || session.user.name;
        (session.user as any).role = token.role;
        // ✅ Pasar accessToken del backend a la sesión
        (session.user as any).accessToken = token.accessToken;
        
        logger.debug('[✅ Session Callback] Session populated with backend token:', {
          userId: session.user?.id,
          hasAccessToken: !!(session.user as any).accessToken,
        });
      }
      return session;
    },
  },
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
