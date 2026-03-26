import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth/auth-options';

const API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const id = body?.id;
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const session = await getServerSession(authOptions as any);
    const s: any = session;
    const serviceToken = process.env.BACKEND_SERVICE_TOKEN;
    const token = s?.user?.accessToken ?? serviceToken;
    if (!token) {
      console.warn('[api/transactions/detail] No token available. Session:', !!session, 'Token in session:', !!s?.user?.accessToken, 'Service token:', !!serviceToken);
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const res = await fetch(`${API_URL}/transactions/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });

    const text = await res.text();
    if (!res.ok) {
      console.error('[api/transactions/detail] Backend error:', {
        status: res.status,
        statusText: res.statusText,
        body: text.substring(0, 200),
        transactionId: id,
      });
      try {
        return NextResponse.json(JSON.parse(text), { status: res.status });
      } catch {
        return NextResponse.json({ error: text }, { status: res.status });
      }
    }

    try {
      return NextResponse.json(JSON.parse(text));
    } catch {
      return NextResponse.json({ error: 'Invalid backend response' }, { status: 502 });
    }
  } catch (err: any) {
    console.error('[api/transactions/detail] Error', err);
    return NextResponse.json({ error: 'Internal server error', message: err?.message, stack: err?.stack }, { status: 500 });
  }
}
