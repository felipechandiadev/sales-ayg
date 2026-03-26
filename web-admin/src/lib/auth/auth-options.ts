import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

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
            process.env.BACKEND_API_URL ||
            process.env.NEXT_PUBLIC_API_URL ||
            'http://localhost:3020';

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
      // Add user data and token to JWT on sign in
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        token.accessToken = (user as any).accessToken;
      }
      return token;
    },
    async session({ session, token }) {
      // Add user data to session
      if (session.user) {
        (session.user as any).id = token.id as string;
        (session.user as any).role = (token as any).role as string;
        (session.user as any).accessToken = (token as any).accessToken as string;
      }
      return session;
    },
  },
  pages: {
    signIn: '/',
  },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
  secret: process.env.NEXTAUTH_SECRET || 'ayg-sales-secret-key-2026',
};
