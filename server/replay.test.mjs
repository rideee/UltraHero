import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { startServer } from './server.mjs';

let server, base;
beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uh-replay-'));
  server = await startServer({ port: 0, host: '127.0.0.1', mode: 'home', songsDir: () => dir, dataDir: dir, distDir: dir, singerLookup: false });
  const http = server.address ? server : server.server;
  base = `http://127.0.0.1:${http.address().port}`;
});
afterAll(() => (server.close ? server : server.server).close());
const send = async (path, body, token) => (await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) })).json();

it('powtórka: tylko dokładny zapis, po partii, nicku i dacie', async () => {
  const { token } = await send('/api/profiles', { nick: 'Nova', password: 'haslo-testowe' });
  const rec = (score, inputs) => ({ score, stars: 3, rank: 'A', accuracy: 0.9, maxCombo: 10, device: 'guitar', strum: true, inputs });
  const save = (r) => send('/api/scores', { key: 'x|guitar|easy', info: { title: 'X', artist: 'Y', instrument: 'guitar', difficulty: 'easy' }, rec: r }, token);
  await save(rec(100, '1AAAA'));
  await save(rec(200, '2BBBB'));
  await save(rec(300, '2<script>'));
  const { entries } = await (await fetch(`${base}/api/stats/scores`)).json();
  const by = (s) => entries.find((e) => e.score === s);
  expect([by(100).replay, by(200).replay, by(300).replay]).toEqual([undefined, true, undefined]);
  expect(JSON.stringify(entries)).not.toContain('BBBB');
  const ask = (nick, date) => fetch(`${base}/api/replay?${new URLSearchParams({ key: 'x|guitar|easy', nick, date })}`);
  expect(await (await ask('Nova', by(200).date)).json()).toEqual({ inputs: '2BBBB' });
  expect((await ask('Riff', by(200).date)).status).toBe(404);
  expect((await ask('Nova', 5)).status).toBe(404);
});
