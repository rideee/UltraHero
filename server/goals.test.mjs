// Cele utworu i słabe miejsca (0.6.21).
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { goalPay } from './campaignRules.mjs';
import { xpForScore } from './progress.mjs';
import { startServer } from './server.mjs';

let server, base;
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  return { status: r.status, ...(await r.json()) };
};
beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uh-goals-'));
  server = await startServer({ port: 0, host: '127.0.0.1', mode: 'home', songsDir: () => dir, dataDir: dir, distDir: dir, singerLookup: false });
  const http = server.address ? server : server.server;
  base = `http://127.0.0.1:${http.address().port}`;
});
afterAll(() => (server.close ? server : server.server).close());
it('cele płacą i dają doświadczenie, powtórka tego dnia połowę, zwolnione tempo nic', async () => {
  expect([goalPay(3, 'expert', false, 'classic'), goalPay(2, 'easy'), goalPay(9, 'hard', true), goalPay(undefined, 'hard')]).toEqual([180, 20, 45, 0]);
  const s = { key: 'x|guitar|hard', score: 10, stars: 3, accuracy: 0.9 };
  expect(xpForScore({ ...s, feats: { goals: 2 } }) - xpForScore(s)).toBe(200);
  const { token } = await call('POST', '/api/profiles', { nick: 'Ala', password: 'haslo123' });
  const sections = [{ name: 'Intro', hit: 10, total: 20 }, { name: 'Refren', hit: 30, total: 31 }, { name: 'Solo', hit: 5, total: 20 }];
  const send = (extra) => call('POST', '/api/scores', { key: 'piosenka|guitar|hard', info: { title: 'Piosenka', artist: 'Zespół', instrument: 'guitar', difficulty: 'hard' }, rec: { score: 100, stars: 3, rank: 'B', accuracy: 0.8, maxCombo: 9, device: 'guitar', strum: true, sections, ...extra } }, token);
  expect((await send({ feats: { goals: 2 } })).goals).toBe(60);
  expect((await send({ feats: { goals: 2 } })).goals).toBe(30);
  expect((await send({ feats: { goals: 3 }, mods: 'classic+t70' })).goals).toBe(0);
  expect((await send({ feats: { goals: 7 } })).goals).toBe(0);
  const w = await call('GET', '/api/weak', null, token);
  expect(w.spots.map((x) => [x.name, x.index])).toEqual([['Solo', 2], ['Intro', 0]]);
  expect(w.last['piosenka|guitar|hard']).toEqual([0.5, 0.968, 0.25]);
  expect((await call('GET', '/api/weak')).status).toBe(401);
});
