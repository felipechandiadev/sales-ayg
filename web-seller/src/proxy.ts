import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { authCookies } from '@/lib/auth/cookies';

const publicPaths = ['/login', '/api/auth', '/logo.svg', '/favicon.ico', '/manifest.json', '/sw.js'];

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (publicPaths.some(p => path.startsWith(p))) {
    return NextResponse.next();
  }

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
    cookieName: authCookies.sessionToken.name,
  });

  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!public|_next|api/auth).*)'],
};
