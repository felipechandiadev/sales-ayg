import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchMediaObjectUrl } from '@/shared/utils/media-blob';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchMediaObjectUrl', () => {
  it('sends the session token and returns a local object URL', async () => {
    const fetchMock = vi.fn(async () => new Response(new Blob(['pdf-bytes']), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const createObjectURL = vi.fn(() => 'blob:local-1');
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL }));

    const url = await fetchMediaObjectUrl('http://api/media/download/1', 'tok-abc');

    expect(url).toBe('blob:local-1');
    const [calledUrl, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(calledUrl).toBe('http://api/media/download/1');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok-abc');
  });

  it('reports a readable error when the backend refuses the file', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('no', { status: 404 })));
    await expect(fetchMediaObjectUrl('http://api/media/download/x', 'tok')).rejects.toThrow('(404)');
  });
});
