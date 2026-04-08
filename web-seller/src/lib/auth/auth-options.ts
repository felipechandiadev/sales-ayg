import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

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
        console.log('[NextAuth] authorize credentials:', credentials);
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

          console.log('[NextAuth] backend login status:', response.status);

          if (!response.ok) {
            const text = await response.text();
            console.warn('[NextAuth] backend login failed response:', response.status, text);
            return null;
          }

          const data = await response.json();
          console.log('[NextAuth] backend login response (full user object):', JSON.stringify(data.user, null, 2));
          console.log('[NextAuth] data.user keys:', Object.keys(data.user || {}));

          if (!data.user || String(data.user.rol).toLowerCase() !== 'seller') {
            console.warn('[NextAuth] user is not seller or no user in response', { rol: data.user?.rol });
            return null;
          }

          // Use the correct UUID field - check all possible fields
          const userId = data.user.uuid || data.user.userId || data.user.sellerId || data.user.id;
          console.log('[NextAuth] Using userId for session:', userId);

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
  callbacks: {
    async jwt({ token, user }) {
      if (user && 'accessToken' in user) {
        token.accessToken = user.accessToken;
      }
      if (user && 'id' in user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.accessToken = token.accessToken;
        session.user.id = token.id as string | undefined;
      }
      return session;
    },
  },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60,
  },
  jwt: {
    secret: process.env.NEXTAUTH_SECRET || 'development-secret-key-change-in-production',
  },
  secret: process.env.NEXTAUTH_SECRET || 'development-secret-key-change-in-production',
};
