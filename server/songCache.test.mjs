import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SongCache } from './songCache.mjs';
import { startServer } from './server.mjs';

describe('pamięć utworów w aplikacji', () => {
  const dir = mkdtempSync(join(tmpdir(), 'uh-songs-')), dist = mkdtempSync(join(tmpdir(), 'uh-dist-'));
  const song = Buffer.alloc(3000, 7);
  let far, app, base, asked = 0;
  beforeAll(async () => {
    writeFileSync(join(dist, 'index.html'), '<html></html>');
    far = createServer((req, res) => {
      asked++;
      const range = /bytes=(\d+)-(\d+)/.exec(req.headers.range ?? '');
      if (req.url.includes('cut')) {
        res.writeHead(200, { 'Content-Length': song.length });
        res.write(song.subarray(0, 100));
        return setTimeout(() => res.destroy(), 30);
      }
      const body = range ? song.subarray(+range[1], +range[2] + 1) : song;
      res.writeHead(range ? 206 : 200, { 'Content-Length': body.length, ...(range ? { 'Content-Range': `bytes ${range[1]}-${range[2]}/3000` } : {}) });
      res.end(body);
    });
    await new Promise((ok) => far.listen(0, '127.0.0.1', ok));
    const target = `http://127.0.0.1:${far.address().port}`;
    app = await startServer({ mode: 'home', songsDir: () => null, distDir: dist, port: 0, host: '127.0.0.1', relayTo: () => target, relayCache: new SongCache(dir, { min: 1000, max: 13000 }) });
    base = `http://127.0.0.1:${app.port}/api/songs/file?p=a.ogg`;
  });
  afterAll(async () => {
    await app.close();
    far.closeAllConnections();
    far.close();
    rmSync(dir, { recursive: true, force: true });
    rmSync(dist, { recursive: true, force: true });
  });
  const whole = () => readdirSync(dir).filter((f) => !f.endsWith('.part')).length;
  const until = async (ok) => { for (let i = 0; i < 100 && !ok(); i++) await new Promise((r) => setTimeout(r, 20)); };
  const get = async (url, headers) => { const r = await fetch(url, { headers }); return [r.status, r.headers.get('content-range'), Buffer.from(await r.arrayBuffer()).length]; };

  it('drugi raz oddaje utwór i wycinek z dysku, podmieniony plik pobiera od nowa', async () => {
    expect(await get(`${base}&v=1-3000`)).toEqual([200, null, 3000]);
    await until(() => whole() === 1);
    expect(await get(`${base}&v=1-3000`)).toEqual([200, null, 3000]);
    expect(asked).toBe(1);
    const part = [206, 'bytes 0-1499/3000', 1500];
    expect(await get(`${base}&v=1-3000`, { Range: 'bytes=0-1499' })).toEqual(part);
    await until(() => whole() === 2);
    expect(await get(`${base}&v=1-3000`, { Range: 'bytes=0-1499' })).toEqual(part);
    expect(asked).toBe(2);
    await get(`${base}&v=2-3000`);
    expect(asked).toBe(3);
  });

  it('nie zapisuje przerwanych, małych i bez wersji, a najstarsze usuwa', async () => {
    await until(() => whole() === 3);
    await get(`${base}&v=cut`).catch(() => undefined);
    await get(`${base}&v=3`, { Range: 'bytes=0-9' });
    await get(base);
    await new Promise((r) => setTimeout(r, 150));
    expect(whole()).toBe(3);
    expect(readdirSync(dir).filter((f) => f.endsWith('.part'))).toEqual([]);
    for (const v of [5, 6, 7]) await get(`${base}&v=${v}`);
    await new Promise((r) => setTimeout(r, 200));
    expect(whole()).toBeLessThanOrEqual(4);
    expect(whole()).toBeGreaterThan(2);
  });
});
