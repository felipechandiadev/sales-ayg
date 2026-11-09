import { NextResponse } from 'next/server';
import { SERVER_API_URL } from '@/lib/api/config';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ regionKey: string }> }
) {
  const { regionKey } = await params;

  try {
    const backendUrl =
      SERVER_API_URL;
    const response = await fetch(`${backendUrl}/regions/${regionKey}/communes`, {
      method: 'GET',
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch communes' },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching communes:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
