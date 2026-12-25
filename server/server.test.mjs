import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { safeJoin, startServer } from './server.mjs';
import { compat } from './compat.mjs';
import { eventKind, songPay } from './campaignRules.mjs';

const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

describe('serwer gry', () => {
  const root = mkdtempSync(join(tmpdir(), 'uh-'));
  const songs = join(root, 'songs');
  const dist = join(root, 'dist');
  let srv;
  let base;
  beforeAll(async () => {
    mkdirSync(join(songs, 'Band - Song'), { recursive: true });
    mkdirSync(dist);
    writeFileSync(join(songs, 'Band - Song', 'notes.chart'), '0123456789');
    writeFileSync(join(songs, 'Band - Song', 'song.ogg'), 'OGG');
    writeFileSync(join(songs, 'Band - Song', 'readme.txt'), 'nie utwór');
    writeFileSync(join(songs, 'pack.sng'), 'SNG');
    writeFileSync(join(root, 'secret.ogg'), 'tajne');
    writeFileSync(join(dist, 'index.html'), '<html>gra</html>');
    srv = await startServer({ mode: 'home', songsDir: () => songs, distDir: dist, port: 0, host: '127.0.0.1', version: '1.2.3' });
    base = `http://127.0.0.1:${srv.port}`;
  });
  afterAll(async () => {
    await srv.close();
    rmSync(root, { recursive: true, force: true });
  });

  it('podaje informacje i listę plików utworów (bez innych plików)', async () => {
    expect(await (await fetch(`${base}/api/info`)).json()).toEqual({ app: 'ultrahero', version: '1.2.3', mode: 'home', folder: 'songs', profiles: false, admin: 'off', hiddenBuiltins: [], players: { songs: false, rescan: false }, compat: compat() });
    const { files } = await (await fetch(`${base}/api/songs`)).json();
    expect(files.map((f) => f.path)).toEqual(['Band - Song/notes.chart', 'Band - Song/song.ogg', 'pack.sng']);
    expect(files[0].size).toBe(10);
  });

  it('czyta pliki i wycinki (Range)', async () => {
    const p = encodeURIComponent('Band - Song/notes.chart');
    expect(await (await fetch(`${base}/api/songs/file?p=${p}`)).text()).toBe('0123456789');
    const part = await fetch(`${base}/api/songs/file?p=${p}`, { headers: { Range: 'bytes=2-5' } });
    expect(part.status).toBe(206);
    expect(await part.text()).toBe('2345');
  });

  it('nie wypuszcza poza folder utworów', async () => {
    expect(safeJoin(songs, '../secret.ogg')).toBeNull();
    expect((await fetch(`${base}/api/songs/file?p=${encodeURIComponent('../secret.ogg')}`)).status).toBe(404);
    expect((await fetch(`${base}/api/songs/file?p=${encodeURIComponent('Band - Song/readme.txt')}`)).status).toBe(404);
  });

  it('podaje grę, a nieznane adresy kieruje do index.html', async () => {
    expect(await (await fetch(`${base}/`)).text()).toContain('gra');
    expect(await (await fetch(`${base}/cos/innego`)).text()).toContain('gra');
  });
});

describe('profile, wyniki i administrator', () => {
  const root = mkdtempSync(join(tmpdir(), 'uh-p-'));
  let srv;
  let base;
  const post = (path, body, token) =>
    fetch(`${base}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
  const get = (path, token) => fetch(`${base}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const score = (n) => ({
    key: 'song|guitar|expert',
    info: { title: 'Song', artist: 'Band', instrument: 'guitar', difficulty: 'expert' },
    rec: { score: n, stars: 4, rank: 'A', accuracy: 0.9, maxCombo: 100, date: 0 },
  });
  beforeAll(async () => {
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist', 'index.html'), 'gra');
    srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), adminPassword: 'tajne', port: 0, host: '127.0.0.1' });
    base = `http://127.0.0.1:${srv.port}`;
  });
  afterAll(async () => {
    await srv.close();
    rmSync(root, { recursive: true, force: true });
  });

  it('zakłada profil, nie pozwala na drugi o tym samym nicku i loguje tylko z hasłem', async () => {
    const a = await (await post('/api/profiles', { nick: 'Michał', password: 'gitara1' })).json();
    expect(a.profile.nick).toBe('Michał');
    expect((await (await post('/api/profiles', { nick: 'michał', password: 'xxxx' })).json()).error).toBe('taken');
    expect((await post('/api/profiles', { nick: 'x', password: 'xxxx' })).status).toBe(400);
    expect((await post('/api/login', { nick: 'Michał', password: 'zle' })).status).toBe(401);
    const ok = await (await post('/api/login', { nick: 'MICHAŁ', password: 'gitara1' })).json();
    expect(ok.token).toBeTruthy();
    expect((await (await get('/api/me', ok.token)).json()).profile.nick).toBe('Michał');
    // Hasło nie leży w pliku jawnym tekstem.
    const { readFileSync } = await import('node:fs');
    expect(readFileSync(join(root, 'data', 'ultrahero.db')).toString('latin1')).not.toContain('gitara1');
    await post('/api/logout', {}, ok.token);
    expect((await get('/api/me', ok.token)).status).toBe(401);
  });

  it('zapisuje wyniki gracza i pokazuje tabelę wszystkich graczy', async () => {
    const a = (await (await post('/api/login', { nick: 'Michał', password: 'gitara1' })).json()).token;
    const b = (await (await post('/api/profiles', { nick: 'Ola', password: 'basik' })).json()).token;
    expect((await (await post('/api/scores', score(1000), a)).json()).place).toBe(0);
    await post('/api/scores', score(3000), b);
    expect((await post('/api/scores', score(5), null)).status).toBe(401);
    expect((await post('/api/scores', { ...score(5), rec: { ...score(5).rec, rank: 'Z' } }, a)).status).toBe(400);
    const board = (await (await get('/api/scores/board?key=' + encodeURIComponent('song|guitar|expert'))).json()).board;
    expect(board.map((r) => [r.nick, r.score])).toEqual([['Ola', 3000], ['Michał', 1000]]);
    expect((await (await get('/api/me', a)).json()).scores['song|guitar|expert'].scores[0].score).toBe(1000);
    const all = (await (await get('/api/scores/all')).json()).parts;
    expect(all[0].best[0].nick).toBe('Ola');
    // Poziom i osiągnięcia (0.4.43): w odpowiedzi po zapisie i w /api/me, wyczyny przy wyniku.
    const r = await (await post('/api/scores', { ...score(2000), rec: { ...score(2000).rec, feats: { fc: true, sec: 180, bad: 1 } } }, a)).json();
    expect(r.progress.plays).toBe(2);
    expect(r.progress.achievements).toHaveProperty('plays1');
    expect(r.progress.achievements).toHaveProperty('fc');
    expect((await (await get('/api/me', a)).json()).progress.xp).toBe(r.progress.xp);
  });

  it('zapisuje wynik drużyny z kooperacji razem z gośćmi', async () => {
    const login = await (await post('/api/login', { nick: 'Michał', password: 'gitara1' })).json();
    const ola = (await (await post('/api/login', { nick: 'Ola', password: 'basik' })).json()).profile.id;
    const team = (n, players) => ({ key: 'song', info: { title: 'Song', artist: 'Band' }, rec: { score: n, stars: 3, players } });
    const guest = { nick: 'Gracz 2', instrument: 'bass', difficulty: 'easy' };
    const me = { profileId: login.profile.id, instrument: 'guitar', difficulty: 'expert' };
    expect((await (await post('/api/coop', team(5000, [me, guest]), login.token)).json()).place).toBe(0);
    expect((await post('/api/coop', team(9000, [me, guest]), null)).status).toBe(401);
    // Wysyłający musi grać w drużynie; same goście albo jeden gracz nie przejdą.
    expect((await post('/api/coop', team(9000, [{ profileId: ola, instrument: 'guitar', difficulty: 'easy' }, guest]), login.token)).status).toBe(400);
    expect((await post('/api/coop', team(9000, [me]), login.token)).status).toBe(400);
    await post('/api/coop', team(7000, [me, { profileId: ola, instrument: 'bass', difficulty: 'hard' }]), login.token);
    const songs = (await (await get('/api/coop/all')).json()).songs;
    expect(songs[0].scores.map((r) => [r.score, r.players.map((p) => p.nick + (p.guest ? '*' : ''))])).toEqual([
      [7000, ['Michał', 'Ola']],
      [5000, ['Michał', 'Gracz 2*']],
    ]);
    expect(JSON.stringify(songs)).not.toContain('profileId');
  });

  it('rozsyła na żywo logowanie i start utworu, bez własnych zdarzeń klienta', async () => {
    const ctrl = new AbortController();
    const res = await fetch(`${base}/api/live?c=sluchacz-123`, { signal: ctrl.signal });
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const reader = res.body.getReader();
    const events = [];
    let buf = '';
    const pump = (async () => {
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += new TextDecoder().decode(value);
          for (const m of buf.matchAll(/^data: (.+)$/gm)) events.push(JSON.parse(m[1]));
          buf = buf.slice(buf.lastIndexOf('\n') + 1);
        }
      } catch {
        /* przerwane na końcu testu */
      }
    })();
    const login = await (await post('/api/login', { nick: 'Ola', password: 'basik', client: 'gracz-ola-1' })).json();
    // Własne logowanie słuchacza nie wraca do niego.
    await post('/api/login', { nick: 'Michał', password: 'gitara1', client: 'sluchacz-123' });
    expect((await post('/api/live/play', { title: 'Song', artist: 'Band', mode: 'solo' }, null)).status).toBe(401);
    expect((await post('/api/live/play', { title: '', mode: 'solo' }, login.token)).status).toBe(400);
    await post('/api/live/play', { title: 'Song', artist: 'Band', mode: 'coop', others: ['Gość'], client: 'gracz-ola-1' }, login.token);
    // Drugie zgłoszenie od razu po pierwszym jest pomijane.
    await post('/api/live/play', { title: 'Inny', artist: 'Band', mode: 'solo' }, login.token);
    // „Teraz gra” (autor 2026-12-11): ostatnie zgłoszenie profilu, publicznie w /api/stats, do zgłoszenia końca.
    const now = (await (await get('/api/stats')).json()).nowPlaying;
    expect(now).toMatchObject([{ nicks: ['Ola'], title: 'Inny', artist: 'Band', mode: 'solo' }]);
    expect(now[0].until).toBeUndefined();
    expect((await post('/api/live/stop', {}, null)).status).toBe(401);
    expect((await post('/api/live/stop', { token: login.token }, null)).status).toBe(200); // sendBeacon: token w treści
    expect((await (await get('/api/stats')).json()).nowPlaying).toEqual([]);
    await new Promise((r) => setTimeout(r, 200));
    ctrl.abort();
    await pump;
    expect(events.filter((e) => e.type !== 'playing')).toEqual([
      { type: 'login', nick: 'Ola' },
      { type: 'play', nicks: ['Ola', 'Gość'], title: 'Song', artist: 'Band', mode: 'coop' },
    ]);
    expect(events.filter((e) => e.type === 'playing').length).toBe(3);
  });

  it('blokuje zgadywanie hasła po 5 próbach', async () => {
    for (let i = 0; i < 5; i++) await post('/api/login', { nick: 'Ola', password: 'nie' });
    expect((await post('/api/login', { nick: 'Ola', password: 'basik' })).status).toBe(429);
  });

  it('administrator: lista, nowe hasło, usuwanie', async () => {
    expect((await get('/api/admin/profiles')).status).toBe(401);
    expect((await post('/api/admin/login', { password: 'zle' })).status).toBe(401);
    const t = (await (await post('/api/admin/login', { password: 'tajne' })).json()).token;
    const list = (await (await get('/api/admin/profiles', t)).json()).profiles;
    expect(list.map((p) => p.nick)).toEqual(['Michał', 'Ola']);
    const michal = list[0];
    await post(`/api/admin/profiles/${michal.id}/password`, { password: 'nowe1' }, t);
    expect((await post('/api/login', { nick: 'Michał', password: 'gitara1' })).status).toBe(401);
    expect((await post('/api/login', { nick: 'Michał', password: 'nowe1' })).status).toBe(200);
    await fetch(`${base}/api/admin/profiles/${michal.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${t}` } });
    expect((await (await get('/api/admin/profiles', t)).json()).profiles.map((p) => p.nick)).toEqual(['Ola']);
    expect((await get('/api/profiles')).status).toBe(404);
    expect((await (await get('/api/info')).json()).admin).toBe('env');
    // Dziennik zdarzeń: tylko dla administratora, najnowsze najpierw, z czasem.
    expect((await get('/api/admin/log')).status).toBe(401);
    const logPage = await (await get('/api/admin/log?page=0', t)).json();
    expect(logPage.page).toBe(0);
    expect(logPage.total).toBe(logPage.entries.length);
    const entries = logPage.entries;
    expect(entries.every((e) => typeof e.t === 'number')).toBe(true);
    const kinds = entries.map((e) => [e.type, e.nick ?? e.nicks?.join('+') ?? '']);
    expect(kinds.slice(0, 6)).toEqual([
      ['adminDelete', 'Michał'],
      ['login', 'Michał'],
      ['loginFail', 'Michał'],
      ['adminPassword', 'Michał'],
      ['admin', ''],
      ['adminFail', ''],
    ]);
    expect(kinds).toContainEqual(['created', 'Ola']);
    expect(kinds).toContainEqual(['play', 'Ola+Gość']);
    expect(kinds).toContainEqual(['logout', 'Michał']);
    // Hasła nie trafiają do dziennika.
    expect(JSON.stringify(entries)).not.toMatch(/gitara1|nowe1|tajne/);
  });
});

describe('administrator w aplikacji (tryb local)', () => {
  it('pierwsze wejście ustawia hasło, potem tylko logowanie', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-l-'));
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist', 'index.html'), 'gra');
    const srv = await startServer({ mode: 'local', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${srv.port}`;
    const post = (p, b) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    try {
      expect((await (await fetch(`${base}/api/info`)).json()).admin).toBe('setup');
      expect((await post('/api/admin/setup', { password: 'adm1n' })).status).toBe(200);
      expect((await (await fetch(`${base}/api/info`)).json()).admin).toBe('ready');
      expect((await post('/api/admin/setup', { password: 'inne' })).status).toBe(403);
      expect((await post('/api/admin/login', { password: 'adm1n' })).status).toBe(200);
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('problemy w bibliotece utworów', () => {
  it('zapisuje w dzienniku administratora tylko nowe problemy z istniejącymi plikami i tylko od zalogowanego', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-lib-'));
    mkdirSync(join(root, 'dist'));
    mkdirSync(join(root, 'songs'));
    writeFileSync(join(root, 'dist', 'index.html'), 'gra');
    writeFileSync(join(root, 'songs', 'Bad.sng'), 'SNGPKG');
    const srv = await startServer({ mode: 'home', songsDir: () => join(root, 'songs'), distDir: join(root, 'dist'), dataDir: join(root, 'data'), adminPassword: 'tajne', port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${srv.port}`;
    const post = (p, b, tok) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify(b) });
    try {
      const problems = [
        { path: 'Bad.sng', message: 'brak partii gitary' },
        { path: 'Nie ma.sng', message: 'cokolwiek' },
        { path: '../poza.sng', message: 'poza folderem' },
      ];
      expect((await post('/api/library/problems', { problems })).status).toBe(401);
      const tok = (await (await post('/api/profiles', { nick: 'Gracz', password: 'haslo1' })).json()).token;
      expect(await (await post('/api/library/problems', { problems }, tok)).json()).toEqual({ logged: 1 });
      // Ten sam problem przy kolejnym skanie nie dubluje wpisu.
      expect(await (await post('/api/library/problems', { problems }, tok)).json()).toEqual({ logged: 0 });
      const admin = (await (await post('/api/admin/login', { password: 'tajne' })).json()).token;
      const entries = (await (await fetch(`${base}/api/admin/log`, { headers: { Authorization: `Bearer ${admin}` } })).json()).entries;
      const lib = entries.filter((e) => e.type === 'library');
      expect(lib).toEqual([expect.objectContaining({ type: 'library', path: 'Bad.sng', message: 'brak partii gitary', nick: 'Gracz' })]);
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('wspólny indeks biblioteki (autor 2026-12-11)', () => {
  it('zapisuje opisy utworów od zalogowanego, tylko dla plików z folderu, i oddaje je każdemu', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-idx-'));
    mkdirSync(join(root, 'dist'));
    mkdirSync(join(root, 'songs'));
    writeFileSync(join(root, 'dist', 'index.html'), 'gra');
    writeFileSync(join(root, 'songs', 'A.sng'), 'SNGPKG');
    writeFileSync(join(root, 'songs', 'B.sng'), 'SNGPKG');
    const srv = await startServer({ mode: 'home', songsDir: () => join(root, 'songs'), distDir: join(root, 'dist'), dataDir: join(root, 'data'), adminPassword: 'tajne', port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${srv.port}`;
    const put = (b, tok) => fetch(base + '/api/library/index', { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify(b) });
    const song = (key, mtime = 1) => ({ key, kind: 'sng', mtime, v: 2, meta: { title: key, artist: 'X' }, parts: [{ instrument: 'keys', difficulty: 'expert' }], audio: [], chartFile: 'notes.mid', lyrics: false });
    try {
      expect(await (await fetch(base + '/api/library/index')).json()).toEqual({ songs: [] });
      expect((await put({ songs: [song('A.sng')] })).status).toBe(401);
      const tok = (await (await fetch(base + '/api/profiles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nick: 'Gracz', password: 'haslo1' }) })).json()).token;
      const bad = [song('Nie ma.sng'), song('../poza.sng'), song('x.zip::w środku'), { key: 'B.sng', mtime: 'zle' }];
      expect(await (await put({ songs: [song('A.sng'), song('B.sng'), ...bad] }, tok)).json()).toEqual({ saved: 2 });
      expect(await (await put({ songs: [song('A.sng', 5)] }, tok)).json()).toEqual({ saved: 1 });
      const got = (await (await fetch(base + '/api/library/index', { headers: { 'Accept-Encoding': 'gzip' } })).json()).songs;
      expect(got.map((s) => [s.key, s.mtime]).sort()).toEqual([['A.sng', 5], ['B.sng', 1]]);
      // Usunięty plik znika z indeksu przy kolejnym zapisie.
      rmSync(join(root, 'songs', 'B.sng'));
      await put({ songs: [] }, tok);
      expect((await (await fetch(base + '/api/library/index')).json()).songs.map((s) => s.key)).toEqual(['A.sng']);
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('ustawienia graczy', () => {
  it('zapisuje ustawienia profilu w bazie, oddaje je w /api/me i odrzuca bez logowania', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-prefs-'));
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist', 'index.html'), 'gra');
    const opts = { mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), adminPassword: 'tajne', port: 0, host: '127.0.0.1' };
    let srv = await startServer(opts);
    const base = () => `http://127.0.0.1:${srv.port}`;
    const send = (m, p, b, tok) => fetch(base() + p, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
    try {
      const prefs = {
        controlProfiles: [{ id: 'kb1', template: 'kb1', name: 'Moja', gamepadMode: false, bindings: { keyboard: { fret0: ['KeyQ', 7] }, gamepad: { fret0: [1, 'x', 437] } } }],
        background: 'black',
        noteSpeed: 2,
        colorblind: true,
        autoUltra: false,
        lastControls: 'kb1',
        favorites: ['linked:Ania - Utwór.sng', 7, '', 'builtin-rock'],
        calibration: { 'dev-abc123': 42.4, 'zły klucz!': 5 },
        calibSets: [{ id: 'c1', name: 'Salon', audio: 12.6, video: 999 }, { id: 'c1', name: 'duplikat' }, { id: 'zły!', name: 'x' }],
        calibActive: { 'dev-abc123': 'c1', 'zły klucz!': 'c1' },
        haslo: 'nie zapisuj',
      };
      expect((await send('PUT', '/api/prefs', prefs)).status).toBe(401);
      const tok = (await (await send('POST', '/api/profiles', { nick: 'Ania', password: 'haslo1' })).json()).token;
      expect((await (await send('GET', '/api/me', undefined, tok)).json()).prefs).toBeNull();
      expect((await send('PUT', '/api/prefs', prefs, tok)).status).toBe(200);
      await srv.close();
      srv = await startServer(opts);
      const saved = (await (await send('GET', '/api/me', undefined, tok)).json()).prefs;
      expect(saved.noteSpeed).toBe(2);
      expect(saved.background).toBe('black');
      await send('PUT', '/api/prefs', { ...prefs, background: undefined }, tok);
      expect((await (await send('GET', '/api/me', undefined, tok)).json()).prefs.background).toBe('black');
      expect(saved.colorblind).toBe(true);
      expect(saved.autoUltra).toBe(false);
      expect(saved.calibration).toEqual({ 'dev-abc123': 42 });
      expect(saved.calibSets).toEqual([{ id: 'c1', name: 'Salon', audio: 13, video: 300 }]);
      expect(saved.calibActive).toEqual({ 'dev-abc123': 'c1' });
      expect(saved.favorites).toEqual(['linked:Ania - Utwór.sng', 'builtin-rock']);
      expect(saved.haslo).toBeUndefined();
      expect(saved.controlProfiles[0].name).toBe('Moja');
      expect(saved.controlProfiles[0].bindings.keyboard.fret0).toEqual(['KeyQ']);
      expect(saved.controlProfiles[0].bindings.gamepad.fret0).toEqual([1, 437]);
      // Usunięcie profilu przez administratora zabiera też jego ustawienia.
      const admin = (await (await send('POST', '/api/admin/login', { password: 'tajne' })).json()).token;
      const id = (await (await send('GET', '/api/admin/profiles', undefined, admin)).json()).profiles[0].id;
      await send('DELETE', `/api/admin/profiles/${id}`, undefined, admin);
      const tok2 = (await (await send('POST', '/api/profiles', { nick: 'Ania', password: 'haslo2' })).json()).token;
      expect((await (await send('GET', '/api/me', undefined, tok2)).json()).prefs).toBeNull();
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('statystyki i panel /admin', () => {
  it('podaje publiczne statystyki bez danych wrażliwych, a administratorowi filtry, wyniki, sesje i kopię bazy', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-stats-'));
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist', 'index.html'), 'gra');
    writeFileSync(join(root, 'dist', 'admin.html'), 'panel');
    writeFileSync(join(root, 'dist', 'stats.html'), 'statystyki');
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), adminPassword: 'tajne', port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${srv.port}`;
    const send = (m, p, b, tok) =>
      fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
    try {
      const kasia = (await (await send('POST', '/api/profiles', { nick: 'Kasia', password: 'haslo1' })).json()).token;
      const bartek = (await (await send('POST', '/api/profiles', { nick: 'Bartek', password: 'haslo2' })).json()).token;
      await send('POST', '/api/login', { nick: 'Kasia', password: 'zle!!' });
      await send('POST', '/api/live/play', { title: 'Free Bird', artist: 'Lynyrd Skynyrd', mode: 'versus', others: ['Bartek', 'Gość 2'] }, kasia);
      const sc = (n) => ({ key: 'fb|guitar|hard', info: { title: 'Free Bird', artist: 'Lynyrd Skynyrd', instrument: 'guitar', difficulty: 'hard' }, rec: { score: n, stars: 4, rank: 'A', accuracy: 0.9, maxCombo: 50, date: n } });
      await send('POST', '/api/scores', sc(1000), kasia);
      await send('POST', '/api/scores', sc(2000), kasia);
      await send('POST', '/api/scores', sc(1500), bartek);

      // Strony
      expect(await (await fetch(`${base}/admin`)).text()).toBe('panel');
      expect(await (await fetch(`${base}/stats`)).text()).toBe('statystyki');

      // Publiczne: gracze, utwory, ostatnie gry; bez nieudanych logowań, sesji, ustawień i id profili.
      const pub = await (await send('GET', '/api/stats')).json();
      expect(pub.totals).toMatchObject({ players: 2, plays: 1, songs: 1, records: 2 });
      expect(pub.players.map((p) => [p.nick, p.plays, p.records, p.total])).toEqual([['Kasia', 1, 1, 2000], ['Bartek', 1, 1, 1500]]);
      expect(pub.topSongs[0]).toMatchObject({ title: 'Free Bird', plays: 1 });
      expect(pub.players[0]).toMatchObject({ level: expect.any(Number), achievements: 1 });
      expect(pub.players[0]).not.toHaveProperty('_id');
      // Strona gracza (0.4.43): poziom, osiągnięcia, ostatnie i rekordy, bez id.
      const page = await (await send('GET', '/api/stats/player?nick=kasia')).json();
      expect(page).toMatchObject({ nick: 'Kasia', finished: 2 });
      expect(page.progress.achievements).toHaveProperty('plays1');
      expect(page.recent.map((r) => r.score)).toEqual([2000, 1000]);
      expect(page.records.map((r) => r.score)).toEqual([2000]);
      expect(JSON.stringify(page)).not.toContain('profile');
      expect((await send('GET', '/api/stats/player?nick=nikt')).status).toBe(404);
      expect(pub.recent.map((r) => [r.nick, r.score])).toEqual([['Bartek', 1500], ['Kasia', 2000], ['Kasia', 1000]]);
      expect(pub.playsPerDay).toHaveLength(30);
      const text = JSON.stringify(pub);
      expect(text).not.toMatch(/loginFail|haslo|token|"id"|sessions|prefs/);

      // Administrator: bez tokenu nic.
      expect((await send('GET', '/api/admin/stats')).status).toBe(401);
      const admin = (await (await send('POST', '/api/admin/login', { password: 'tajne' })).json()).token;
      const st = await (await send('GET', '/api/admin/stats', undefined, admin)).json();
      expect(st.sessions).toEqual({ open: 2, players: 2 });
      expect(st.failsWeek).toBe(1);
      expect(st.scoresStored).toBe(3);
      expect(st.server.dbBytes).toBeGreaterThan(0);

      // Dziennik z filtrami.
      const log = async (q) => (await (await send('GET', `/api/admin/log?${q}`, undefined, admin)).json());
      expect((await log('types=loginFail')).entries.map((e) => e.nick)).toEqual(['Kasia']);
      expect((await log('nick=bartek')).entries.map((e) => e.type).sort()).toEqual(['created', 'play']);
      expect((await log('q=free%20bird')).total).toBe(1);
      expect((await log(`from=${Date.now() + 60000}`)).total).toBe(0);

      // Publiczna lista wyników na /stats: bez id i bez usuniętych profili w polach, ze stronami.
      const pubList = await (await send('GET', '/api/stats/scores?q=kasia&size=10')).json();
      expect(pubList.entries.map((e) => e.score).sort()).toEqual([1000, 2000]);
      expect(pubList.entries.every((e) => !('id' in e) && !('deleted' in e))).toBe(true);
      expect([pubList.page, pubList.pages, pubList.size]).toEqual([0, 1, 10]);

      // Wyniki: lista wszystkich i usunięcie jednego.
      const list = await (await send('GET', '/api/admin/scores?q=kasia', undefined, admin)).json();
      expect(list.entries.map((e) => e.score).sort()).toEqual([1000, 2000]);
      const top = list.entries.find((e) => e.score === 2000);
      expect((await send('DELETE', `/api/admin/scores/${top.id}`, undefined, admin)).status).toBe(200);
      const board = (await (await send('GET', '/api/scores/board?key=' + encodeURIComponent('fb|guitar|hard'))).json()).board;
      expect(board.map((r) => [r.nick, r.score])).toEqual([['Bartek', 1500], ['Kasia', 1000]]);

      // Profil: szczegóły, reset ustawień, wylogowanie wszędzie.
      const kid = (await (await send('GET', '/api/admin/profiles', undefined, admin)).json()).profiles.find((p) => p.nick === 'Kasia').id;
      await send('PUT', '/api/prefs', { noteSpeed: 2 }, kasia);
      expect((await (await send('GET', `/api/admin/profiles/${kid}`, undefined, admin)).json()).prefs.noteSpeed).toBe(2);
      await send('DELETE', `/api/admin/profiles/${kid}/prefs`, undefined, admin);
      await send('DELETE', `/api/admin/profiles/${kid}/sessions`, undefined, admin);
      const d = await (await send('GET', `/api/admin/profiles/${kid}`, undefined, admin)).json();
      expect(d.prefs).toBeNull();
      expect(d.sessions).toEqual([]);
      expect((await send('GET', '/api/me', undefined, kasia)).status).toBe(401);

      // Kopia bazy: plik SQLite do pobrania.
      const bk = await send('GET', '/api/admin/backup', undefined, admin);
      expect(bk.headers.get('content-disposition')).toMatch(/attachment; filename="ultrahero-.*\.db"/);
      expect(Buffer.from(await bk.arrayBuffer()).subarray(0, 15).toString()).toBe('SQLite format 3');
      expect((await log('types=adminScore,adminPrefs,adminSessions,adminBackup')).total).toBe(4);
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('trafienia w sekcjach przy wyniku', () => {
  it('zapisuje sekcje w bazie, pokazuje je w /api/stats, a zły wpis odrzuca bez psucia wyniku', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-secs-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${srv.port}`;
    const send = (m, p, b, tok) =>
      fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
    try {
      const tok = (await (await send('POST', '/api/profiles', { nick: 'Kasia', password: 'haslo1' })).json()).token;
      const sc = (n, sections) => ({ key: 'fb|guitar|hard', info: { title: 'Free Bird', artist: 'Lynyrd Skynyrd', instrument: 'guitar', difficulty: 'hard' }, rec: { score: n, stars: 4, rank: 'A', accuracy: 0.9, maxCombo: 50, date: n, sections } });
      const secs = [{ name: 'Intro', hit: 10, total: 10 }, { name: null, hit: 3, total: 8 }];
      expect((await send('POST', '/api/scores', sc(2000, secs), tok)).status).toBe(200);
      expect((await send('POST', '/api/scores', sc(1000, [{ name: 'Zła', hit: 9, total: 3 }]), tok)).status).toBe(200);
      const pub = await (await send('GET', '/api/stats')).json();
      const best = pub.boards[0].best;
      expect(best[0]).toMatchObject({ score: 2000, sections: secs });
      expect(best[1].score).toBe(1000);
      expect(best[1].sections).toBeUndefined();
      // Gra (/api/me) nie dostaje sekcji.
      expect(JSON.stringify(await (await send('GET', '/api/me', undefined, tok)).json())).not.toMatch(/sections/);
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('analiza gry przy wyniku', () => {
  it('zapisuje analizę, pokazuje ją w /api/stats i /api/stats/scores, a złą odrzuca bez psucia wyniku', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-an-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${srv.port}`;
    const send = (m, p, b, tok) =>
      fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
    try {
      const tok = (await (await send('POST', '/api/profiles', { nick: 'Ola', password: 'haslo1' })).json()).token;
      const sc = (n, analysis) => ({ key: 'fb|guitar|hard', info: { title: 'Free Bird', artist: 'X', instrument: 'guitar', difficulty: 'hard' }, rec: { score: n, stars: 4, rank: 'A', accuracy: 0.9, maxCombo: 50, date: n, analysis } });
      const an = { v: 1, hits: 3, mean: 4.5, median: 3, early: 0, late: 1, hist: Array(30).fill(0), lanes: { hit: [1, 1, 1, 0, 0, 0], miss: [0, 1, 0, 0, 0, 0] }, types: { single: [3, 4], sustain: [1, 1] }, overstrum: 2, extra: 'x' };
      expect((await send('POST', '/api/scores', sc(2000, an), tok)).status).toBe(200);
      expect((await send('POST', '/api/scores', sc(1000, { ...an, types: { bogus: [1, 1] } }), tok)).status).toBe(200);
      const { extra, ...clean } = an;
      const best = (await (await send('GET', '/api/stats')).json()).boards[0].best;
      expect(best[0].analysis).toEqual(clean);
      expect(best[1].analysis).toBeUndefined();
      const list = (await (await send('GET', '/api/stats/scores')).json()).entries;
      expect(list.find((e) => e.score === 2000).analysis).toEqual(clean);
      expect(JSON.stringify(await (await send('GET', '/api/me', undefined, tok)).json())).not.toMatch(/analysis/);
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('pojedynek z duchem', () => {
  it('zapisuje przebieg i podaje wszystkie wyniki z przebiegiem jako duchy', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-ghost-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${srv.port}`;
    const send = (m, p, b, tok) =>
      fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
    try {
      const tok = (await (await send('POST', '/api/profiles', { nick: 'Ela', password: 'haslo1' })).json()).token;
      const sc = (n, extra) => ({ key: 'fb|guitar|hard', info: { title: 'Free Bird', artist: 'X', instrument: 'guitar', difficulty: 'hard' }, rec: { score: n, stars: 4, rank: 'A', accuracy: 0.9, maxCombo: 50, date: n, ...extra } });
      await send('POST', '/api/scores', sc(1000, { timeline: [0, 500, 1000] }), tok);
      await send('POST', '/api/scores', sc(2000, { timeline: [0, 900, 2000] }), tok);
      await send('POST', '/api/scores', sc(3000, { timeline: [0, -5] }), tok);
      await send('POST', '/api/scores', sc(1500, { timeline: [0, 1500], strum: true, mods: 'precision' }), tok);
      const { ghosts } = await (await send('GET', '/api/ghosts?key=' + encodeURIComponent('fb|guitar|hard'))).json();
      expect(ghosts.map((g) => [g.score, g.table, g.timeline])).toEqual([
        [2000, 'pad', [0, 900, 2000]],
        [1500, 'strum|precision', [0, 1500]],
        [1000, 'pad', [0, 500, 1000]],
      ]);
      expect(ghosts[0]).toMatchObject({ nick: 'Ela', accuracy: 0.9, stars: 4, rank: 'A', maxCombo: 50, device: 'keyboard' });
      expect(JSON.stringify(await (await send('GET', '/api/me', undefined, tok)).json())).not.toMatch(/timeline/);
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('setlisty', () => {
  it('zapisuje przebiegi, liczy miejsce w tabeli i podaje rozegrane setlisty', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-set-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${srv.port}`;
    const send = (m, p, b, tok) =>
      fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
    try {
      const ela = (await (await send('POST', '/api/profiles', { nick: 'Ela', password: 'haslo1' })).json()).token;
      const ola = (await (await send('POST', '/api/profiles', { nick: 'Ola', password: 'haslo1' })).json()).token;
      const items = [
        { id: 'a', title: 'Song A', artist: 'X', instrument: 'guitar', difficulty: 'expert' },
        { id: 'b', title: 'Song B', artist: 'Y', instrument: 'guitar', difficulty: 'hard' },
      ];
      const ok = (n) => ({ score: n, stars: 4, rank: 'A', accuracy: 0.9, maxCombo: 10 });
      const run = (name, a, b, table = 'strum') => ({ key: 'sl-0123456789abcdef', name, items, results: [a, b], table, breakS: 10, duration: 300000, device: 'guitar' });
      expect((await send('POST', '/api/setlists/runs', run('Wieczór', ok(1000), ok(2000)))).status).toBe(401);
      expect((await send('POST', '/api/setlists/runs', { ...run('Zła', ok(1), ok(2)), key: 'x' }, ela)).status).toBe(400);
      expect((await (await send('POST', '/api/setlists/runs', run('Wieczór', ok(1000), ok(2000)), ela)).json()).place).toBe(1);
      expect((await (await send('POST', '/api/setlists/runs', run('Wieczór', ok(5000), { failed: true }), ola)).json()).place).toBe(1);
      expect((await (await send('POST', '/api/setlists/runs', run('Wieczór', ok(100), ok(100), 'pad'), ola)).json()).place).toBe(1);
      const { runs } = await (await send('GET', '/api/setlists/board?key=sl-0123456789abcdef')).json();
      expect(runs.map((r) => [r.nick, r.score, r.done, r.total, r.table])).toEqual([
        ['Ola', 5000, 1, 2, 'strum'],
        ['Ela', 3000, 2, 2, 'strum'],
        ['Ola', 200, 2, 2, 'pad'],
      ]);
      expect(runs[1]).toMatchObject({ name: 'Wieczór', breakS: 10, duration: 300000, device: 'guitar', stars: 8 });
      const { setlists } = await (await send('GET', '/api/setlists?q=song b')).json();
      expect(setlists).toHaveLength(1);
      expect(setlists[0]).toMatchObject({ name: 'Wieczór', author: 'Ela', plays: 3, players: 2, best: 5000, bestNick: 'Ola' });
      expect((await (await send('GET', '/api/setlists?q=nic')).json()).setlists).toEqual([]);
      const sc = { key: 'a|guitar|expert', info: { title: 'Song A', artist: 'X', instrument: 'guitar', difficulty: 'expert' }, rec: { score: 10, stars: 1, rank: 'D', accuracy: 0.1, maxCombo: 1, setlist: 'sl-0123456789abcdef' } };
      await send('POST', '/api/scores', sc, ela);
      const st = await (await send('GET', '/api/stats')).json();
      expect(st.totals).toMatchObject({ setlistRuns: 3, setlists: 1, setlistScores: 1 });
      // Zapisane setlisty (0.4.33): prywatna widoczna tylko autorowi, publiczna wszystkim, cudzej nie można zmienić.
      const saved = (name, pub, id) => ({ id, key: 'sl-0123456789abcdef', name, items, public: pub });
      expect((await send('POST', '/api/setlists/saved', saved('Moja', false))).status).toBe(401);
      const priv = (await (await send('POST', '/api/setlists/saved', saved('Prywatna', false), ela)).json()).id;
      const pub = (await (await send('POST', '/api/setlists/saved', saved('Publiczna', true), ela)).json()).id;
      expect(priv).toMatch(/^[0-9a-f-]{36}$/);
      expect((await send('POST', '/api/setlists/saved', saved('Kradzież', true, pub), ola)).status).toBe(404);
      const all = (await (await send('GET', '/api/setlists/saved')).json()).setlists;
      expect(all.map((x) => [x.name, x.author, x.public, x.plays, x.best, x.bestNick])).toEqual([['Publiczna', 'Ela', true, 3, 5000, 'Ola']]);
      expect((await (await send('GET', '/api/setlists/saved?q=nic')).json()).setlists).toEqual([]);
      const mine = (await (await send('GET', '/api/setlists/saved?mine=1', undefined, ela)).json()).setlists;
      expect(mine.map((x) => x.name).sort()).toEqual(['Prywatna', 'Publiczna']);
      expect((await send('POST', '/api/setlists/saved', saved('Prywatna 2', true, priv), ela)).status).toBe(200);
      expect((await (await send('GET', '/api/setlists/saved')).json()).setlists).toHaveLength(2);
      expect((await send('DELETE', `/api/setlists/saved/${priv}`, undefined, ola)).status).toBe(404);
      expect((await send('DELETE', `/api/setlists/saved/${priv}`, undefined, ela)).status).toBe(200);
      // Ta sama nazwa u gracza = nadpisanie; inny gracz może mieć własną o tej samej nazwie.
      const n1 = (await (await send('POST', '/api/setlists/saved', saved('Wieczór', true), ela)).json()).id;
      const n2 = (await (await send('POST', '/api/setlists/saved', saved('wieczór', false), ela)).json()).id;
      expect(n2).toBe(n1);
      const n3 = (await (await send('POST', '/api/setlists/saved', saved('Wieczór', true), ola)).json()).id;
      expect(n3).not.toBe(n1);
      expect((await (await send('GET', '/api/setlists/saved?mine=1', undefined, ela)).json()).setlists.filter((x) => x.name.toLowerCase() === 'wieczór')).toHaveLength(1);
      // Przebieg prywatnej setlisty nie trafia na listę rozegranych.
      const k2 = 'sl-00000000000000ff';
      await send('POST', '/api/setlists/runs', { ...run('Tajna', ok(1), ok(1)), key: k2, private: true }, ela);
      expect((await (await send('GET', '/api/setlists')).json()).setlists.map((x) => x.key)).toEqual(['sl-0123456789abcdef']);
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('biblioteka utworów w panelu /admin', () => {
  it('pokazuje utwory, ukrywa je przed grą, wgrywa w kawałkach i usuwa do kosza z przywracaniem', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-lib-'));
    const songs = join(root, 'songs');
    mkdirSync(join(songs, 'Band - Folder Song'), { recursive: true });
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist', 'index.html'), 'gra');
    writeFileSync(join(songs, 'Band - Folder Song', 'notes.chart'), 'chart');
    writeFileSync(join(songs, 'Band - Folder Song', 'song.ini'), '[song]\nname = Folder Song\nartist = Band\ncharter = Ja\n');
    writeFileSync(join(songs, 'Band - Folder Song', 'song.ogg'), 'ogg');
    // Minimalny .sng: nagłówek z metadanymi (name, artist), bez plików.
    const kv = (k, v) => {
      const kb = Buffer.from(k);
      const vb = Buffer.from(v);
      const a = Buffer.alloc(4);
      a.writeInt32LE(kb.length);
      const b = Buffer.alloc(4);
      b.writeInt32LE(vb.length);
      return Buffer.concat([a, kb, b, vb]);
    };
    const meta = Buffer.concat([kv('name', 'Sng Song'), kv('artist', 'Sng Artist')]);
    const u64 = (n) => {
      const x = Buffer.alloc(8);
      x.writeBigUInt64LE(BigInt(n));
      return x;
    };
    const sng = Buffer.concat([Buffer.from('SNGPKG'), Buffer.alloc(4, 1), Buffer.alloc(16), u64(meta.length + 8), u64(2), meta, u64(8), u64(0), u64(0)]);
    writeFileSync(join(songs, 'x.sng'), sng);
    const srv = await startServer({ mode: 'home', songsDir: () => songs, distDir: join(root, 'dist'), dataDir: join(root, 'data'), adminPassword: 'tajne', port: 0, host: '127.0.0.1' });
    const base = `http://127.0.0.1:${srv.port}`;
    const send = (m, p, b, tok, raw) =>
      fetch(base + p, {
        method: m,
        headers: { ...(raw ? { 'Content-Type': 'application/octet-stream' } : { 'Content-Type': 'application/json' }), ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
        body: raw ?? (b === undefined ? undefined : JSON.stringify(b)),
      });
    try {
      expect((await send('GET', '/api/admin/songs')).status).toBe(401);
      const admin = (await (await send('POST', '/api/admin/login', { password: 'tajne' })).json()).token;
      const list = async () => (await (await send('GET', '/api/admin/songs', undefined, admin)).json());
      let l = await list();
      expect(l.writable).toBe(true);
      expect(l.songs.map((s) => [s.path, s.kind, s.title, s.artist])).toEqual([
        ['builtin:rock-theme-song', 'builtin', 'Rock Theme Song', 'Umplix'],
        ['builtin:metronome', 'builtin', 'Metronom 120 BPM', 'test synchronizacji'],
        ['Band - Folder Song', 'folder', 'Folder Song', 'Band'],
        ['x.sng', 'sng', 'Sng Song', 'Sng Artist'],
      ]);

      // Wbudowane w grę (0.4.51): ukrywanie trafia do /api/info jako id wpisów gry; nieznany wbudowany odrzucony.
      expect((await (await fetch(`${base}/api/info`)).json()).hiddenBuiltins).toEqual([]);
      await send('POST', '/api/admin/songs/hide', { path: 'builtin:metronome', hidden: true }, admin);
      expect((await (await fetch(`${base}/api/info`)).json()).hiddenBuiltins).toEqual(['metronome']);
      expect((await list()).songs.find((s) => s.path === 'builtin:metronome').hidden).toBe(true);
      expect((await send('POST', '/api/admin/songs/hide', { path: 'builtin:nope', hidden: true }, admin)).status).toBe(400);
      await send('POST', '/api/admin/songs/hide', { path: 'builtin:metronome', hidden: false }, admin);
      expect((await (await fetch(`${base}/api/info`)).json()).hiddenBuiltins).toEqual([]);

      // Ukrycie: gra nie dostaje plików utworu ani samego pliku.
      await send('POST', '/api/admin/songs/hide', { path: 'Band - Folder Song', hidden: true }, admin);
      const files = (await (await fetch(`${base}/api/songs`)).json()).files.map((f) => f.path);
      expect(files).toEqual(['x.sng']);
      expect((await fetch(`${base}/api/songs/file?p=${encodeURIComponent('Band - Folder Song/notes.chart')}`)).status).toBe(404);
      expect((await list()).songs.find((s) => s.path === 'Band - Folder Song').hidden).toBe(true);
      await send('POST', '/api/admin/songs/hide', { path: 'Band - Folder Song', hidden: false }, admin);
      expect((await (await fetch(`${base}/api/songs`)).json()).files).toHaveLength(4);

      // Wgrywanie w dwóch kawałkach; bez nadpisywania i bez wychodzenia z folderu.
      const data = Buffer.from('0123456789abcdef');
      const up = (name, off, part) => send('POST', `/api/admin/songs/upload?path=${encodeURIComponent(name)}&offset=${off}&total=${data.length}`, undefined, admin, part);
      expect((await (await up('Nowy.sng', 0, data.subarray(0, 10))).json()).done).toBe(false);
      expect((await up('Nowy.sng', 3, data.subarray(10))).status).toBe(409);
      expect((await (await up('Nowy.sng', 10, data.subarray(10))).json()).done).toBe(true);
      expect((await up('Nowy.sng', 0, data)).status).toBe(409);
      expect((await up('../poza.sng', 0, data)).status).toBe(400);
      expect((await up('skrypt.exe', 0, data)).status).toBe(400);
      expect((await up('.ukryty/a.sng', 0, data)).status).toBe(400);
      const { readFileSync, existsSync } = await import('node:fs');
      expect(readFileSync(join(songs, 'Nowy.sng')).toString()).toBe('0123456789abcdef');

      // Usuwanie do kosza (gra go nie widzi), przywracanie i opróżnianie.
      await send('POST', '/api/admin/songs/delete', { path: 'Band - Folder Song' }, admin);
      expect(existsSync(join(songs, 'Band - Folder Song'))).toBe(false);
      expect((await (await fetch(`${base}/api/songs`)).json()).files.map((f) => f.path)).toEqual(['Nowy.sng', 'x.sng']);
      l = await list();
      expect(l.trash.map((t) => t.path)).toEqual(['Band - Folder Song']);
      await send('POST', '/api/admin/songs/restore', { name: l.trash[0].name }, admin);
      expect(existsSync(join(songs, 'Band - Folder Song', 'notes.chart'))).toBe(true);
      await send('POST', '/api/admin/songs/delete', { path: 'Nowy.sng' }, admin);
      await send('DELETE', '/api/admin/songs/trash', undefined, admin);
      expect((await list()).trash).toEqual([]);
      expect(existsSync(join(songs, '.ultrahero-trash'))).toBe(false);

      // Problemy (autor 2026-12-25): ZIP ze złą nazwą, paczka z Xboksa i plik, którego już nie ma.
      const { writeFileSync, unlinkSync } = await import('node:fs');
      const bad = { 'Paczka.sng': 'PK\x03\x04reszta', 'Xbox.sng': 'CON reszta', 'Znikl.sng': 'cokolwiek' };
      for (const [n, d] of Object.entries(bad)) writeFileSync(join(songs, n), Buffer.from(d, 'latin1'));
      await send('POST', '/api/library/problems', { problems: Object.keys(bad).map((path) => ({ path, message: 'zły plik' })) }, admin);
      unlinkSync(join(songs, 'Znikl.sng'));
      const issues = async () => (await (await send('GET', '/api/admin/library', undefined, admin)).json()).issues.map((i) => [i.path, i.fix, i.what]).sort();
      expect(await issues()).toEqual([['Paczka.sng', 'zip', null], ['Xbox.sng', 'trash', 'xbox']]);
      expect(await (await send('POST', '/api/admin/library/fix', { paths: ['Paczka.sng', 'Xbox.sng', 'x.sng'] }, admin)).json()).toEqual({ fixed: 2, failed: 1 });
      expect(await issues()).toEqual([]);
      expect([existsSync(join(songs, 'Paczka.zip')), existsSync(join(songs, 'Xbox.sng')), existsSync(join(songs, 'x.sng'))]).toEqual([true, false, true]);
      expect((await list()).trash.map((t) => t.path)).toEqual(['Xbox.sng']);
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('Mój profil na /stats (0.4.45)', () => {
  it('loguje bez dymka w grze, zapisuje opis, grafikę i hasło, wylogowuje inne urządzenia, a administrator czyści wygląd', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-look-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1', adminPassword: 'admin123' });
    const base = `http://127.0.0.1:${srv.port}`;
    const send = (m, p, b, tok) =>
      fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
    try {
      const game = (await (await send('POST', '/api/profiles', { nick: 'Ela', password: 'haslo1' })).json()).token;
      const web = (await (await send('POST', '/api/login', { nick: 'Ela', password: 'haslo1', site: 'stats' })).json()).token;
      expect((await send('GET', '/api/profile/look')).status).toBe(401);
      expect(await (await send('GET', '/api/profile/look', undefined, web)).json()).toMatchObject({ look: { avatar: 0, bio: '', fav: null }, sessions: 2 });
      const look = await (await send('PUT', '/api/profile/look', { bio: '  Gram\u0007 na basie  ', fav: { title: 'Song A', artist: 'X' } }, web)).json();
      expect(look.look).toMatchObject({ accent: '', showcase: [], avatar: 0, bio: 'Gram na basie', fav: { title: 'Song A', artist: 'X' } });
      // Tylko prawdziwe obrazki (nagłówek pliku) i do 64 KB.
      expect((await send('PUT', '/api/profile/avatar', { data: Buffer.from('<svg onload=x>').toString('base64') }, web)).status).toBe(400);
      expect((await send('PUT', '/api/profile/avatar', { data: Buffer.alloc(70000, 1).toString('base64') }, web)).status).toBe(400);
      const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(20, 7)]);
      const v = (await (await send('PUT', '/api/profile/avatar', { data: 'data:image/webp;base64,' + webp.toString('base64') }, web)).json()).look.avatar;
      expect(v).toBeGreaterThan(0);
      const img = await fetch(`${base}/api/avatar?nick=ela&v=${v}`);
      expect(img.headers.get('content-type')).toBe('image/webp');
      expect(Buffer.from(await img.arrayBuffer()).equals(webp)).toBe(true);
      const stats = await (await send('GET', '/api/stats')).json();
      expect(stats.players[0].avatar).toBe(v);
      expect((await (await send('GET', '/api/stats/player?nick=Ela')).json()).look.bio).toBe('Gram na basie');
      expect((await (await send('GET', '/api/me', undefined, game)).json()).look.avatar).toBe(v);
      // Inne urządzenia: gra zostaje wylogowana, /stats nie.
      expect((await (await send('DELETE', '/api/profile/sessions', undefined, web)).json())).toEqual({ ended: 1, sessions: 1 });
      expect((await send('GET', '/api/me', undefined, game)).status).toBe(401);
      // Hasło: stare musi się zgadzać, nowa sesja dla tego urządzenia.
      expect((await send('POST', '/api/profile/password', { old: 'zle', password: 'nowe12' }, web)).status).toBe(401);
      const fresh = (await (await send('POST', '/api/profile/password', { old: 'haslo1', password: 'nowe12' }, web)).json()).token;
      expect((await send('GET', '/api/profile/look', undefined, web)).status).toBe(401);
      expect((await send('GET', '/api/profile/look', undefined, fresh)).status).toBe(200);
      expect((await send('POST', '/api/login', { nick: 'Ela', password: 'nowe12' })).status).toBe(200);
      // Administrator usuwa grafikę i opis.
      const admin = (await (await send('POST', '/api/admin/login', { password: 'admin123' })).json()).token;
      const id = (await (await send('GET', '/api/admin/profiles', undefined, admin)).json()).profiles[0].id;
      await send('DELETE', `/api/admin/profiles/${id}/avatar`, undefined, admin);
      await send('DELETE', `/api/admin/profiles/${id}/bio`, undefined, admin);
      expect((await (await send('GET', '/api/profile/look', undefined, fresh)).json()).look).toMatchObject({ avatar: 0, bio: '', fav: { title: 'Song A', artist: 'X' } });
      expect((await fetch(`${base}/api/avatar?nick=Ela`)).status).toBe(404);
      const types = (await (await send('GET', '/api/admin/log', undefined, admin)).json()).entries.map((e) => e.type);
      expect(types).toEqual(expect.arrayContaining(['statsLogin', 'profileLook', 'profileSessions', 'profilePassword', 'adminLook']));
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('Kampania (0.4.52)', () => {
  it('trasa koncertowa przy wyniku na /stats (0.4.64)', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-tour-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1', adminPassword: 'admin123' });
    const send = async (m, p, b, tok) => {
      const r = await fetch(`http://127.0.0.1:${srv.port}${p}`, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
      return r.json();
    };
    try {
      const tok = (await send('POST', '/api/profiles', { nick: 'Kasia', password: 'haslo1' })).token;
      const stages = [[{ id: 'a|b', title: 'A', artist: 'X' }, { id: 'c', title: 'C', artist: 'X' }]];
      const { id } = await send('POST', '/api/campaigns', { name: 'Trasa X', instrument: 'guitar', difficulty: 'expert', seed: 1, stages }, tok);
      const score = (song, campaign) =>
        send('POST', '/api/scores', { key: `${song}|guitar|expert`, info: { title: song, artist: 'X', instrument: 'guitar', difficulty: 'expert' }, rec: { score: 1000, stars: 4, rank: 'A', accuracy: 0.9, maxCombo: 5, device: 'guitar', strum: false, campaign } }, tok);
      const paid = (await send('POST', `/api/campaigns/${id}/result`, { songId: 'a|b', stars: 4, score: 1000, accuracy: 0.9 }, tok)).paid;
      await score('a|b', id);
      await score('luzem');
      const rows = async () => (await send('GET', '/api/stats/scores')).entries;
      const tour = (await rows()).find((r) => r.title === 'a|b').tour;
      expect(tour).toMatchObject({ name: 'Trasa X', songStage: 0, songPaid: paid, stars: 4, passed: 1, songs: 2, plays: 1, fails: 0, stages: 1 });
      expect(JSON.stringify(tour)).not.toContain(id);
      expect((await rows()).find((r) => r.title === 'luzem').tour).toBeUndefined();
      const st = await send('GET', '/api/stats');
      expect(st.recent.find((r) => r.title === 'a|b').tour.name).toBe('Trasa X');
      expect(st.boards.find((b) => b.title === 'a|b').best[0].tour.name).toBe('Trasa X');
      expect((await send('GET', '/api/stats/player?nick=Kasia')).recent.find((r) => r.title === 'a|b').tour.name).toBe('Trasa X');
      await send('DELETE', `/api/campaigns/${id}`, undefined, tok);
      expect((await rows()).find((r) => r.title === 'a|b').tour).toEqual({ deleted: true });
    } finally {
      await srv.close();
    }
  });

  it('statystyki trasy, zakładka Kampanie i konto gracza (0.4.66)', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-cstats-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1', adminPassword: 'admin123' });
    const send = async (m, p, b, tok) => {
      const r = await fetch(`http://127.0.0.1:${srv.port}${p}`, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
      return { status: r.status, ...(await r.json()) };
    };
    try {
      const tok = (await send('POST', '/api/profiles', { nick: 'Kasia', password: 'haslo1' })).token;
      const other = (await send('POST', '/api/profiles', { nick: 'Obcy', password: 'haslo1' })).token;
      const song = (id) => ({ id, title: id, artist: 'X' });
      const { id } = await send('POST', '/api/campaigns', { name: 'Trasa X', instrument: 'guitar', difficulty: 'expert', seed: 1, stages: [[song('a'), song('b')], [song('c')]] }, tok);
      const info = { title: 'a', artist: 'X', instrument: 'guitar', difficulty: 'expert' };
      const time = (n, sec, outcome, campaign) => send('POST', '/api/playtime', { id: n.repeat(32), kind: campaign ? 'campaign' : 'solo', outcome, sec, ...info, campaign }, tok);
      // Przegrana i ukończony utwór tej trasy; gra poza trasą się nie liczy.
      await time('a', 50, 'failed', id);
      await time('b', 200, 'finished', id);
      await time('c', 999, 'finished');
      const score = (key, campaign, feats, maxCombo, play) =>
        send('POST', '/api/scores', { key: `${key}|guitar|expert`, info, rec: { score: 1000, stars: 4, rank: 'A', accuracy: 0.9, maxCombo, device: 'guitar', strum: false, campaign, feats, play } }, tok);
      await score('a', id, { sec: 180, fc: true, crowd: 0.8 }, 70, 'b'.repeat(32));
      await score('b', id, { sec: 100, crowd: 0.6 }, 20);
      await score('b', undefined, { sec: 100, fc: true, crowd: 0 }, 500);
      await send('POST', `/api/campaigns/${id}/result`, { songId: 'a', failed: true }, tok);
      const p1 = (await send('POST', `/api/campaigns/${id}/result`, { songId: 'a', stars: 4, score: 1000, accuracy: 0.9 }, tok)).paid;
      const r = await send('POST', `/api/campaigns/${id}/result`, { songId: 'b', stars: 5, score: 2000, accuracy: 0.7 }, tok);
      const { stats } = await send('GET', `/api/campaigns/${id}/stats`, undefined, tok);
      expect(stats).toMatchObject({ earned: r.campaign.ultcoins, stars: 9, songs: 3, passed: 2, score: 3000, combo: 70, fullCombos: 1, plays: 3, fails: 1, seconds: 350, rivals: 0, gigs: 0 });
      expect(stats.accuracy).toBeCloseTo(0.8);
      expect(stats.crowd).toBeCloseTo(0.7);
      expect(stats.money).toMatchObject({ songs: p1 + r.paid, sponsors: r.sponsor, rivals: 0, gigs: 0 });
      expect(stats.stages).toEqual([{ stars: 9, songs: 2, passed: 2, paid: p1 + r.paid }, { stars: 0, songs: 1, passed: 0, paid: 0 }]);
      expect((await send('GET', `/api/campaigns/${id}/stats`, undefined, other)).status).toBe(404);
      // /stats: lista i ranking bez id kampanii, szczegóły po nicku i chwili utworzenia.
      const pub = await send('GET', '/api/stats/campaigns');
      expect(pub.campaigns).toHaveLength(1);
      expect(pub.campaigns[0]).toMatchObject({ nick: 'Kasia', name: 'Trasa X', stages: 2, stage: 1, songs: 3, passed: 2, stars: 9 });
      expect(pub.players).toEqual([{ nick: 'Kasia', earned: r.ultcoins, bank: r.ultcoins, campaigns: 1, finished: 0 }]);
      const one = await send('GET', `/api/stats/campaign?nick=Kasia&created=${pub.campaigns[0].created}`);
      expect(one.stats).toEqual(stats);
      expect(one.songs).toHaveLength(3);
      const player = await send('GET', '/api/stats/player?nick=Kasia');
      expect(player.ultcoins).toEqual({ bank: r.ultcoins, earned: r.ultcoins });
      expect(player.campaigns).toHaveLength(1);
      expect(JSON.stringify([pub, one, player])).not.toContain(id);
      expect((await send('GET', '/api/stats/campaign?nick=Obcy&created=1')).status).toBe(404);
      expect((await send('GET', '/api/stats')).totals.campaigns).toBe(1);
    } finally {
      await srv.close();
    }
  });

  it('zestaw zasad: kampania trzyma swój, Klasyczny płaci ×1,5, osobne tabele i rywale (0.6.7)', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-rules-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1', adminPassword: 'admin123' });
    const send = async (m, p, b, tok) => {
      const r = await fetch(`http://127.0.0.1:${srv.port}${p}`, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
      return { status: r.status, ...(await r.json()) };
    };
    try {
      const tok = (await send('POST', '/api/profiles', { nick: 'Kasia', password: 'haslo1' })).token;
      const other = (await send('POST', '/api/profiles', { nick: 'Jan', password: 'haslo1' })).token;
      const start = async (rules) => (await send('POST', '/api/campaigns', { name: 'T', instrument: 'guitar', difficulty: 'expert', seed: 1, rules, stages: [[{ id: 'a|b', title: 'A', artist: 'X' }, { id: 'c', title: 'C', artist: 'X' }]] }, tok)).id;
      const old = await start(undefined);
      const classic = await start('classic');
      expect((await send('GET', `/api/campaigns/${old}`, undefined, tok)).campaign.rules).toBe('simple');
      expect((await send('GET', `/api/campaigns/${classic}`, undefined, tok)).campaign.rules).toBe('classic');
      const paid = async (id) => (await send('POST', `/api/campaigns/${id}/result`, { songId: 'a|b', stars: 4, score: 1000, accuracy: 0.9 }, tok)).paid;
      expect(await paid(old)).toBe(songPay(4, 'expert', 1));
      expect(await paid(classic)).toBe(songPay(4, 'expert', 1, 0, 'classic'));
      expect(songPay(4, 'expert', 1, 0, 'classic') / songPay(4, 'expert', 1)).toBeCloseTo(1.5, 2);
      // Szybka gra: stawka ta sama, premia za niebieskie gwiazdki większa.
      const play = (t, song, mods, extra = {}) => send('POST', '/api/scores', { key: `${song}|guitar|expert`, info: { title: song, artist: 'X', instrument: 'guitar', difficulty: 'expert' }, rec: { score: 1000, stars: 5, rank: 'S', accuracy: 0.99, maxCombo: 5, device: 'guitar', strum: false, mods, ...extra } }, t);
      expect((await play(other, 'q1', '')).paid).toBe(400);
      expect((await play(other, 'q2', 'classic')).paid).toBe(500);
      // Duch rywala tylko z tej samej tabeli zasad.
      const timeline = [0, 500, 1000];
      await play(other, 'a|b', '', { timeline });
      await play(other, 'c', 'classic', { timeline });
      const rivals = async (id) => JSON.stringify(await send('GET', `/api/campaigns/${id}/rivals`, undefined, tok));
      const [a, b] = [await rivals(old), await rivals(classic)];
      expect([a.includes('a|b'), a.includes('"c"'), b.includes('a|b'), b.includes('"c"')]).toEqual([true, false, false, true]);
      // Zapis naciśnięć zostaje na serwerze i nie wychodzi w wynikach.
      await play(other, 'q3', 'classic', { inputs: '1QUJD' });
      expect(JSON.stringify([await send('GET', '/api/stats/scores'), await send('GET', '/api/me', undefined, other)])).not.toContain('1QUJD');
      expect((await send('GET', '/api/stats/scores')).entries.find((e) => e.title === 'q3').mods).toBe('classic');
      // Wybór zasad gracza zapisuje się w profilu.
      await send('PUT', '/api/prefs', { rules: 'simple', rulesSeen: true, controlProfiles: [] }, other);
    } finally {
      await srv.close();
    }
  });

  it('osiągnięcia kampanii zostają po usunięciu trasy (0.4.69)', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-cach-'));
    const open = () => startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1', adminPassword: 'admin123' });
    let srv = await open();
    const send = async (m, p, b, tok) => {
      const r = await fetch(`http://127.0.0.1:${srv.port}${p}`, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
      return r.json();
    };
    try {
      const tok = (await send('POST', '/api/profiles', { nick: 'Kasia', password: 'haslo1' })).token;
      const song = (id) => ({ id, title: id, artist: 'X' });
      const start = async (seed) => (await send('POST', '/api/campaigns', { name: 'T', instrument: 'guitar', difficulty: 'expert', seed, stages: [[song('a'), song('b')]] }, tok)).id;
      const play = (id, songId, body) => send('POST', `/api/campaigns/${id}/result`, { songId, stars: 4, score: 1000, accuracy: 0.9, ...body }, tok);
      const got = async () => Object.keys((await send('GET', '/api/stats/player?nick=Kasia')).progress.achievements).sort();
      // Przegrana oddana w wymianie dalej się liczy: trasa nie jest bezbłędna.
      const one = await start(1);
      await play(one, 'a', {});
      expect((await play(one, 'b', { failed: true })).progress).toBeUndefined();
      await send('PATCH', `/api/campaigns/${one}`, { swap: { old: 'b', song: song('c') } }, tok);
      expect(Object.keys((await play(one, 'c', {})).progress.achievements)).toEqual(['camp1']);
      const two = await start(2);
      await play(two, 'a', { stars: 5 });
      await play(two, 'b', { stars: 5 });
      expect(await got()).toEqual(['camp1', 'campClean', 'campStars']);
      // Przegrana po końcu trasy i usunięcie kampanii niczego nie zabierają; kolejne trasy liczą się razem z usuniętymi.
      await play(two, 'a', { failed: true });
      await send('DELETE', `/api/campaigns/${one}`, undefined, tok);
      await send('DELETE', `/api/campaigns/${two}`, undefined, tok);
      expect(await got()).toEqual(['camp1', 'campClean', 'campStars']);
      const three = await start(3);
      await play(three, 'a', {});
      expect((await play(three, 'b', {})).progress.achievements).toHaveProperty('camp3');
      // Wstecz: baza sprzed 0.4.69 dostaje osiągnięcia przy starcie serwera, zarobek liczy się z konta bez wydatków.
      await srv.close();
      const db = new DatabaseSync(join(root, 'data', 'ultrahero.db'));
      const pid = db.prepare('SELECT id FROM profiles').get().id;
      const log = db.prepare('INSERT INTO ultcoin_log (profile_id, amount, reason, t) VALUES (?, ?, ?, ?)');
      log.run(pid, 60000, 'song', 111);
      log.run(pid, -59000, 'reroll', 112);
      log.run(pid, 40000, 'sponsor', 113);
      db.exec("DELETE FROM campaign_awards; DELETE FROM meta WHERE key = 'campaignAwards'; UPDATE campaigns SET ultcoins = 100000");
      db.close();
      srv = await open();
      expect(await got()).toEqual(['camp1', 'campClean', 'uc10', 'uc100', 'uc50', 'ucTour']);
      expect((await send('GET', '/api/stats/player?nick=Kasia')).progress.achievements).toMatchObject({ uc50: 111, uc100: 113 });
    } finally {
      await srv.close();
    }
  });

  it('sklep: zakup, zakładanie, kolory nicków (0.4.70)', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-shop-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1', adminPassword: 'admin123' });
    const send = async (m, p, b, tok) => {
      const r = await fetch(`http://127.0.0.1:${srv.port}${p}`, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
      return { status: r.status, ...(await r.json()) };
    };
    try {
      const tok = (await send('POST', '/api/profiles', { nick: 'Ola', password: 'haslo1' })).token;
      expect((await send('POST', '/api/shop/buy', { item: 'nickRed' })).status).toBe(401);
      expect((await send('POST', '/api/shop/buy', { item: 'nickRed' }, tok)).error).toBe('money');
      const classic = { kind: 'sparks', item: 'sparksClassic' };
      expect(await send('PUT', '/api/shop/wear', classic, tok)).toMatchObject({
        status: 200, ultcoins: 0, shop: { owned: [], worn: { sparks: 'sparksClassic' } },
      });
      expect((await send('GET', '/api/shop', undefined, tok)).shop.worn.sparks).toBe('sparksClassic');
      expect((await send('POST', '/api/shop/buy', classic, tok)).error).toBe('owned');
      expect((await send('PUT', '/api/shop/wear', { ...classic, kind: 'track' }, tok)).status).toBe(400);
      expect((await send('PUT', '/api/shop/wear', { ...classic, item: 'sparksFire' }, tok)).status).toBe(400);
      expect((await send('PUT', '/api/shop/wear', { ...classic, item: null }, tok)).shop.worn).toEqual({});
      // Serduszka (0.6.8): także przy niekupionych; losowy z ulubionych wymaga dwóch kupionych.
      expect((await send('PUT', '/api/shop/fav', { item: 'sparksSnow', on: true }, tok)).shop.fav).toEqual(['sparksSnow']);
      expect((await send('PUT', '/api/shop/fav', { item: 'nieMa', on: true }, tok)).status).toBe(400);
      expect((await send('PUT', '/api/shop/wear', { kind: 'sparks', item: 'randomFav' }, tok)).status).toBe(400);
      expect((await send('PUT', '/api/shop/fav', { item: 'sparksSnow', on: false }, tok)).shop.fav).toEqual([]);
      expect((await send('PUT', '/api/shop/fav', { item: 'sparksSnow', on: true })).status).toBe(401);
      const db = new DatabaseSync(join(root, 'data', 'ultrahero.db'));
      const pid = db.prepare('SELECT id FROM profiles').get().id;
      db.prepare('INSERT INTO ultcoin_log (profile_id, amount, reason, t) VALUES (?, ?, ?, ?)').run(pid, 100000, 'song', 1);
      db.close();
      expect((await send('POST', '/api/shop/buy', { item: 'nic' }, tok)).status).toBe(404);
      expect(await send('POST', '/api/shop/buy', { item: 'nickRed' }, tok)).toMatchObject({ status: 200, ultcoins: 90000, shop: { owned: ['nickRed'], worn: { nick: 'nickRed' } } });
      expect((await send('POST', '/api/shop/buy', { item: 'nickRed' }, tok)).error).toBe('owned');
      expect((await send('POST', '/api/shop/buy', { item: 'trackGold' }, tok)).error).toBe('money');
      // Losowy tor dopiero od dwóch kupionych, nick nigdy.
      const random = (kind) => send('PUT', '/api/shop/wear', { kind, item: 'random' }, tok);
      await send('POST', '/api/shop/buy', { item: 'trackChrome' }, tok);
      expect((await random('track')).status).toBe(400);
      // Wydane 70 tys.: osiągnięcie od razu w odpowiedzi.
      const spent = (await send('POST', '/api/shop/buy', { item: 'trackForest' }, tok)).progress.achievements;
      expect(spent).toHaveProperty('spent50');
      expect(spent).not.toHaveProperty('spent100');
      expect((await random('track')).shop.worn.track).toBe('random');
      expect((await random('nick')).status).toBe(400);
      await send('PUT', '/api/shop/wear', { kind: 'track', item: null }, tok);
      expect((await send('PUT', '/api/shop/wear', { kind: 'nick', item: 'nickPink' }, tok)).status).toBe(400);
      expect((await send('PUT', '/api/shop/wear', { kind: 'track', item: 'nickRed' }, tok)).status).toBe(400);
      expect((await send('GET', '/api/looks')).looks).toEqual({ Ola: { nick: 'nickRed' } });
      expect((await send('PUT', '/api/shop/wear', { kind: 'nick', item: null }, tok)).shop.worn).toEqual({});
      expect((await send('GET', '/api/me', undefined, tok)).shop.owned).toEqual(['nickRed', 'trackChrome', 'trackForest']);
      expect((await send('GET', '/api/stats')).looks).toEqual({});
      // Wydatki nie obniżają zarobku w rankingu.
      expect((await send('GET', '/api/stats/campaigns')).players[0]).toMatchObject({ earned: 100000, bank: 30000 });
    } finally {
      await srv.close();
    }
  });

  it('zarobek poza kampanią i znajomi w kampanii (0.5.76)', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-pay-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1', adminPassword: 'admin123' });
    const send = async (m, p, b, tok) => {
      const r = await fetch(`http://127.0.0.1:${srv.port}${p}`, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
      return { status: r.status, ...(await r.json()) };
    };
    try {
      const own = (await send('POST', '/api/profiles', { nick: 'Kasia', password: 'haslo1' })).token;
      const mate = (await send('POST', '/api/profiles', { nick: 'Jan', password: 'haslo1' })).token;
      const play = (tok, song, difficulty, rec) =>
        send('POST', '/api/scores', { key: `${song}|guitar|${difficulty}`, info: { title: song, artist: 'X', instrument: 'guitar', difficulty }, rec: { score: 1000, stars: 4, rank: 'A', accuracy: 0.9, maxCombo: 5, device: 'guitar', strum: false, ...rec } }, tok);
      // Szybka gra: stawka poziomu, premia za niebieskie gwiazdki, powtórka tego samego dnia za połowę.
      expect(await play(mate, 'q|1', 'expert', {})).toMatchObject({ paid: 200, ultcoins: 200 });
      expect((await play(mate, 'q|1', 'medium', { stars: 5, rank: 'S', accuracy: 0.99 })).paid).toBe(100);
      expect((await play(mate, 'q|2', 'medium', { stars: 5, rank: 'S', accuracy: 0.99 })).paid).toBe(200);
      expect((await play(mate, 'q|3', 'easy', { stars: 0, rank: 'D', accuracy: 0.2 })).paid).toBe(0);
      const stages = [[{ id: 'a|b', title: 'A', artist: 'X' }, { id: 'c', title: 'C', artist: 'X' }], [{ id: 'd', title: 'D', artist: 'X' }]];
      const { id } = await send('POST', '/api/campaigns', { name: 'T', instrument: 'guitar', difficulty: 'expert', seed: 1, stages }, own);
      // Wynik właściciela płaci tylko przez kampanię.
      expect((await play(own, 'a|b', 'expert', { campaign: id })).paid).toBe(0);
      // Gość zarabia według swoich gwiazdek i poziomu, a poprawka płaci tylko różnicę.
      const tour = { id };
      expect((await play(mate, 'a|b', 'medium', { stars: 3, tour })).paid).toBe(songPay(3, 'medium', 1));
      expect((await play(mate, 'a|b', 'medium', { stars: 5, tour })).paid).toBe(songPay(5, 'medium', 1) - songPay(3, 'medium', 1));
      expect((await play(mate, 'a|b', 'medium', { stars: 5, tour })).paid).toBe(0);
      // Zamknięty etap i obcy utwór: tylko zwykła stawka.
      expect((await play(mate, 'd', 'hard', { tour })).paid).toBe(150);
      expect((await play(mate, 'x', 'hard', { tour })).paid).toBe(150);
      // Trasa właściciela nie rusza się od gry gościa.
      const c = (await send('GET', `/api/campaigns/${id}`, undefined, own)).campaign;
      expect(c.ultcoins).toBe(0);
      expect(c.songs.every((s) => !s.passed)).toBe(true);
      expect((await send('DELETE', `/api/campaigns/${id}`, undefined, own)).status).toBe(200);
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('występy, rywal i brak limitu kampanii (0.4.63)', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-gig-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1', adminPassword: 'admin123' });
    const send = async (m, p, b, tok) => {
      const r = await fetch(`http://127.0.0.1:${srv.port}${p}`, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
      return { status: r.status, ...(await r.json()) };
    };
    try {
      const tok = (await send('POST', '/api/profiles', { nick: 'Kasia', password: 'haslo1' })).token;
      const other = (await send('POST', '/api/profiles', { nick: 'Duch', password: 'haslo1' })).token;
      const song = (id) => ({ id, title: id, artist: 'A' });
      const stages = Array.from({ length: 8 }, (_, s) => [0, 1, 2].map((i) => song(`s-${s}-${i}`)));
      const start = async (seed) => (await send('POST', '/api/campaigns', { name: 'X', instrument: 'guitar', difficulty: 'expert', seed, stages }, tok)).id;
      const result = (id, songId, body) => send('POST', `/api/campaigns/${id}/result`, { songId, stars: 4, score: 1000, accuracy: 0.9, ...body }, tok);
      const gig = (id, body, t = tok) => send('POST', `/api/campaigns/${id}/gig`, body, t);
      const clear = async (id, s) => {
        let r;
        for (let i = 0; i < 3; i++) r = await result(id, `s-${s}-${i}`, {});
        return r;
      };
      const ghost = (songId, score, t = other, strum = false) =>
        send('POST', '/api/scores', { key: `${songId}|guitar|expert`, info: { title: songId, artist: 'A', instrument: 'guitar', difficulty: 'expert' }, rec: { score, stars: 4, rank: 'A', accuracy: 0.9, maxCombo: 10, device: 'guitar', strum, timeline: [0, Math.floor(score / 2), score] } }, t);
      expect((await ghost('s-0-0', 900)).status).toBe(200);
      await ghost('s-0-0', 700);
      await ghost('s-0-1', 5000);
      await ghost('s-0-2', 100, tok);
      await ghost('zaklad', 2000);
      const seedOf = (kind) => Array.from({ length: 500 }, (_, i) => i).find((x) => eventKind(x, 1, 8) === kind);

      // Rywale: najlepszy przebieg innego gracza, bez własnych.
      const bet = await start(seedOf('bet'));
      const rv = (await send('GET', `/api/campaigns/${bet}/rivals`, undefined, tok)).rivals;
      expect(rv).toContainEqual({ id: 's-0-0', table: 'pad', nick: 'Duch', score: 900 });
      expect(rv.some((x) => x.id === 's-0-2' || x.score === 700)).toBe(false);
      // Wygrana z rywalem: +50% raz; zmyślony wynik rywala nic nie daje; przegrana nic nie zabiera.
      expect((await result(bet, 's-0-0', { rivalScore: 123 })).rival).toBe(0);
      expect((await result(bet, 's-0-0', { rivalScore: 900 })).rival).toBe(375);
      let r = await result(bet, 's-0-0', { rivalScore: 900 });
      expect(r.rival).toBe(0);
      expect(r.campaign.songs[0].rival).toBe(true);
      expect((await result(bet, 's-0-1', { rivalScore: 5000 }))).toMatchObject({ rival: 0, paid: 750 });
      // Propozycja tylko po zaliczonym etapie i tylko spoza trasy.
      expect((await gig(bet, { stage: 1, song: song('zaklad'), table: 'pad' })).status).toBe(409);
      await result(bet, 's-0-2', {});
      expect((await gig(bet, { stage: 1, song: song('s-3-0'), table: 'pad' })).status).toBe(400);
      expect((await gig(bet, { stage: 2, song: song('zaklad'), table: 'pad' })).status).toBe(409);
      expect((await gig(bet, { stage: 1, song: song('zaklad'), table: 'pad' }, other)).status).toBe(404);
      r = await gig(bet, { stage: 1, song: song('zaklad'), table: 'pad' });
      let g = r.campaign.events.at(-1);
      expect(g).toMatchObject({ type: 'gig', stage: 1, kind: 'bet', state: 'offer', rival: { nick: 'Duch', score: 2000 }, stake: 375 });
      expect((await gig(bet, { stage: 1, song: song('drugi') })).status).toBe(409);
      // Bez przyjęcia nie da się grać; stawka schodzi przy przyjęciu, przegrana oddaje pół, powtórka już nic.
      expect((await result(bet, 'zaklad', { gig: 1 })).status).toBe(409);
      const bank = r.campaign.bank;
      const earned = r.campaign.ultcoins;
      r = await gig(bet, { stage: 1, accept: true });
      expect(r.campaign.bank).toBe(bank - g.stake);
      expect((await gig(bet, { stage: 1, accept: false })).status).toBe(409);
      expect((await send('POST', `/api/campaigns/${bet}/play`, { songId: 'zaklad' }, tok)).status).toBe(200);
      r = await result(bet, 'zaklad', { gig: 1, score: 1500 });
      expect(r).toMatchObject({ paid: 190, gig: { state: 'lost' } });
      expect(r.ultcoins).toBe(bank - 375 + 190);
      expect(r.campaign.ultcoins).toBe(earned - 375 + 190);
      r = await result(bet, 'zaklad', { gig: 1, score: 9999 });
      expect(r).toMatchObject({ settled: true, paid: 0, ultcoins: bank - 185 });

      // Zakład bez rywala zamienia się w prośbę publiczności; wygrany zakład oddaje stawkę ×3.
      const bet2 = await start(seedOf('bet'));
      await clear(bet2, 0);
      expect((await gig(bet2, { stage: 1, song: song('bez-ducha'), table: 'pad' })).campaign.events.at(-1)).toMatchObject({ kind: 'crowd' });
      const bet3 = await start(seedOf('bet'));
      await clear(bet3, 0);
      await gig(bet3, { stage: 1, song: song('zaklad'), table: 'pad' });
      await gig(bet3, { stage: 1, accept: true });
      expect((await result(bet3, 'zaklad', { gig: 1, score: 2001 })).paid).toBe(songPay(4, 'expert', 2) + 3 * 375);

      // Radio: przegrana nic nie kosztuje i można dalej; dograne płaci z premią za celność.
      const radio = await start(seedOf('radio'));
      await clear(radio, 0);
      await gig(radio, { stage: 1, song: song('radio') });
      await gig(radio, { stage: 1, accept: true });
      expect(await result(radio, 'radio', { gig: 1, failed: true })).toMatchObject({ paid: 0, gig: { state: 'accepted', plays: 1 } });
      expect((await result(radio, 'radio', { gig: 1, accuracy: 1 })).paid).toBe(songPay(4, 'expert', 2) * 2);
      // Odrzucona propozycja zostaje odrzucona.
      await clear(radio, 1);
      await gig(radio, { stage: 2, song: song('inny') });
      expect((await gig(radio, { stage: 2, accept: false })).campaign.events.at(-1).state).toBe('declined');
      expect((await result(radio, 'inny', { gig: 2 })).status).toBe(409);

      // Charytatywny: bez wypłaty, następny sponsor +20% za gwiazdkę, tylko raz.
      const char = await start(seedOf('charity'));
      await clear(char, 0);
      await gig(char, { stage: 1, song: song('pies') });
      await gig(char, { stage: 1, accept: true });
      expect((await result(char, 'pies', { gig: 1, stars: 5 })).paid).toBe(0);
      expect((await clear(char, 1)).sponsor).toBe(200 * 2 * 2);
      expect((await clear(char, 2)).sponsor).toBe(200 * 3);

      // Koniec trasy: propozycja ×3.
      for (let s = 3; s < 8; s++) r = await clear(char, s);
      expect(r.finished).toBe(true);
      expect((await gig(char, { stage: 8, song: song('wielki') })).campaign.events.at(-1)).toMatchObject({ kind: 'finale', difficulty: 'expert' });
      await gig(char, { stage: 8, accept: true });
      expect((await result(char, 'wielki', { gig: 8 })).paid).toBe(songPay(4, 'expert', 8) * 3);

      // Konto = suma zarobków kampanii (stawki odjęte), a kampanii może być ponad 20.
      for (let i = 0; i < 22; i++) expect(await start(i)).toBeTruthy();
      const list = await send('GET', '/api/campaigns', undefined, tok);
      expect(list.campaigns).toHaveLength(27);
      // 200 UC to wynik „ducha” zapisany poza kampanią (zarobek szybkiej gry).
      expect(list.ultcoins).toBe(list.campaigns.reduce((a, c) => a + c.ultcoins, 0) + 200);
      const { token } = await send('POST', '/api/admin/login', { password: 'admin123' });
      const types = (await send('GET', '/api/admin/log?types=campaignEvent,campaignRival', undefined, token)).entries.map((e) => e.state ?? e.type);
      expect(types).toEqual(expect.arrayContaining(['accepted', 'declined', 'done', 'lost', 'campaignRival']));
    } finally {
      await srv.close();
    }
  });

  it('tworzy kampanię, płaci tylko za poprawę, otwiera etapy z przedpłatą sponsora, kończy trasę i liczy konto', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-camp-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1', adminPassword: 'admin123' });
    const base = `http://127.0.0.1:${srv.port}`;
    const send = (m, p, b, tok) =>
      fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
    try {
      const tok = (await (await send('POST', '/api/profiles', { nick: 'Kasia', password: 'haslo1' })).json()).token;
      const other = (await (await send('POST', '/api/profiles', { nick: 'Obcy', password: 'haslo1' })).json()).token;
      const song = (s, i) => ({ id: `song-${s}-${i}`, title: `T${s}${i}`, artist: 'A' });
      const stages = [0, 1, 2].map((s) => [0, 1, 2, 3, 4].map((i) => song(s, i)));
      expect((await send('GET', '/api/campaigns')).status).toBe(401);
      // Złe dane: powtórzony utwór, zły poziom.
      expect((await send('POST', '/api/campaigns', { name: 'X', instrument: 'guitar', difficulty: 'expert', seed: 1, stages: [[song(0, 0), song(0, 0)]] }, tok)).status).toBe(400);
      expect((await send('POST', '/api/campaigns', { name: 'X', instrument: 'guitar', difficulty: 'god', seed: 1, stages }, tok)).status).toBe(400);
      const made = await (await send('POST', '/api/campaigns', { name: '  Neon   Voltage Tour ', instrument: 'guitar', difficulty: 'expert', seed: 42, stages }, tok)).json();
      const id = made.id;
      expect(made.campaign).toMatchObject({ name: 'Neon Voltage Tour', stage: 0, stages: 3, ultcoins: 0, finished: null });
      expect(made.campaign.songs).toHaveLength(15);
      // Cudza kampania niewidoczna.
      expect((await send('GET', `/api/campaigns/${id}`, undefined, other)).status).toBe(404);
      const result = (songId, body) => send('POST', `/api/campaigns/${id}/result`, { songId, ...body }, tok);
      // Etap 2 jeszcze zamknięty.
      expect((await result('song-1-0', { stars: 5, score: 1000, accuracy: 1 })).status).toBe(409);
      // Przegrana nic nie płaci.
      let r = await (await result('song-0-0', { failed: true })).json();
      expect(r.paid).toBe(0);
      // 3★ = 120 × 2,5 = 300 UC; powtórka 3★ nic; poprawa do 4★ = 750 − 300 = 450.
      expect((await (await result('song-0-0', { stars: 3, score: 100, accuracy: 0.9 })).json()).paid).toBe(300);
      expect((await (await result('song-0-0', { stars: 3, score: 120, accuracy: 0.9 })).json()).paid).toBe(0);
      expect((await (await result('song-0-0', { stars: 4, score: 150, accuracy: 0.95 })).json()).paid).toBe(450);
      // Przegrana powtórka zaliczonego utworu: podejście się liczy, przegrana nie, wynik zostaje.
      r = await (await result('song-0-0', { failed: true })).json();
      expect(r.campaign.songs.find((s) => s.id === 'song-0-0')).toMatchObject({ passed: true, stars: 4, plays: 5, fails: 1 });
      // Jeszcze dwa po 4★ = 12 gwiazdek: etap zaliczony, sponsor 200 × 1 × 1 (dobrze).
      await result('song-0-1', { stars: 4, score: 150, accuracy: 0.95 });
      r = await (await result('song-0-2', { stars: 4, score: 150, accuracy: 0.95 })).json();
      expect(r).toMatchObject({ paid: 750, cleared: 1, grade: 'good', sponsor: 200, finished: false });
      expect(r.campaign.stage).toBe(1);
      // Historyjka po etapie (0.4.58): ocena z tej chwili, oznaczona jako obejrzana nie wraca.
      expect(r.campaign.events).toMatchObject([{ type: 'stage', stage: 1, grade: 'good', stars: 12, sponsor: 200, seen: false }]);
      expect((await (await send('PATCH', `/api/campaigns/${id}`, { seen: 1 }, tok)).json()).campaign.events[0].seen).toBe(true);
      expect(r.ultcoins).toBe(750 * 3 + 200);
      // Etap 2: wszystkie pięć na 1★ (słabo) = też dalej (zabezpieczenie), sponsor 200 × 2 × 0,6.
      for (let i = 0; i < 4; i++) await result(`song-1-${i}`, { stars: 1, score: 10, accuracy: 0.5 });
      r = await (await result('song-1-4', { stars: 1, score: 10, accuracy: 0.5 })).json();
      expect(r).toMatchObject({ cleared: 2, grade: 'barely', sponsor: 240 });
      // Ostatni etap: zaliczenie kończy kampanię bez przedpłaty.
      for (let i = 0; i < 2; i++) await result(`song-2-${i}`, { stars: 5, score: 999, accuracy: 1 });
      r = await (await result('song-2-2', { stars: 5, score: 999, accuracy: 1 })).json();
      expect(r).toMatchObject({ cleared: 3, finished: true, sponsor: 0 });
      expect(r.campaign.finished).toBeGreaterThan(0);
      expect(r.campaign.events.map((e) => [e.stage, e.seen])).toEqual([[1, true], [2, false], [3, false]]);
      // Po końcu dalej można poprawiać gwiazdki (dopłata).
      expect((await (await result('song-1-0', { stars: 2, score: 20, accuracy: 0.6 })).json()).paid).toBe(songPayFor(2, 2) - songPayFor(1, 2));
      const list = await (await send('GET', '/api/campaigns', undefined, tok)).json();
      expect(list.campaigns).toHaveLength(1);
      expect(list.ultcoins).toBe(list.campaigns[0].ultcoins);
      expect((await (await send('GET', '/api/me', undefined, tok)).json()).ultcoins).toBe(list.ultcoins);
      // Zmiana nazwy i zamiana utworu (stan od zera); powtórzony utwór odrzucony.
      await send('PATCH', `/api/campaigns/${id}`, { name: 'Rdza i Decybele' }, tok);
      const sw = await (await send('PATCH', `/api/campaigns/${id}`, { swap: { old: 'song-2-4', song: { id: 'nowy', title: 'Nowy', artist: 'B' } } }, tok)).json();
      expect(sw.campaign.name).toBe('Rdza i Decybele');
      expect(sw.campaign.songs.find((s) => s.id === 'nowy')).toMatchObject({ stage: 2, pos: 4, stars: 0, plays: 0 });
      expect((await send('PATCH', `/api/campaigns/${id}`, { swap: { old: 'nowy', song: { id: 'song-0-0', title: 'x', artist: 'y' } } }, tok)).status).toBe(400);
      // Płatna wymiana (0.4.60): tylko niezaliczony utwór, 500 UC z konta, zarobek kampanii bez zmian.
      const reroll = (old, song, t = tok) => send('PATCH', `/api/campaigns/${id}`, { reroll: { old, song: { id: song, title: song, artist: 'C' } } }, t);
      expect((await reroll('song-0-0', 'inny')).status).toBe(409);
      expect((await reroll('nowy', 'song-0-1')).status).toBe(400);
      const rr = await (await reroll('nowy', 'inny')).json();
      expect(rr.campaign.bank).toBe(list.ultcoins - 500);
      expect(rr.campaign.ultcoins).toBe(list.campaigns[0].ultcoins);
      expect(rr.campaign.songs.find((s) => s.id === 'inny')).toMatchObject({ stage: 2, pos: 4, plays: 0 });
      // Puste konto i zamknięty etap.
      const poor = (await (await send('POST', '/api/campaigns', { name: 'Y', instrument: 'guitar', difficulty: 'easy', seed: 1, stages }, other)).json()).id;
      const poorSwap = (old) => send('PATCH', `/api/campaigns/${poor}`, { reroll: { old, song: { id: 'z', title: 'z', artist: 'C' } } }, other);
      expect((await (await poorSwap('song-0-0')).json()).error).toBe('money');
      expect((await (await poorSwap('song-1-0')).json()).error).toBe('locked');
      // Długi utwór (0.4.61): 8 minut = podwójna wypłata; 1★ na ekspercie, etap 3 = 25 × 2,5 × 1,5 × 2.
      const longPaid = (await (await result('inny', { stars: 1, score: 5, accuracy: 0.5, lengthMs: 480000 })).json()).paid;
      expect(longPaid).toBe(190);
      // Usunięcie: kampania znika, Ultcoiny na koncie zostają.
      const before = list.ultcoins - 500 + longPaid;
      await send('DELETE', `/api/campaigns/${id}`, undefined, tok);
      const after = await (await send('GET', '/api/campaigns', undefined, tok)).json();
      expect(after.campaigns).toHaveLength(0);
      expect(after.ultcoins).toBeGreaterThanOrEqual(before);
      const admin = (await (await send('POST', '/api/admin/login', { password: 'admin123' })).json()).token;
      const types = (await (await send('GET', '/api/admin/log', undefined, admin)).json()).entries.map((e) => e.type);
      expect(types).toEqual(expect.arrayContaining(['campaignStart', 'campaignStage', 'campaignFinish', 'campaignReroll', 'campaignDelete']));
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

/** Wypłata na poziomie eksperta (pomocnik testu, te same liczby co `songPay`). */
function songPayFor(stars, stage) {
  const base = [0, 25, 60, 120, 300, 600][stars];
  return Math.round((base * 2.5 * (1 + 0.25 * (stage - 1))) / 5) * 5;
}

describe('Czas gry (0.4.55)', () => {
  it('zapisuje podejście kilka razy, domyka je raz, pisze do dziennika i liczy z wynikiem bez powtórki', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-time-'));
    const srv = await startServer({ mode: 'home', songsDir: () => null, distDir: join(root, 'dist'), dataDir: join(root, 'data'), port: 0, host: '127.0.0.1', adminPassword: 'admin123' });
    const base = `http://127.0.0.1:${srv.port}`;
    const send = (m, p, b, tok) =>
      fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b) });
    try {
      const tok = (await (await send('POST', '/api/profiles', { nick: 'Iga', password: 'haslo1' })).json()).token;
      const other = (await (await send('POST', '/api/profiles', { nick: 'Obcy', password: 'haslo1' })).json()).token;
      const id = 'a'.repeat(32);
      const play = { id, kind: 'solo', outcome: 'playing', sec: 5, title: 'Song A', artist: 'X', instrument: 'guitar', difficulty: 'hard' };
      // Raport zgubionych klatek (0.6.10): tylko zalogowany, tylko właściwy kształt.
      const report = { v: 1, kind: 'song', list: [], avg: 120 };
      expect((await send('POST', '/api/frames', { report })).status).toBe(401);
      expect((await send('POST', '/api/frames', { report: { ...report, list: Array(61).fill({}) } }, tok)).status).toBe(400);
      expect((await send('POST', '/api/frames', { report: { ...report, title: 'x'.repeat(40000) } }, tok)).status).toBe(400);
      expect((await send('POST', '/api/frames', { report }, tok)).status).toBe(200);
      expect((await send('POST', '/api/playtime', play)).status).toBe(401);
      expect((await send('POST', '/api/playtime', { ...play, sec: 0 }, tok)).status).toBe(400);
      expect((await send('POST', '/api/playtime', { ...play, kind: 'inne' }, tok)).status).toBe(400);
      expect((await send('POST', '/api/playtime', play, tok)).status).toBe(200);
      expect((await send('POST', '/api/playtime', { ...play, sec: 99 }, other)).status).toBe(403);
      // Przegrana: koniec zapisany raz, spóźniony zapis nic nie psuje.
      const end = await (await send('POST', '/api/playtime', { ...play, sec: 80, outcome: 'failed' }, tok)).json();
      expect(end.progress.time).toEqual({ finished: 0, failed: 80, quit: 0, practice: 0, older: 0 });
      await send('POST', '/api/playtime', { ...play, sec: 35 }, tok);
      // Ukończony utwór z tym samym podejściem przy wyniku; token w treści (sendBeacon).
      const done = 'b'.repeat(32);
      await send('POST', '/api/playtime', { ...play, id: done, sec: 190, outcome: 'finished', token: tok });
      const rec = { score: 1000, stars: 3, rank: 'B', accuracy: 0.9, maxCombo: 10, device: 'gamepad', strum: false, feats: { sec: 180 }, play: done };
      const r = await (await send('POST', '/api/scores', { key: 's|guitar|hard', info: { title: 'Song A', artist: 'X', instrument: 'guitar', difficulty: 'hard' }, rec }, tok)).json();
      expect(r.progress.seconds).toBe(80 + 190);
      await send('POST', '/api/playtime', { ...play, id: 'c'.repeat(32), kind: 'practice', sec: 600, outcome: 'quit' }, tok);
      expect((await (await send('GET', '/api/stats/player?nick=Iga')).json()).progress.time).toEqual({ finished: 190, failed: 80, quit: 0, practice: 600, older: 0 });
      const admin = (await (await send('POST', '/api/admin/login', { password: 'admin123' })).json()).token;
      const ends = (await (await send('GET', '/api/admin/log', undefined, admin)).json()).entries.filter((e) => e.type === 'playEnd');
      expect(ends.map((e) => [e.what, e.count])).toEqual([['practice', 600], ['failed', 80]]);
    } finally {
      await srv.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('biblioteka na serwerze domowym: narzędzia administratora (autor 2026-12-23)', () => {
  it('ukrywa graczom przyciski, dopóki administrator ich nie włączy; indeks zapisuje też administrator', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uh-tools-'));
    mkdirSync(join(root, 'dist'));
    mkdirSync(join(root, 'songs'));
    writeFileSync(join(root, 'dist', 'index.html'), 'gra');
    writeFileSync(join(root, 'songs', 'A.sng'), 'SNGPKG');
    const run = (mode) => startServer({ mode, songsDir: () => join(root, 'songs'), distDir: join(root, 'dist'), dataDir: join(root, `data-${mode}`), adminPassword: 'tajne', singerLookup: false, port: 0, host: '127.0.0.1' });
    const srv = await run('home'), app = await run('local');
    const base = `http://127.0.0.1:${srv.port}`;
    const call = async (path, method = 'GET', body, tok) => {
      const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: body && JSON.stringify(body) });
      return { status: r.status, body: await r.json() };
    };
    try {
      const players = async () => (await call('/api/info')).body.players;
      expect(await players()).toEqual({ songs: false, rescan: false });
      expect((await (await fetch(`http://127.0.0.1:${app.port}/api/info`)).json()).players).toEqual({ songs: true, rescan: true });
      const player = (await call('/api/profiles', 'POST', { nick: 'Gracz', password: 'haslo1' })).body.token;
      for (const [path, method] of [['/api/admin/players', 'PUT'], ['/api/admin/singers', 'POST']]) expect((await call(path, method, { songs: true }, player)).status).toBe(401);
      const admin = (await call('/api/admin/login', 'POST', { password: 'tajne' })).body.token;
      expect((await call('/api/admin/players', 'PUT', { songs: true }, admin)).body).toEqual({ songs: true, rescan: false });
      expect(await players()).toEqual({ songs: true, rescan: false });
      const song = { key: 'A.sng', kind: 'sng', mtime: 1, v: 2, meta: { title: 'A', artist: 'X' }, parts: [], audio: [], chartFile: 'notes.mid', lyrics: false };
      expect((await call('/api/library/index', 'PUT', { songs: [song] }, admin)).body).toEqual({ saved: 1 });
      expect((await call('/api/admin/singers', 'POST', {}, admin)).body).toEqual({ artists: 1, matched: 0, left: 0 });
    } finally {
      await Promise.all([srv.close(), app.close()]);
      rmSync(root, { recursive: true, force: true });
    }
  });
});
