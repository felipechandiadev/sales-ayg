import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';
import { logger } from '@/shared/utils/logger';

const API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export async function GET(request: Request, { params }: { params: any }) {
  try {
    const session = await getServerSession(authOptions as any);
    const s: any = session;
    logger.debug('[api/transactions/[id]] session present:', !!s);

    // Prefer user session token, but allow a server-side service token for dev/test.
    const serviceToken = process.env.BACKEND_SERVICE_TOKEN;
    const token = s?.user?.accessToken ?? serviceToken;
    if (!token) {
      console.warn('[api/transactions/[id]] no session or service token available');
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // params can be a Promise in some Next versions; resolve if necessary
    const resolvedParams = params && typeof params.then === 'function' ? await params : params;
    const id = resolvedParams?.id;
    if (!id) {
      console.warn('[api/transactions/[id]] missing id param', resolvedParams);
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }

    let res;
    try {
      res = await fetch(`${API_URL}/transactions/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      });
    } catch (fetchErr) {
      console.error('[api/transactions/[id]] fetch to backend failed', fetchErr);
      return NextResponse.json({ error: 'Backend fetch failed' }, { status: 502 });
    }

    const text = await res.text();
    if (!res.ok) {
      console.error('[api/transactions/[id]] backend returned error', { status: res.status, body: text });
      // Try to return backend error body as JSON if possible
      try {
        const parsed = JSON.parse(text);
        return NextResponse.json(parsed, { status: res.status });
      } catch {
        return NextResponse.json({ error: text }, { status: res.status });
      }
    }

    try {
      const data = JSON.parse(text);
      return NextResponse.json(data);
    } catch (parseErr) {
      console.error('[api/transactions/[id]] failed parsing backend JSON', parseErr, text);
      return NextResponse.json({ error: 'Invalid backend response' }, { status: 502 });
    }
  } catch (err: any) {
    console.error('[api/transactions/[id]] Error', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
