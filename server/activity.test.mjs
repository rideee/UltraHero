import { afterAll, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ActivityLog } from './activity.mjs';
import { Store, hashPassword, checkPassword, sha256 } from './store.mjs';

describe('baza SQLite: dziennik i wczytanie dawnych plików', () => {
  const root = mkdtempSync(join(tmpdir(), 'uh-db-'));
  const stores = [];
  const open = (dir) => {
    const s = new Store(dir);
    stores.push(s);
    return s;
  };
  afterAll(() => {
    for (const s of stores) s.close();
    rmSync(root, { recursive: true, force: true });
  });

  it('dziennik bez limitu: strony od najnowszych, zostaje po ponownym otwarciu', async () => {
    const dir = join(root, 'a');
    const s = open(dir);
    const log = new ActivityLog(s.db);
    const t0 = Date.UTC(2026, 10, 30, 12);
    for (let i = 0; i < 120; i++) log.add({ type: 'login', nick: `n${i}` }, t0 + i * 3600e3);
    const p0 = await log.page(0, 50);
    expect([p0.total, p0.pages, p0.entries.length, p0.entries[0].nick, p0.entries[49].nick]).toEqual([120, 3, 50, 'n119', 'n70']);
    expect((await log.page(2, 50)).entries.map((e) => e.nick)).toEqual(Array.from({ length: 20 }, (_, i) => `n${19 - i}`));
    expect((await log.page(99, 50)).page).toBe(2);
    s.close();
    stores.pop();
    expect(new ActivityLog(open(dir).db).total).toBe(120);
  });

  it('wczytuje dawny plik danych i dziennik bez utraty wyników, potem ich już nie czyta', async () => {
    const dir = join(root, 'b');
    mkdirSync(join(dir, 'logs'), { recursive: true });
    const pw = await hashPassword('gitara1');
    const admin = await hashPassword('tajne');
    const rec = (score, date) => ({ score, stars: 4, rank: 'A', accuracy: 0.9, maxCombo: 100, date });
    const old = {
      version: 1,
      admin,
      profiles: [
        { id: 'p1', nick: 'Michał', ...pw, created: 1 },
        { id: 'p2', nick: 'Ola', ...pw, created: 2 },
      ],
      sessions: { [sha256('tok1')]: { profileId: 'p1', created: 5, lastSeen: 6 }, [sha256('zly')]: { profileId: 'nieistnieje', created: 1, lastSeen: 1 } },
      scores: {
        p1: { 'song|guitar|expert': { title: 'Song', artist: 'Band', instrument: 'guitar', difficulty: 'expert', scores: [rec(900, 20), rec(500, 10)] } },
        p2: { 'song|guitar|expert': { title: 'Song', artist: 'Band', instrument: 'guitar', difficulty: 'expert', scores: [rec(1200, 30)] } },
      },
      coop: { song: { key: 'song', title: 'Song', artist: 'Band', scores: [{ score: 5000, stars: 3, date: 40, players: [{ nick: 'Michał', profileId: 'p1', instrument: 'guitar', difficulty: 'expert' }, { nick: 'Gość', guest: true, instrument: 'bass', difficulty: 'easy' }] }] } },
    };
    writeFileSync(join(dir, 'ultrahero-data.json'), JSON.stringify(old));
    writeFileSync(join(dir, 'logs', '2026-12.jsonl'), '{"t":100,"type":"login","nick":"Ola"}\n{"t":200,"type":"play","nicks":["Ola"],"title":"Song","artist":"Band","mode":"solo"}\n{"t":3');
    const s = open(dir);
    // Profile, hasła, sesje (bez osieroconych), wyniki w kolejności, kooperacja, hasło administratora.
    expect(s.adminList().map((p) => [p.nick, p.parts, p.lastSeen])).toEqual([['Michał', 1, 6], ['Ola', 1, null]]);
    expect(await checkPassword('gitara1', s.byNick('ola'))).toBe(true);
    expect(await checkPassword('tajne', s.admin)).toBe(true);
    expect(s.session('tok1')?.nick).toBe('Michał');
    // Dawne wyniki dostają „klawiatura, bez strumu” (autor 2026-12-10, 0.2.23).
    const withStyle = (t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, { ...v, scores: v.scores.map((r) => ({ ...r, device: 'keyboard', strum: false })) }]));
    expect(s.tableOf('p1')).toEqual(withStyle(old.scores.p1));
    expect(s.board('song|guitar|expert').map((r) => [r.nick, r.score])).toEqual([['Ola', 1200], ['Michał', 900], ['Michał', 500]]);
    expect(s.allBoards()[0].best.map((r) => r.nick)).toEqual(['Ola', 'Michał', 'Michał']);
    expect(s.coopAll()).toEqual([old.coop.song]);
    expect((await new ActivityLog(s.db).page(0)).entries.map((e) => e.type)).toEqual(['play', 'login']);
    // Dawne pliki zostają obok jako kopia.
    expect(existsSync(join(dir, 'ultrahero-data.json.imported'))).toBe(true);
    expect(existsSync(join(dir, 'logs.imported'))).toBe(true);
    // Drugi start nie wczytuje ponownie (nawet gdyby plik JSON wrócił).
    writeFileSync(join(dir, 'ultrahero-data.json'), JSON.stringify(old));
    s.close();
    stores.pop();
    const again = open(dir);
    expect(again.board('song|guitar|expert')).toHaveLength(3);
    expect(again.tableOf('p1')['song|guitar|expert'].scores).toHaveLength(2);
  });

  it('trzyma każdy wynik (bez limitu) i każdą drużynę, usunięty profil zostawia wyniki', async () => {
    const s = open(join(root, 'c'));
    const p = await s.createProfile('Gracz', 'haslo1');
    const info = { title: 'S', artist: 'B', instrument: 'guitar', difficulty: 'easy' };
    const r = (score) => ({ score, stars: 1, rank: 'C', accuracy: 0.5, maxCombo: 1, date: score });
    for (const sc of [10, 50, 30, 20, 40]) await s.addScore(p.id, 'k', info, r(sc));
    expect(await s.addScore(p.id, 'k', info, r(5))).toBe(5);
    expect(await s.addScore(p.id, 'k', info, r(45))).toBe(1);
    expect(s.tableOf(p.id).k.scores.map((x) => x.score)).toEqual([50, 45, 40, 30, 20, 10, 5]);
    for (let i = 0; i < 12; i++) await s.addTeam('t', { title: 'S', artist: 'B' }, { score: i, stars: 1, date: i, players: [] });
    expect(s.coopAll()[0].scores.map((x) => x.score)).toEqual([11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
    const token = await s.newSession(p.id);
    await s.deleteProfile(p.id);
    // Wyniki zostają z dawnym nickiem; profil nie loguje się i nie ma go na liście administratora.
    expect(s.board('k').map((r) => r.score)).toEqual([50, 45, 40, 30, 20, 10, 5]);
    expect(s.allBoards()[0].best.map((x) => x.nick)).toEqual(Array(7).fill('Gracz'));
    expect(Number(s.db.prepare('SELECT COUNT(*) n FROM scores').get().n)).toBe(7);
    expect(s.session(token)).toBe(null);
    expect(s.byNick('Gracz')).toBe(null);
    expect(s.adminList()).toEqual([]);
    await expect(s.deleteProfile(p.id)).rejects.toThrow('missing');
    // Nick jest wolny dla nowego profilu.
    expect((await s.createProfile('Gracz', 'haslo2')).nick).toBe('Gracz');
  });
});

describe('czym i jak grał', () => {
  it('zapisuje urządzenie i tryb, a starsza baza dostaje klawiaturę bez strumu', async () => {
    const { mkdtempSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { DatabaseSync } = await import('node:sqlite');
    const dir = mkdtempSync(join(tmpdir(), 'uh-style-'));
    // Baza sprzed 0.2.23: wynik zapisany, potem kolumny device i strum usunięte (tak wyglądała stara tabela).
    const first = new Store(dir);
    const p = await first.createProfile('Ola', 'haslo1');
    const info = { title: 'S', artist: 'B', instrument: 'guitar', difficulty: 'hard' };
    await first.addScore(p.id, 'k', info, { score: 100, stars: 1, rank: 'C', accuracy: 0.5, maxCombo: 3, date: 5 });
    first.close();
    const raw = new DatabaseSync(join(dir, 'ultrahero.db'));
    raw.exec('ALTER TABLE scores DROP COLUMN device; ALTER TABLE scores DROP COLUMN strum;');
    raw.close();
    const s = new Store(dir);
    try {
      await s.addScore(p.id, 'k', info, { score: 200, stars: 2, rank: 'B', accuracy: 0.8, maxCombo: 9, date: 6, device: 'guitar', strum: true });
      expect(s.board('k').map((r) => [r.score, r.device, r.strum])).toEqual([
        [200, 'guitar', true],
        [100, 'keyboard', false],
      ]);
    } finally {
      s.close();
    }
  });
});
