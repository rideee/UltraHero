// Statystyki do stron /stats (publiczna) i /admin (autor 2026-12-10). Liczone z bazy przy każdym zapytaniu.
// Publiczne dane to tylko to, co i tak widać w grze: nicki, wyniki, rozegrane utwory. Bez nieudanych logowań,
// działań administratora, ustawień i sesji.
// SPDX-License-Identifier: GPL-3.0-or-later

import { parseAnalysis, parseSections } from './store.mjs';
const DAY = 86400e3;
const RANKS = ['S', 'A', 'B', 'C', 'D'];
const DIFFS = ['expert', 'hard', 'medium', 'easy'];

/** Klucz dnia w strefie serwera (RRRR-MM-DD). */
export function dayKey(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Ostatnie `days` dni (od najstarszego) z zerami dla dni bez zdarzeń. */
export function perDay(times, days, now = Date.now()) {
  const counts = new Map();
  for (const t of times) counts.set(dayKey(t), (counts.get(dayKey(t)) ?? 0) + 1);
  const out = [];
  const end = new Date(now);
  end.setHours(12, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const k = dayKey(end.getTime() - i * DAY);
    out.push({ day: k, n: counts.get(k) ?? 0 });
  }
  return out;
}

/** Zdarzenia danego typu od `since` (ms), najstarsze najpierw. */
function events(db, types, since = 0) {
  const q = `SELECT t, data FROM events WHERE t >= ? AND json_extract(data, '$.type') IN (${types.map(() => '?').join(',')}) ORDER BY t`;
  return db
    .prepare(q)
    .all(since, ...types)
    .map((r) => ({ t: r.t, ...JSON.parse(r.data) }));
}

/** Publiczne statystyki serwera. */
export function publicStats(store, now = Date.now()) {
  const db = store.db;
  const profiles = db.prepare('SELECT id, nick, created, deleted FROM profiles').all();
  const active = profiles.filter((p) => !p.deleted);
  const plays = events(db, ['play']);
  const nickOf = new Map(active.map((p) => [p.nick.toLowerCase(), p.nick]));

  // Wszystkie ukończone gry (każdy zapisany wynik; autor 2026-12-10: liczy się każde podejście).
  const all = db
    .prepare('SELECT s.profile_id, s.rank, s.accuracy, pt.difficulty, pt.instrument FROM scores s JOIN parts pt ON pt.profile_id = s.profile_id AND pt.key = s.key')
    .all();
  // Gracze: rozegrane utwory (z dziennika), rekordy (najlepszy wynik na partię), średnia celność rekordów.
  const best = db
    .prepare(
      `SELECT b.profile_id, b.score, b.rank, b.accuracy, b.stars, pt.difficulty, pt.instrument FROM (
         SELECT s.*, ROW_NUMBER() OVER (PARTITION BY s.profile_id, s.key, s.strum, s.mods ORDER BY s.score DESC, s.date ASC, s.id ASC) AS n FROM scores s) b
       JOIN parts pt ON pt.profile_id = b.profile_id AND pt.key = b.key WHERE b.n = 1`,
    )
    .all();
  const players = new Map(
    active.map((p) => [p.id, { _id: p.id, nick: p.nick, joined: p.created, plays: 0, lastPlay: null, records: 0, finished: 0, total: 0, accSum: 0, ranks: { S: 0, A: 0, B: 0, C: 0, D: 0 }, stars: 0 }]),
  );
  const byNick = new Map([...players.values()].map((p) => [p.nick.toLowerCase(), p]));
  for (const e of plays) {
    for (const n of e.nicks ?? []) {
      const p = byNick.get(String(n).toLowerCase());
      if (!p) continue;
      p.plays++;
      p.lastPlay = e.t;
    }
  }
  const ranks = { S: 0, A: 0, B: 0, C: 0, D: 0 };
  const diffs = { expert: 0, hard: 0, medium: 0, easy: 0 };
  const instruments = {};
  for (const r of all) {
    if (RANKS.includes(r.rank)) ranks[r.rank]++;
    if (DIFFS.includes(r.difficulty)) diffs[r.difficulty]++;
    instruments[r.instrument] = (instruments[r.instrument] ?? 0) + 1;
    const p = players.get(r.profile_id);
    if (p) p.finished++;
  }
  for (const r of best) {
    const p = players.get(r.profile_id);
    if (!p) continue;
    p.records++;
    p.total += r.score;
    p.accSum += r.accuracy;
    p.stars += r.stars;
    if (RANKS.includes(r.rank)) p.ranks[r.rank]++;
  }

  // Najczęściej grane utwory (z dziennika).
  const songs = new Map();
  for (const e of plays) {
    const k = `${e.title}\u0000${e.artist ?? ''}`;
    const s = songs.get(k) ?? { title: e.title, artist: e.artist ?? '', plays: 0, last: 0 };
    s.plays++;
    s.last = e.t;
    songs.set(k, s);
  }
  const topSongs = [...songs.values()].sort((a, b) => b.plays - a.plays || b.last - a.last).slice(0, 10);

  // Ostatnio grane (0.4.57): ostatnie ukończone gry, te same dane co zakładka Wyniki, bez id.
  const recent = scoreList(db, { size: 8, sections: true, store }).entries.map(({ id: _i, deleted: _d, ...r }) => r);

  const modes = { solo: 0, versus: 0, coop: 0 };
  for (const e of plays) if (e.mode in modes) modes[e.mode]++;

  const list = [...players.values()]
    .map(({ accSum, _id, ...p }) => {
      // Poziom i osiągnięcia (0.4.43, plan 0.5 krok 6).
      const pr = store.progress(_id);
      const look = store.look(_id);
      return { ...p, accuracy: p.records ? accSum / p.records : null, level: pr.level, xp: pr.xp, achievements: Object.keys(pr.achievements).length, ...(look.avatar ? { avatar: look.avatar } : {}) };
    })
    .sort((a, b) => b.total - a.total || a.nick.localeCompare(b.nick, 'pl'));

  return {
    generated: now,
    looks: store.nickLooks(),
    totals: {
      players: active.length,
      plays: plays.length,
      songs: songs.size,
      records: best.length,
      scores: all.length,
      coop: Number(db.prepare('SELECT COUNT(*) AS n FROM coop_scores').get().n),
      // Setlisty (0.4.32): przebiegi, różne setlisty, wyniki zagrane w setliście.
      setlistRuns: Number(db.prepare('SELECT COUNT(*) AS n FROM setlist_runs').get().n),
      setlists: Number(db.prepare('SELECT COUNT(DISTINCT key) AS n FROM setlist_runs').get().n),
      setlistScores: Number(db.prepare('SELECT COUNT(*) AS n FROM scores WHERE setlist IS NOT NULL').get().n),
      campaigns: Number(db.prepare('SELECT COUNT(*) AS n FROM campaigns c JOIN profiles p ON p.id = c.profile_id WHERE p.deleted = 0').get().n),
      playsWeek: plays.filter((e) => e.t >= now - 7 * DAY).length,
    },
    playsPerDay: perDay(
      plays.map((e) => e.t),
      30,
      now,
    ),
    modes,
    ranks,
    difficulties: diffs,
    instruments,
    topSongs,
    players: list,
    recent,
    boards: store.allBoards(Infinity, true),
    coop: store.coopAll(),
  };
}

/** Statystyki dla administratora: publiczne plus logowania, nieudane logowania, sesje, baza. */
export function adminStats(store, extra, now = Date.now()) {
  const db = store.db;
  const since = now - 30 * DAY;
  const logins = events(db, ['login'], since);
  const fails = events(db, ['loginFail', 'adminFail'], since);
  const sessions = db
    .prepare('SELECT COUNT(*) AS n, COUNT(DISTINCT profile_id) AS p FROM sessions s JOIN profiles x ON x.id = s.profile_id WHERE x.deleted = 0')
    .get();
  return {
    ...publicStats(store, now),
    loginsPerDay: perDay(
      logins.map((e) => e.t),
      30,
      now,
    ),
    failsPerDay: perDay(
      fails.map((e) => e.t),
      30,
      now,
    ),
    failsWeek: fails.filter((e) => e.t >= now - 7 * DAY).length,
    sessions: { open: Number(sessions.n), players: Number(sessions.p) },
    events: Number(db.prepare('SELECT COUNT(*) AS n FROM events').get().n),
    scoresStored: Number(db.prepare('SELECT COUNT(*) AS n FROM scores').get().n),
    deletedProfiles: Number(db.prepare('SELECT COUNT(*) AS n FROM profiles WHERE deleted != 0').get().n),
    libraryIssues: Number(db.prepare('SELECT COUNT(*) AS n FROM library_issues').get().n),
    ...extra,
  };
}

/** Typy zdarzeń dziennika (filtr w panelu). */
export const LOG_TYPES = ['adminSongFix', 'login', 'loginFail', 'created', 'logout', 'play', 'setlist', 'library', 'admin', 'adminFail', 'adminCreate', 'adminPassword', 'adminDelete', 'adminScore', 'adminPrefs', 'adminSessions', 'adminBackup', 'adminSongHide', 'adminSongShow', 'adminUpload', 'adminSongDelete', 'adminSongRestore', 'adminTrash', 'adminLook', 'profileLook', 'profilePassword', 'profileSessions', 'statsLogin', 'playEnd', 'campaignStart', 'campaignPlay', 'campaignStage', 'campaignFinish', 'campaignReroll', 'campaignEvent', 'campaignRival', 'campaignDelete', 'shopBuy'];

/**
 * Dziennik z filtrami: `types` (lista), `nick` (dokładny, bez wielkości liter; także w składzie gry),
 * `q` (tekst w całym wpisie), `from`/`to` (ms). Najnowsze najpierw, strony po `size`.
 */
export function filteredLog(db, { types = [], nick = '', q = '', from = 0, to = 0, page = 0, size = 50 } = {}) {
  const where = [];
  const args = [];
  const ts = types.filter((t) => LOG_TYPES.includes(t));
  if (ts.length) {
    where.push(`json_extract(data, '$.type') IN (${ts.map(() => '?').join(',')})`);
    args.push(...ts);
  }
  if (nick) {
    where.push(`(lower(json_extract(data, '$.nick')) = ? OR EXISTS (SELECT 1 FROM json_each(data, '$.nicks') j WHERE lower(j.value) = ?))`);
    args.push(nick.toLowerCase(), nick.toLowerCase());
  }
  if (q) {
    where.push('lower(data) LIKE ? ESCAPE \'\\\'');
    args.push(`%${q.toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  }
  if (from) {
    where.push('t >= ?');
    args.push(from);
  }
  if (to) {
    where.push('t < ?');
    args.push(to);
  }
  const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = Number(db.prepare(`SELECT COUNT(*) AS n FROM events ${w}`).get(...args).n);
  const pages = Math.max(1, Math.ceil(total / size));
  const p = Math.min(Math.max(0, Math.floor(page) || 0), pages - 1);
  const entries = db
    .prepare(`SELECT t, data FROM events ${w} ORDER BY t DESC, id DESC LIMIT ? OFFSET ?`)
    .all(...args, size, p * size)
    .map((r) => ({ t: r.t, ...JSON.parse(r.data) }));
  return { entries, page: p, pages, total, size };
}

/** Pojedyncze wyniki (wszystkie zapisane, nie tylko rekordy) do przeglądania i usuwania. */
export function scoreList(db, { q = '', page = 0, size = 50, sections = false, store = null } = {}) {
  const args = [];
  let w = '';
  if (q) {
    w = `WHERE lower(p.nick || ' ' || pt.title || ' ' || pt.artist) LIKE ? ESCAPE '\\'`;
    args.push(`%${q.toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  }
  const from = `FROM scores s JOIN profiles p ON p.id = s.profile_id JOIN parts pt ON pt.profile_id = s.profile_id AND pt.key = s.key ${w}`;
  const total = Number(db.prepare(`SELECT COUNT(*) AS n ${from}`).get(...args).n);
  const pages = Math.max(1, Math.ceil(total / size));
  const pg = Math.min(Math.max(0, Math.floor(page) || 0), pages - 1);
  const tours = new Map();
  const entries = db
    .prepare(
      `SELECT s.id, s.profile_id, s.key, s.campaign, s.score, s.stars, s.rank, s.accuracy, s.max_combo, s.date, s.device, s.strum, s.mods, s.sections, s.analysis, EXISTS (SELECT 1 FROM score_inputs i WHERE i.score_id = s.id AND i.data LIKE '2%') AS replay, p.nick, p.deleted, pt.title, pt.artist, pt.instrument, pt.difficulty
       ${from} ORDER BY s.date DESC, s.id DESC LIMIT ? OFFSET ?`,
    )
    .all(...args, size, pg * size)
    .map((r) => ({
      id: Number(r.id),
      score: r.score,
      stars: r.stars,
      rank: r.rank,
      accuracy: r.accuracy,
      maxCombo: r.max_combo,
      date: r.date,
      device: r.device ?? 'keyboard',
      strum: !!r.strum,
      ...(r.mods ? { mods: r.mods } : {}),
      // Powtórkę gra pobiera osobno, po partii, nicku i dacie.
      ...(r.replay ? { replay: true, key: r.key } : {}),
      nick: r.nick,
      deleted: !!r.deleted,
      title: r.title,
      artist: r.artist,
      instrument: r.instrument,
      difficulty: r.difficulty,
      ...(store && r.campaign ? { tour: store.scoreTour(r, tours) } : {}),
      ...(sections && r.sections ? { sections: parseSections(r.sections) } : {}),
      ...(sections && r.analysis ? { analysis: parseAnalysis(r.analysis) } : {}),
    }));
  return { entries, page: pg, pages, total, size };
}

/** Ilu graczy z choć jednym wynikiem ma każde osiągnięcie; liczone najwyżej raz na minutę. */
const rarity = new WeakMap();
function rarityOf(store) {
  const old = rarity.get(store);
  if (old && Date.now() - old.t < 60e3) return old.data;
  const got = {};
  const ids = store.db.prepare('SELECT id FROM profiles p WHERE deleted = 0 AND EXISTS (SELECT 1 FROM scores s WHERE s.profile_id = p.id)').all();
  for (const { id } of ids) for (const a of Object.keys(store.progress(id).achievements)) got[a] = (got[a] ?? 0) + 1;
  const data = { players: ids.length, got };
  rarity.set(store, { t: Date.now(), data });
  return data;
}

/**
 * Publiczna strona gracza na /stats (0.4.43, plan 0.5 krok 6): poziom, osiągnięcia, ostatnio grane, rekordy
 * (najlepszy wynik na partię, tryb i modyfikatory). Bez id, sesji i ustawień.
 */
export function playerPage(store, nick) {
  const db = store.db;
  const p = db.prepare('SELECT id, nick, created FROM profiles WHERE lower(nick) = lower(?) AND deleted = 0').get(String(nick));
  if (!p) return null;
  const row = (r) => ({
    score: r.score,
    stars: r.stars,
    rank: r.rank,
    accuracy: r.accuracy,
    maxCombo: r.max_combo,
    date: r.date,
    device: r.device ?? 'keyboard',
    strum: !!r.strum,
    ...(r.mods ? { mods: r.mods } : {}),
    title: r.title,
    artist: r.artist,
    instrument: r.instrument,
    difficulty: r.difficulty,
    ...(r.campaign ? { tour: store.scoreTour(r, tours) } : {}),
  });
  const tours = new Map();
  const cols = 's.profile_id, s.key, s.campaign, s.score, s.stars, s.rank, s.accuracy, s.max_combo, s.date, s.device, s.strum, s.mods, pt.title, pt.artist, pt.instrument, pt.difficulty';
  const join = 'JOIN parts pt ON pt.profile_id = s.profile_id AND pt.key = s.key';
  const recent = db.prepare(`SELECT ${cols} FROM scores s ${join} WHERE s.profile_id = ? ORDER BY s.date DESC, s.id DESC LIMIT 20`).all(p.id).map(row);
  const records = db
    .prepare(
      `SELECT ${cols} FROM (SELECT s.*, ROW_NUMBER() OVER (PARTITION BY s.key, s.strum, s.mods ORDER BY s.score DESC, s.date ASC, s.id ASC) AS n FROM scores s WHERE s.profile_id = ?) s
       ${join} WHERE s.n = 1 ORDER BY s.score DESC LIMIT 30`,
    )
    .all(p.id)
    .map(row);
  const finished = Number(db.prepare('SELECT COUNT(*) AS n FROM scores WHERE profile_id = ?').get(p.id).n);
  const artists = db
    .prepare('SELECT pt.artist, COUNT(*) AS n FROM scores s JOIN parts pt ON pt.profile_id = s.profile_id AND pt.key = s.key WHERE s.profile_id = ? GROUP BY pt.artist ORDER BY n DESC, pt.artist LIMIT 5')
    .all(p.id)
    .map((r) => ({ artist: r.artist, plays: Number(r.n) }));
  return { rarity: rarityOf(store), artists, wallet: store.walletCounts(p.id), tours: store.toursDone(p.id), ...(store.prefs(p.id)?.band ? { band: store.prefs(p.id).band } : {}), nick: p.nick, joined: p.created, finished, progress: store.progress(p.id), look: store.look(p.id), ultcoins: { bank: store.ultcoins(p.id), earned: store.ultcoinRanking().find((r) => r.nick === p.nick)?.earned ?? 0 }, campaigns: store.publicCampaigns(p.id), recent, records };
}

/** Szczegóły profilu dla administratora: ustawienia, sesje, liczba wyników. */
export function profileDetail(store, id) {
  const db = store.db;
  const p = db.prepare('SELECT id, nick, created FROM profiles WHERE id = ? AND deleted = 0').get(id);
  if (!p) return null;
  const sessions = db.prepare('SELECT created, last_seen FROM sessions WHERE profile_id = ? ORDER BY last_seen DESC').all(id);
  return {
    id: p.id,
    nick: p.nick,
    created: p.created,
    scores: Number(db.prepare('SELECT COUNT(*) AS n FROM scores WHERE profile_id = ?').get(id).n),
    sessions: sessions.map((s) => ({ created: s.created, lastSeen: s.last_seen })),
    prefs: store.prefs(id),
    look: store.look(id),
  };
}
