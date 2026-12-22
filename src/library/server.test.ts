import { afterEach, describe, expect, it, vi } from 'vitest';
import { download } from './server';

afterEach(() => vi.unstubAllGlobals());

describe('pobieranie pliku utworu', () => {
  it('ponawia zerwane połączenie i błąd serwera', async () => {
    const answers = [() => Promise.reject(new TypeError('Failed to fetch')), async () => new Response('x', { status: 502 }), async () => new Response(new Uint8Array([1, 2, 3]))];
    const fetchMock = vi.fn(() => answers.shift()!());
    vi.stubGlobal('fetch', fetchMock);
    expect([...(await download('/a', {}, 1))]).toEqual([1, 2, 3]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('brak pliku nie jest ponawiany, a trzy błędy z rzędu kończą próby', async () => {
    const missing = vi.fn(async () => new Response('', { status: 404 }));
    vi.stubGlobal('fetch', missing);
    await expect(download('/a', {}, 1)).rejects.toThrow();
    expect(missing).toHaveBeenCalledTimes(1);
    const down = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    vi.stubGlobal('fetch', down);
    await expect(download('/a', {}, 1)).rejects.toThrow('Failed to fetch');
    expect(down).toHaveBeenCalledTimes(3);
  });
});
