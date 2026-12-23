import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer } from './server.mjs';

describe('pośrednik aplikacji', () => {
  const dist = mkdtempSync(join(tmpdir(), 'uh-relay-'));
  let far, app, base, seen, target;
  const stopped = [];
  beforeAll(async () => {
    writeFileSync(join(dist, 'index.html'), '<html>gra z komputera</html>');
    far = createServer((req, res) => {
      seen = { url: req.url, method: req.method, headers: req.headers };
      if (req.url === '/api/live') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream' });
        res.write('data: 1\n\n');
        res.on('close', () => stopped.push('live'));
        return;
      }
      if (req.url === '/api/part') {
        res.writeHead(206, { 'Content-Range': 'bytes 2-3/9', 'Content-Length': 2, 'Set-Cookie': 'a=1' });
        return res.end('23');
      }
      let size = 0;
      req.on('data', (d) => (size += d.length));
      req.on('end', () => {
        res.writeHead(size ? 201 : 200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ size }));
      });
    });
    await new Promise((ok) => far.listen(0, '127.0.0.1', ok));
    target = `http://127.0.0.1:${far.address().port}`;
    app = await startServer({ mode: 'home', songsDir: () => null, distDir: dist, port: 0, host: '127.0.0.1', relayTo: () => target });
    base = `http://127.0.0.1:${app.port}`;
  });
  afterAll(async () => {
    await app.close();
    far.closeAllConnections();
    far.close();
    rmSync(dist, { recursive: true, force: true });
  });
  const raw = (path, headers) => new Promise((ok, bad) => request(`${base}${path}`, { headers }, (res) => (res.resume(), ok(res.statusCode))).on('error', bad).end());

  it('grę podaje sam, a /api/ przekazuje z sesją i bez adresu okna', async () => {
    expect(await (await fetch(`${base}/`)).text()).toContain('gra z komputera');
    const res = await fetch(`${base}/api/me?x=1`, { headers: { Authorization: 'Bearer t', Origin: base, Cookie: 'k=1' } });
    expect(await res.json()).toEqual({ size: 0 });
    expect(seen.url).toBe('/api/me?x=1');
    expect(seen.headers.authorization).toBe('Bearer t');
    expect(seen.headers.host).toBe(new URL(target).host);
    expect(seen.headers.origin).toBeUndefined();
    expect(seen.headers.cookie).toBeUndefined();
  });

  it('przekazuje wycinki utworów i duże pliki', async () => {
    const part = await fetch(`${base}/api/part`, { headers: { Range: 'bytes=2-3' } });
    expect([part.status, part.headers.get('content-range'), part.headers.get('set-cookie'), await part.text()]).toEqual([206, 'bytes 2-3/9', null, '23']);
    expect(seen.headers.range).toBe('bytes=2-3');
    const up = await fetch(`${base}/api/up`, { method: 'POST', body: new Uint8Array(3_000_000) });
    expect([up.status, await up.json()]).toEqual([201, { size: 3_000_000 }]);
  });

  it('trzyma strumień /api/live i zamyka go po obu stronach', async () => {
    const ctl = new AbortController();
    const res = await fetch(`${base}/api/live`, { signal: ctl.signal });
    const { value } = await res.body.getReader().read();
    expect(new TextDecoder().decode(value)).toBe('data: 1\n\n');
    ctl.abort();
    await expect.poll(() => stopped).toEqual(['live']);
  });

  it('nie służy obcym stronom i nie da się skierować gdzie indziej', async () => {
    expect((await fetch(`${base}/api/me`, { headers: { Origin: 'https://obca.example' } })).status).toBe(403);
    expect(await raw('/api/me', { Host: 'obca.example' })).toBe(403);
    await raw('//obca.example/api/me', {});
    expect(seen.headers.host).toBe(new URL(target).host);
  });

  it('mówi, że serwer nie odpowiada', async () => {
    const good = target;
    target = 'http://127.0.0.1:9';
    const res = await fetch(`${base}/api/me`);
    target = good;
    expect([res.status, await res.json()]).toEqual([502, { error: 'server-down' }]);
  });
});
