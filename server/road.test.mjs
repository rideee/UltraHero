// Droga po etapie, zasady trasy i pula utworów (0.6.22).
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { songPay } from './campaignRules.mjs';
import { startServer } from './server.mjs';

let server, base, token;
const call = async (method, path, body) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  return { status: r.status, ...(await r.json()) };
};
beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'uh-road-'));
  server = await startServer({ port: 0, host: '127.0.0.1', mode: 'home', songsDir: () => dir, dataDir: dir, distDir: dir, singerLookup: false });
  const http = server.address ? server : server.server;
  base = `http://127.0.0.1:${http.address().port}`;
  token = (await call('POST', '/api/profiles', { nick: 'Ala', password: 'haslo123' })).token;
});
afterAll(() => (server.close ? server : server.server).close());
const song = (id) => ({ id, title: id.toUpperCase(), artist: 'Z' });
const make = (extra = {}) => call('POST', '/api/campaigns', { name: 'Trasa', instrument: 'guitar', difficulty: 'hard', seed: 5, rules: 'classic', stages: [['a1', 'a2', 'a3'].map(song), ['b1', 'b2', 'b3'].map(song)], ...extra });
const play = (id, songId, stars = 5, accuracy = 0.99) => call('POST', `/api/campaigns/${id}/result`, { songId, stars, score: 1000, accuracy });

it('festiwal podmienia utwory i podnosi wypłatę, raz i tylko przed graniem', async () => {
  const { id } = await make({ pool: { genre: ['rock', 7], hack: ['x'] } });
  const road = (choice, songs, stage = 1) => call('PATCH', `/api/campaigns/${id}`, { road: { stage, choice, songs: songs?.map(song) } });
  expect((await road('fest', ['c1', 'c2', 'c3'])).status).toBe(409);
  for (const s of ['a1', 'a2', 'a3']) await play(id, s);
  expect((await road('fest', ['c1', 'c2'])).status).toBe(400);
  expect((await road('fest', ['c1', 'c2', 'a1'])).status).toBe(400);
  const r = await road('fest', ['c1', 'c2', 'c3']);
  expect(r.campaign.songs.filter((s) => s.stage === 1).map((s) => s.id)).toEqual(['c1', 'c2', 'c3']);
  expect(r.campaign.pool).toEqual({ genre: ['rock'] });
  expect((await road('calm')).status).toBe(409);
  expect((await play(id, 'c1')).paid).toBe(Math.round((songPay(5, 'hard', 2, 0, 'classic') * 1.25) / 5) * 5);
});
it('zasady tras: dopiero po pierwszej kampanii, niebieskie gwiazdki i brak wymiany', async () => {
  expect((await make({ rule: 'blue' })).status).toBe(400);
  const first = await make();
  for (const s of ['a1', 'a2', 'a3', 'b1', 'b2', 'b3']) await play(first.id, s);
  expect((await call('GET', '/api/campaigns')).tours).toBe(1);
  const blue = await make({ rule: 'blue' });
  const weak = await play(blue.id, 'a1', 5, 0.9);
  expect([weak.short, weak.paid, weak.campaign.songs[0].passed, weak.campaign.songs[0].plays, weak.campaign.songs[0].fails]).toEqual([true, 0, false, 1, 0]);
  expect((await play(blue.id, 'a1')).paid).toBe(Math.round((songPay(5, 'hard', 1, 0, 'classic') * 1.5) / 5) * 5);
  const fixed = await make({ rule: 'noswap' });
  expect((await call('PATCH', `/api/campaigns/${fixed.id}`, { reroll: { old: 'a1', song: song('x1') } })).status).toBe(409);
  // Usunięta ukończona kampania dalej się liczy.
  await call('DELETE', `/api/campaigns/${first.id}`);
  expect((await call('GET', '/api/campaigns')).tours).toBe(1);
});
