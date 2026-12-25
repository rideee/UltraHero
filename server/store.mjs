// Profile graczy, sesje, wyniki, kooperacja i dziennik zdarzeń w bazie SQLite w jednym pliku
// (DATA_DIR/ultrahero.db, wbudowany moduł node:sqlite, bez osobnego serwera bazy; autor 2026-12-10).
// Hasła jako skróty scrypt z solą: nie da się ich odczytać, ale administrator może profil usunąć
// albo ustawić mu nowe hasło. Tokeny sesji też tylko jako skróty SHA-256.
// Przy pierwszym starcie baza wczytuje dawne pliki (ultrahero-data.json, dziennik logs/*.jsonl) i zostawia je
// obok z dopiskiem `.imported` jako kopię.
// SPDX-License-Identifier: GPL-3.0-or-later
import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { isRandom, poolOf, RANDOM_KINDS, RANDOM_MIN, shopItem } from './shop.mjs';
import { CAMPAIGNS_DONE, progressOf, SHOP_N, SPENT_K, TOUR_ULTCOINS, ULTCOINS_K } from './progress.mjs';
import { CHARITY_FAME, REROLL_COST, betStake, eventKind, gigPay, gigStage, guestPay, harderLevel, payImprovement, goalPay, isBlue, roadAt, roundPay, tourMult, quickPay, rivalPay, sponsorAdvance, sponsorMult, stageGrade, stagePassed, stageStars } from './campaignRules.mjs';

// Bez limitu (autor 2026-12-10): każdy wynik zostaje na zawsze i jest widoczny w rankingach.
export const KEEP_PER_PART = Infinity;
export const KEEP_TEAMS = Infinity;
export const NICK_RE = /^[\p{L}\p{N} _.\-]{2,16}$/u;
export const MIN_PASSWORD = 4;

function scryptAsync(password, salt) {
  return new Promise((ok, fail) => scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (e, key) => (e ? fail(e) : ok(key))));
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt);
  return { salt: salt.toString('base64'), hash: hash.toString('base64') };
}

export async function checkPassword(password, rec) {
  if (!rec?.salt || !rec?.hash) return false;
  const hash = await scryptAsync(String(password), Buffer.from(rec.salt, 'base64'));
  const want = Buffer.from(rec.hash, 'base64');
  return want.length === hash.length && timingSafeEqual(want, hash);
}

export const sha256 = (s) => createHash('sha256').update(s).digest('hex');
export const nickKey = (nick) => nick.trim().toLocaleLowerCase('pl');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY, nick TEXT NOT NULL, nick_key TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created INTEGER NOT NULL, last_seen INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_profile ON sessions(profile_id);
CREATE TABLE IF NOT EXISTS parts (
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, key TEXT NOT NULL,
  title TEXT NOT NULL, artist TEXT NOT NULL, instrument TEXT NOT NULL, difficulty TEXT NOT NULL,
  PRIMARY KEY (profile_id, key));
CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_id TEXT NOT NULL, key TEXT NOT NULL,
  score INTEGER NOT NULL, stars INTEGER NOT NULL, rank TEXT NOT NULL, accuracy REAL NOT NULL,
  max_combo INTEGER NOT NULL, date INTEGER NOT NULL,
  FOREIGN KEY (profile_id, key) REFERENCES parts(profile_id, key) ON DELETE CASCADE);
CREATE INDEX IF NOT EXISTS scores_part ON scores(profile_id, key);
CREATE INDEX IF NOT EXISTS scores_key ON scores(key);
CREATE TABLE IF NOT EXISTS setlist_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_id TEXT NOT NULL REFERENCES profiles(id), key TEXT NOT NULL, name TEXT NOT NULL,
  items TEXT NOT NULL, results TEXT NOT NULL, score INTEGER NOT NULL, stars INTEGER NOT NULL, accuracy REAL NOT NULL,
  done INTEGER NOT NULL, total INTEGER NOT NULL, tbl TEXT NOT NULL, break_s INTEGER NOT NULL, duration INTEGER NOT NULL,
  device TEXT NOT NULL, date INTEGER NOT NULL, private INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS setlist_runs_key ON setlist_runs(key);
CREATE TABLE IF NOT EXISTS setlists (
  id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id), name TEXT NOT NULL, key TEXT NOT NULL,
  items TEXT NOT NULL, public INTEGER NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS setlists_owner ON setlists(profile_id);
CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id), name TEXT NOT NULL,
  instrument TEXT NOT NULL, difficulty TEXT NOT NULL, seed INTEGER NOT NULL, stages INTEGER NOT NULL,
  stage INTEGER NOT NULL DEFAULT 0, events TEXT NOT NULL DEFAULT '[]', ultcoins INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL, last_play INTEGER NOT NULL, finished INTEGER);
CREATE INDEX IF NOT EXISTS campaigns_owner ON campaigns(profile_id);
CREATE TABLE IF NOT EXISTS campaign_songs (
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE, song_id TEXT NOT NULL,
  stage INTEGER NOT NULL, pos INTEGER NOT NULL, title TEXT NOT NULL, artist TEXT NOT NULL,
  stars INTEGER NOT NULL DEFAULT 0, score INTEGER NOT NULL DEFAULT 0, accuracy REAL NOT NULL DEFAULT 0,
  passed INTEGER NOT NULL DEFAULT 0, plays INTEGER NOT NULL DEFAULT 0, fails INTEGER NOT NULL DEFAULT 0,
  paid INTEGER NOT NULL DEFAULT 0, rival INTEGER NOT NULL DEFAULT 0, last INTEGER,
  PRIMARY KEY (campaign_id, song_id));
CREATE TABLE IF NOT EXISTS ultcoin_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, profile_id TEXT NOT NULL, campaign_id TEXT, amount INTEGER NOT NULL,
  reason TEXT NOT NULL, song_id TEXT, t INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ultcoin_owner ON ultcoin_log(profile_id);
CREATE TABLE IF NOT EXISTS campaign_guests (
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE, slot TEXT NOT NULL, profile_id TEXT NOT NULL,
  paid INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (campaign_id, slot, profile_id));
CREATE TABLE IF NOT EXISTS score_inputs (score_id INTEGER PRIMARY KEY REFERENCES scores(id) ON DELETE CASCADE, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS campaign_awards (
  profile_id TEXT NOT NULL, id TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (profile_id, id));
CREATE TABLE IF NOT EXISTS shop_items (
  profile_id TEXT NOT NULL, item TEXT NOT NULL, price INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (profile_id, item));
CREATE TABLE IF NOT EXISTS shop_favs (profile_id TEXT NOT NULL, item TEXT NOT NULL, PRIMARY KEY (profile_id, item));
CREATE TABLE IF NOT EXISTS shop_worn (
  profile_id TEXT NOT NULL, kind TEXT NOT NULL, item TEXT NOT NULL, PRIMARY KEY (profile_id, kind));
CREATE TABLE IF NOT EXISTS play_sessions (
  id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id), kind TEXT NOT NULL, outcome TEXT NOT NULL,
  title TEXT NOT NULL, artist TEXT NOT NULL, instrument TEXT NOT NULL, difficulty TEXT NOT NULL,
  sec INTEGER NOT NULL, started INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS play_sessions_owner ON play_sessions(profile_id);
CREATE TABLE IF NOT EXISTS frame_logs (id INTEGER PRIMARY KEY, profile_id TEXT NOT NULL, t INTEGER NOT NULL, report TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS profile_look (
  profile_id TEXT PRIMARY KEY REFERENCES profiles(id), avatar BLOB, avatar_type TEXT, avatar_v INTEGER NOT NULL DEFAULT 0,
  bio TEXT NOT NULL DEFAULT '', fav TEXT, updated INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS coop_songs (key TEXT PRIMARY KEY, title TEXT NOT NULL, artist TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS coop_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT NOT NULL REFERENCES coop_songs(key) ON DELETE CASCADE,
  score INTEGER NOT NULL, stars INTEGER NOT NULL, date INTEGER NOT NULL, players TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS coop_key ON coop_scores(key);
CREATE TABLE IF NOT EXISTS library_issues (
  path TEXT NOT NULL, message TEXT NOT NULL, first INTEGER NOT NULL, PRIMARY KEY (path, message));
CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS events_t ON events(t);
CREATE TABLE IF NOT EXISTS hidden_songs (path TEXT PRIMARY KEY, t INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS song_trash (name TEXT PRIMARY KEY, path TEXT NOT NULL, t INTEGER NOT NULL, size INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS song_index (key TEXT PRIMARY KEY, mtime INTEGER NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS player_prefs (
  profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE, data TEXT NOT NULL, updated INTEGER NOT NULL);
`;

const ORDER = 'score DESC, date ASC, id ASC';
/** Sekcje wyniku z bazy (JSON); zepsuty zapis = brak. */
/** Analiza wyniku z bazy (JSON); zepsuty zapis = brak. */
export const parseAnalysis = (s) => {
  try {
    const v = JSON.parse(s);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : undefined;
  } catch {
    return undefined;
  }
};
export const parseSections = (s) => {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : undefined;
  } catch {
    return undefined;
  }
};
/** Zestaw zasad z klucza modyfikatorów (jak `rulesetOf` w grze). */
const rulesOf = (mods) => (String(mods ?? '').split('+').includes('classic') ? 'classic' : 'simple');
const scoreRec = (r) => ({ score: r.score, stars: r.stars, rank: r.rank, accuracy: r.accuracy, maxCombo: r.max_combo, date: r.date, device: r.device ?? 'keyboard', strum: !!r.strum, ...(r.mods ? { mods: r.mods } : {}), ...(r.feats?.includes('"fc":true') ? { feats: { fc: true } } : {}) });
export const DEVICES = ['keyboard', 'gamepad', 'guitar'];

/** Wiersz `setlist_runs` → przebieg setlisty dla klienta (bez id profilu). */
function setlistRun(r) {
  const parse = (v) => {
    try {
      return JSON.parse(v);
    } catch {
      return [];
    }
  };
  return { nick: r.nick, key: r.key, name: r.name, items: parse(r.items), results: parse(r.results), score: r.score, stars: r.stars, accuracy: r.accuracy, done: r.done, total: r.total, table: r.tbl, breakS: r.break_s, duration: r.duration, device: r.device, date: r.date };
}
const profileRec = (r) => (r ? { id: r.id, nick: r.nick, salt: r.salt, hash: r.hash, created: r.created } : null);

export class Store {
  constructor(dir) {
    mkdirSync(dir, { recursive: true });
    this.dir = dir;
    this.file = join(dir, 'ultrahero.db');
    this.db = new DatabaseSync(this.file);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
    this.db.exec(SCHEMA);
    // 0.2.9: usunięty profil zostaje jako nick przy swoich wynikach (autor 2026-12-10), bez hasła i logowania.
    if (!this.db.prepare('PRAGMA table_info(profiles)').all().some((c) => c.name === 'deleted')) {
      this.db.exec('ALTER TABLE profiles ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0');
    }
    // 0.2.23: czym i jak grał (autor 2026-12-10); dawne wyniki = klawiatura bez strumu.
    if (!this.db.prepare('PRAGMA table_info(scores)').all().some((c) => c.name === 'device')) {
      this.db.exec("ALTER TABLE scores ADD COLUMN device TEXT NOT NULL DEFAULT 'keyboard'; ALTER TABLE scores ADD COLUMN strum INTEGER NOT NULL DEFAULT 0;");
    }
    // 0.3.7: trafienia w sekcjach przy wyniku (autor 2026-12-11), JSON [{name, hit, total}]; dawne wyniki bez.
    if (!this.db.prepare('PRAGMA table_info(scores)').all().some((c) => c.name === 'sections')) {
      this.db.exec('ALTER TABLE scores ADD COLUMN sections TEXT');
    }
    // 0.4.21: modyfikatory przy wyniku (autor 2026-12-17), `modsKey` z gry; dawne wyniki bez.
    if (!this.db.prepare('PRAGMA table_info(scores)').all().some((c) => c.name === 'mods')) {
      this.db.exec("ALTER TABLE scores ADD COLUMN mods TEXT NOT NULL DEFAULT ''");
    }
    // 0.6.7: zestaw zasad kampanii (autor 2026-12-25), stały przez całą trasę; dawne trasy grają po staremu.
    if (!this.db.prepare('PRAGMA table_info(campaigns)').all().some((c) => c.name === 'rules')) {
      this.db.exec("ALTER TABLE campaigns ADD COLUMN rules TEXT NOT NULL DEFAULT 'simple'");
    }
    // 0.6.22: zasada trasy i filtr puli utworów (JSON filtra z gry).
    if (!this.db.prepare('PRAGMA table_info(campaigns)').all().some((c) => c.name === 'tour_rule')) {
      this.db.exec('ALTER TABLE campaigns ADD COLUMN tour_rule TEXT');
      this.db.exec('ALTER TABLE campaigns ADD COLUMN pool TEXT');
    }
    // 0.4.24: analiza gry przy wyniku (autor 2026-12-17, plan 0.5 krok 3), JSON z gry po `cleanAnalysis`.
    if (!this.db.prepare('PRAGMA table_info(scores)').all().some((c) => c.name === 'analysis')) {
      this.db.exec('ALTER TABLE scores ADD COLUMN analysis TEXT');
    }
    // 0.4.27: przebieg wyniku w czasie (pojedynek z duchem, autor 2026-12-17), JSON: wynik co sekundę utworu.
    if (!this.db.prepare('PRAGMA table_info(scores)').all().some((c) => c.name === 'timeline')) {
      this.db.exec('ALTER TABLE scores ADD COLUMN timeline TEXT');
    }
    // 0.4.33: przebieg prywatnej setlisty (nie trafia na listę rozegranych); tabela z 0.4.32 nie miała kolumny.
    if (!this.db.prepare('PRAGMA table_info(setlist_runs)').all().some((c) => c.name === 'private')) {
      this.db.exec('ALTER TABLE setlist_runs ADD COLUMN private INTEGER NOT NULL DEFAULT 0');
    }
    // 0.4.32: wynik zagrany w setliście (autor 2026-12-17: zbierać wszystko do /stats), klucz setlisty; dawne bez.
    if (!this.db.prepare('PRAGMA table_info(scores)').all().some((c) => c.name === 'setlist')) {
      this.db.exec('ALTER TABLE scores ADD COLUMN setlist TEXT');
    }
    // 0.4.66: kampania, w której było podejście (czas trasy razem z przegranymi); dawne bez.
    if (!this.db.prepare('PRAGMA table_info(play_sessions)').all().some((c) => c.name === 'campaign')) {
      this.db.exec('ALTER TABLE play_sessions ADD COLUMN campaign TEXT');
    }
    // 0.4.55: id podejścia ze zmierzonym czasem (`play_sessions`); dawne bez.
    if (!this.db.prepare('PRAGMA table_info(scores)').all().some((c) => c.name === 'play')) {
      this.db.exec('ALTER TABLE scores ADD COLUMN play TEXT');
    }
    // 0.4.52: wynik zagrany w kampanii (id kampanii); dawne bez.
    if (!this.db.prepare('PRAGMA table_info(scores)').all().some((c) => c.name === 'campaign')) {
      this.db.exec('ALTER TABLE scores ADD COLUMN campaign TEXT');
    }
    // 0.4.43: wyczyny wyniku do osiągnięć (pełne combo, frazy Ultra, solówka, duch, długość gry), JSON; dawne bez.
    if (!this.db.prepare('PRAGMA table_info(scores)').all().some((c) => c.name === 'feats')) {
      this.db.exec('ALTER TABLE scores ADD COLUMN feats TEXT');
    }
    // 0.5.80: kolor strony gracza, gablota osiągnięć.
    if (!this.db.prepare('PRAGMA table_info(profile_look)').all().some((c) => c.name === 'accent')) {
      this.db.exec("ALTER TABLE profile_look ADD COLUMN accent TEXT NOT NULL DEFAULT ''; ALTER TABLE profile_look ADD COLUMN showcase TEXT NOT NULL DEFAULT '[]';");
    }
    // 0.4.69: przegrane utworów oddanych w wymianie (osiągnięcie za trasę bez przegranej); osiągnięcia kampanii wstecz (raz).
    if (!this.db.prepare('PRAGMA table_info(campaigns)').all().some((c) => c.name === 'lost')) {
      this.db.exec('ALTER TABLE campaigns ADD COLUMN lost INTEGER NOT NULL DEFAULT 0');
    }
    this.importOld();
    // Drugi raz po zmianie progów (trasa 40 tys., 5 kampanii) i nowych osiągnięciach za wydatki w sklepie.
    if (this.meta('campaignAwards') !== '3') {
      this.db.exec("DELETE FROM campaign_awards WHERE id = 'camp10'");
      for (const r of this.db.prepare('SELECT DISTINCT profile_id AS id FROM ultcoin_log').all()) this.awardCampaigns(r.id);
      this.meta('campaignAwards', '3');
    }
  }

  /** Wszystko albo nic. */
  tx(fn) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const r = fn();
      this.db.exec('COMMIT');
      return r;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }

  meta(key, value) {
    if (value === undefined) return this.db.prepare('SELECT value FROM meta WHERE key = ?').get(key)?.value ?? null;
    if (value === null) this.db.prepare('DELETE FROM meta WHERE key = ?').run(key);
    else this.db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value);
    return value;
  }

  /** Hasło panelu administratora w aplikacji (tryb local): skrót scrypt albo null. */
  get admin() {
    const v = this.meta('admin');
    return v ? JSON.parse(v) : null;
  }
  set admin(rec) {
    this.meta('admin', rec ? JSON.stringify(rec) : null);
  }

  // --- Wczytanie danych z wersji sprzed bazy (0.2.6 i starszych) ---

  importOld() {
    if (this.meta('imported')) return;
    const json = join(this.dir, 'ultrahero-data.json');
    const logsDir = join(this.dir, 'logs');
    const oldLog = join(this.dir, 'ultrahero-log.json');
    let data = null;
    if (existsSync(json)) data = JSON.parse(readFileSync(json, 'utf8')); // błąd = nie startujemy, nic nie ginie
    const events = [];
    if (existsSync(oldLog)) {
      try {
        events.push(...(JSON.parse(readFileSync(oldLog, 'utf8')).entries ?? []));
      } catch {
        /* uszkodzony dziennik: pomijamy */
      }
    }
    if (existsSync(logsDir)) {
      for (const f of readdirSync(logsDir).filter((n) => /^\d{4}-\d{2}\.jsonl$/.test(n)).sort()) {
        for (const line of readFileSync(join(logsDir, f), 'utf8').split('\n')) {
          try {
            if (line) events.push(JSON.parse(line));
          } catch {
            /* urwana linia */
          }
        }
      }
    }
    this.tx(() => {
      if (data) {
        if (data.admin) this.meta('admin', JSON.stringify(data.admin));
        const insP = this.db.prepare('INSERT INTO profiles (id, nick, nick_key, salt, hash, created) VALUES (?, ?, ?, ?, ?, ?)');
        for (const p of data.profiles ?? []) insP.run(p.id, p.nick, nickKey(p.nick), p.salt, p.hash, p.created ?? Date.now());
        const known = new Set((data.profiles ?? []).map((p) => p.id));
        const insS = this.db.prepare('INSERT INTO sessions (token_hash, profile_id, created, last_seen) VALUES (?, ?, ?, ?)');
        for (const [h, s] of Object.entries(data.sessions ?? {})) if (known.has(s.profileId)) insS.run(h, s.profileId, s.created ?? 0, s.lastSeen ?? 0);
        for (const [pid, table] of Object.entries(data.scores ?? {})) {
          if (!known.has(pid)) continue;
          for (const [key, entry] of Object.entries(table)) {
            this.putPart(pid, key, entry);
            for (const r of entry.scores ?? []) this.putScore(pid, key, r);
          }
        }
        for (const [key, entry] of Object.entries(data.coop ?? {})) {
          this.putCoopSong(key, entry);
          for (const r of entry.scores ?? []) this.putTeam(key, r);
        }
      }
      const insE = this.db.prepare('INSERT INTO events (t, data) VALUES (?, ?)');
      events.sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
      for (const { t, ...rest } of events) if (typeof t === 'number') insE.run(t, JSON.stringify(rest));
      this.meta('imported', String(Date.now()));
    });
    // Dawne pliki zostają obok jako kopia, ale nie są już czytane.
    if (data) renameSync(json, `${json}.imported`);
    if (existsSync(logsDir)) renameSync(logsDir, `${logsDir}.imported`);
    if (existsSync(oldLog)) renameSync(oldLog, `${oldLog}.imported`);
  }

  putPart(pid, key, info) {
    this.db
      .prepare(
        `INSERT INTO parts (profile_id, key, title, artist, instrument, difficulty) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(profile_id, key) DO UPDATE SET title = excluded.title, artist = excluded.artist,
           instrument = excluded.instrument, difficulty = excluded.difficulty`,
      )
      .run(pid, key, info.title ?? '', info.artist ?? '', info.instrument ?? '', info.difficulty ?? '');
  }

  putScore(pid, key, r) {
    return Number(
      this.db
        .prepare('INSERT INTO scores (profile_id, key, score, stars, rank, accuracy, max_combo, date, device, strum, sections, mods, analysis, timeline, setlist, feats, campaign, play) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(pid, key, r.score, r.stars, r.rank, r.accuracy, r.maxCombo, r.date, DEVICES.includes(r.device) ? r.device : 'keyboard', r.strum ? 1 : 0, Array.isArray(r.sections) && r.sections.length ? JSON.stringify(r.sections) : null, typeof r.mods === 'string' ? r.mods : '', r.analysis ? JSON.stringify(r.analysis) : null, r.timeline ? JSON.stringify(r.timeline) : null, typeof r.setlist === 'string' && r.setlist ? r.setlist : null, r.feats ? JSON.stringify(r.feats) : null, typeof r.campaign === 'string' && r.campaign ? r.campaign : null, typeof r.play === 'string' && r.play ? r.play : null).lastInsertRowid,
    );
  }

  putCoopSong(key, info) {
    this.db
      .prepare('INSERT INTO coop_songs (key, title, artist) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET title = excluded.title, artist = excluded.artist')
      .run(key, info.title ?? '', info.artist ?? '');
  }

  putTeam(key, r) {
    return Number(
      this.db.prepare('INSERT INTO coop_scores (key, score, stars, date, players) VALUES (?, ?, ?, ?, ?)').run(key, r.score, r.stars, r.date, JSON.stringify(r.players ?? [])).lastInsertRowid,
    );
  }

  // --- Profile i sesje ---

  publicProfile(p) {
    return { id: p.id, nick: p.nick };
  }

  profiles() {
    return this.db
      .prepare('SELECT id, nick FROM profiles WHERE deleted = 0')
      .all()
      .sort((a, b) => a.nick.localeCompare(b.nick, 'pl'))
      .map((p) => this.publicProfile(p));
  }

  byNick(nick) {
    return profileRec(this.db.prepare('SELECT * FROM profiles WHERE nick_key = ? AND deleted = 0').get(nickKey(String(nick))));
  }

  byId(id) {
    return profileRec(this.db.prepare('SELECT * FROM profiles WHERE id = ? AND deleted = 0').get(String(id)));
  }

  async createProfile(nick, password) {
    nick = String(nick ?? '').trim().replace(/\s+/g, ' ');
    if (!NICK_RE.test(nick)) throw new UserError('nick');
    if (String(password ?? '').length < MIN_PASSWORD) throw new UserError('password');
    if (this.byNick(nick)) throw new UserError('taken');
    const p = { id: randomUUID(), nick, ...(await hashPassword(String(password))), created: Date.now() };
    try {
      this.db.prepare('INSERT INTO profiles (id, nick, nick_key, salt, hash, created) VALUES (?, ?, ?, ?, ?, ?)').run(p.id, p.nick, nickKey(p.nick), p.salt, p.hash, p.created);
    } catch {
      throw new UserError('taken'); // ten sam nick w międzyczasie (UNIQUE)
    }
    return p;
  }

  async setPassword(id, password) {
    if (!this.byId(id)) throw new UserError('missing');
    if (String(password ?? '').length < MIN_PASSWORD) throw new UserError('password');
    const h = await hashPassword(String(password));
    this.tx(() => {
      this.db.prepare('UPDATE profiles SET salt = ?, hash = ? WHERE id = ?').run(h.salt, h.hash, id);
      this.dropSessions(id);
    });
  }

  /**
   * Usuwa profil (autor 2026-12-10): znika logowanie, hasło i sesje, a nick zwalnia się dla nowych profili.
   * Wyniki zostają nietknięte na listach najlepszych wyników, podpisane dawnym nickiem.
   */
  async deleteProfile(id) {
    if (!this.byId(id)) throw new UserError('missing');
    this.tx(() => {
      this.db.prepare('DELETE FROM sessions WHERE profile_id = ?').run(id);
      this.db.prepare('DELETE FROM player_prefs WHERE profile_id = ?').run(id);
      this.db.prepare('DELETE FROM profile_look WHERE profile_id = ?').run(id);
      this.db.prepare('DELETE FROM shop_items WHERE profile_id = ?').run(id);
      this.db.prepare('DELETE FROM shop_worn WHERE profile_id = ?').run(id);
      this.db.prepare('DELETE FROM shop_favs WHERE profile_id = ?').run(id);
      this.db.prepare('DELETE FROM campaigns WHERE profile_id = ?').run(id);
      this.db.prepare('DELETE FROM frame_logs WHERE profile_id = ?').run(id);
      this.db.prepare("UPDATE profiles SET deleted = ?, nick_key = 'deleted:' || id, salt = '', hash = '' WHERE id = ?").run(Date.now(), id);
    });
  }

  /** Ustawienia gracza (0.2.14: profile sterowania, prędkość nut, daltoniści, automatyczne Ultra, kalibracja na urządzenie). */
  prefs(profileId) {
    const r = this.db.prepare('SELECT data FROM player_prefs WHERE profile_id = ?').get(profileId);
    if (!r) return null;
    try {
      return JSON.parse(r.data);
    } catch {
      return null;
    }
  }

  setPrefs(profileId, data) {
    this.db
      .prepare('INSERT INTO player_prefs (profile_id, data, updated) VALUES (?, ?, ?) ON CONFLICT(profile_id) DO UPDATE SET data = excluded.data, updated = excluded.updated')
      .run(profileId, JSON.stringify(data), Date.now());
  }

  dropSessions(profileId) {
    this.db.prepare('DELETE FROM sessions WHERE profile_id = ?').run(profileId);
  }

  /** Wylogowuje profil na wszystkich urządzeniach poza tym z tokenem `keep` (Mój profil na /stats, 0.4.45). */
  dropOtherSessions(profileId, keep) {
    return Number(this.db.prepare('DELETE FROM sessions WHERE profile_id = ? AND token_hash <> ?').run(profileId, sha256(keep)).changes);
  }

  sessionCount(profileId) {
    return Number(this.db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE profile_id = ?').get(profileId).n);
  }

  // --- Wygląd profilu (autor 2026-12-17/18, 0.4.45: „Mój profil” na /stats; za darmo awatar, opis, ulubiony utwór) ---

  /** Publiczny wygląd profilu: `avatar` = wersja grafiki (0 = brak), `bio`, `fav` {title, artist} albo null, `accent` = kolor strony, `showcase` = osiągnięcia w gablocie. */
  look(profileId) {
    const r = this.db.prepare('SELECT avatar_v, bio, fav, accent, showcase FROM profile_look WHERE profile_id = ?').get(profileId);
    let fav = null;
    try {
      fav = r?.fav ? JSON.parse(r.fav) : null;
    } catch {
      fav = null;
    }
    return { avatar: Number(r?.avatar_v ?? 0), bio: r?.bio ?? '', fav, accent: r?.accent ?? '', showcase: JSON.parse(r?.showcase || '[]') };
  }

  setLook(profileId, { bio, fav, accent = '', showcase = [] }) {
    this.db
      .prepare(
        `INSERT INTO profile_look (profile_id, bio, fav, accent, showcase, updated) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(profile_id) DO UPDATE SET bio = excluded.bio, fav = excluded.fav, accent = excluded.accent, showcase = excluded.showcase, updated = excluded.updated`,
      )
      .run(profileId, bio, fav ? JSON.stringify(fav) : null, accent, JSON.stringify(showcase), Date.now());
  }

  /** Nowa grafika profilu (`data` = bajty obrazka) albo null = usunięcie; wersja = czas zmiany (adres grafiki się zmienia). */
  setAvatar(profileId, data, type) {
    const v = data ? Date.now() : 0;
    this.db
      .prepare(
        `INSERT INTO profile_look (profile_id, avatar, avatar_type, avatar_v, updated) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(profile_id) DO UPDATE SET avatar = excluded.avatar, avatar_type = excluded.avatar_type, avatar_v = excluded.avatar_v, updated = excluded.updated`,
      )
      .run(profileId, data ?? null, data ? type : null, v, Date.now());
    return v;
  }

  /** Grafika profilu po nicku (publiczna) albo null. */
  avatarOf(nick) {
    const r = this.db
      .prepare('SELECT l.avatar, l.avatar_type, l.avatar_v FROM profile_look l JOIN profiles p ON p.id = l.profile_id WHERE p.nick_key = ? AND p.deleted = 0 AND l.avatar IS NOT NULL')
      .get(nickKey(String(nick)));
    return r ? { data: Buffer.from(r.avatar), type: r.avatar_type, v: Number(r.avatar_v) } : null;
  }

  /** Wersje grafik wszystkich profili (nick → wersja), do list na /stats i w grze. */
  avatarVersions() {
    const out = {};
    for (const r of this.db.prepare('SELECT p.nick, l.avatar_v FROM profile_look l JOIN profiles p ON p.id = l.profile_id WHERE p.deleted = 0 AND l.avatar_v > 0').all()) out[r.nick] = Number(r.avatar_v);
    return out;
  }

  async newSession(profileId) {
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    this.db.prepare('INSERT INTO sessions (token_hash, profile_id, created, last_seen) VALUES (?, ?, ?, ?)').run(sha256(token), profileId, now, now);
    return token;
  }

  /** Profil z tokenu sesji albo null. */
  session(token) {
    if (!token) return null;
    const h = sha256(token);
    const r = this.db.prepare('SELECT p.*, s.last_seen AS seen FROM sessions s JOIN profiles p ON p.id = s.profile_id WHERE s.token_hash = ? AND p.deleted = 0').get(h);
    if (!r) return null;
    // lastSeen zapisujemy co najwyżej raz na godzinę
    if (Date.now() - r.seen > 3600e3) this.db.prepare('UPDATE sessions SET last_seen = ? WHERE token_hash = ?').run(Date.now(), h);
    return profileRec(r);
  }

  async endSession(token) {
    this.db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
  }

  // --- Wyniki ---

  /** Tabela gracza jak w grze: klucz partii → dane partii i wszystkie jego wyniki, od najlepszego. */
  tableOf(profileId) {
    const out = {};
    for (const p of this.db.prepare('SELECT * FROM parts WHERE profile_id = ?').all(profileId)) {
      out[p.key] = { title: p.title, artist: p.artist, instrument: p.instrument, difficulty: p.difficulty, scores: [] };
    }
    for (const r of this.db.prepare(`SELECT * FROM scores WHERE profile_id = ? ORDER BY ${ORDER}`).all(profileId)) out[r.key]?.scores.push(scoreRec(r));
    for (const k of Object.keys(out)) if (!out[k].scores.length) delete out[k];
    return out;
  }

  /**
   * Poziom i osiągnięcia gracza (0.4.43, plan 0.5 krok 6), liczone od nowa ze wszystkich jego wyników i przebiegów
   * setlist. Z przebiegu wyniku potrzebna jest tylko długość (próbka co sekundę).
   */
  progress(profileId) {
    const scores = this.db
      .prepare('SELECT key, score, stars, accuracy, max_combo, date, mods, feats, CASE WHEN timeline IS NULL THEN 0 ELSE json_array_length(timeline) END AS tl, EXISTS (SELECT 1 FROM play_sessions p WHERE p.id = scores.play AND p.profile_id = scores.profile_id) AS tracked FROM scores WHERE profile_id = ?')
      .all(profileId)
      .map((r) => {
        let feats = null;
        try {
          feats = r.feats ? JSON.parse(r.feats) : null;
        } catch {}
        return { key: r.key, score: r.score, stars: r.stars, accuracy: r.accuracy, maxCombo: r.max_combo, date: r.date, mods: r.mods, feats, timeline: r.tl > 1 ? { length: r.tl } : null, tracked: !!r.tracked };
      });
    const runs = this.db.prepare('SELECT done, total, date FROM setlist_runs WHERE profile_id = ?').all(profileId);
    const sessions = this.db.prepare('SELECT sec, updated AS date, kind, outcome FROM play_sessions WHERE profile_id = ?').all(profileId);
    // `done:<kampania>` to tylko ślad ukończonej trasy do liczenia, nie osiągnięcie.
    const awards = Object.fromEntries(this.db.prepare("SELECT id, t FROM campaign_awards WHERE profile_id = ? AND id NOT LIKE 'done:%'").all(profileId).map((r) => [r.id, Number(r.t)]));
    return progressOf(scores, runs, sessions, awards);
  }

  /**
   * Podejście z czasem grania (0.4.55): gra wysyła je kilka razy (co 30 s i na końcu), więc czas tylko rośnie,
   * a raz zapisany koniec się nie zmienia. Zwraca true, gdy ten zapis domknął podejście; null = cudze id.
   */
  savePlaySession(profileId, s) {
    return this.tx(() => {
      const old = this.db.prepare('SELECT profile_id, outcome FROM play_sessions WHERE id = ?').get(s.id);
      if (old && old.profile_id !== profileId) return null;
      const now = Date.now();
      if (!old) {
        this.db
          .prepare('INSERT INTO play_sessions (id, profile_id, kind, outcome, title, artist, instrument, difficulty, sec, started, updated, campaign) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(s.id, profileId, s.kind, s.outcome, s.title, s.artist, s.instrument, s.difficulty, s.sec, now - s.sec * 1000, now, s.campaign ?? null);
        return s.outcome !== 'playing';
      }
      const open = old.outcome === 'playing';
      this.db.prepare('UPDATE play_sessions SET sec = MAX(sec, ?), outcome = ?, updated = ? WHERE id = ?').run(s.sec, open ? s.outcome : old.outcome, now, s.id);
      return open && s.outcome !== 'playing';
    });
  }

  /** Raport zgubionych klatek (0.6.10); zostaje 200 najnowszych. */
  saveFrames(profileId, report) {
    this.tx(() => {
      this.db.prepare('INSERT INTO frame_logs (profile_id, t, report) VALUES (?, ?, ?)').run(profileId, Date.now(), report);
      this.db.prepare('DELETE FROM frame_logs WHERE id <= (SELECT MAX(id) FROM frame_logs) - 200').run();
    });
  }

  /** Dopisuje wynik (nic nie usuwa). Zwraca miejsce wśród wyników gracza na tej partii (od 0). */
  async addScore(profileId, key, info, rec) {
    return this.tx(() => {
      this.putPart(profileId, key, info);
      const id = this.putScore(profileId, key, rec);
      if (rec.inputs) this.db.prepare('INSERT INTO score_inputs (score_id, data) VALUES (?, ?)').run(id, rec.inputs);
      const ids = this.db.prepare(`SELECT id FROM scores WHERE profile_id = ? AND key = ? ORDER BY ${ORDER}`).all(profileId, key).map((r) => Number(r.id));
      const del = this.db.prepare('DELETE FROM scores WHERE id = ?');
      for (const old of ids.slice(KEEP_PER_PART)) del.run(old);
      const place = ids.indexOf(id);
      return place < KEEP_PER_PART ? place : -1;
    });
  }

  /** Przebieg setlisty (0.4.32): zapis i miejsce w tabeli tej setlisty i tego trybu (1 = najlepszy). */
  addSetlistRun(pid, r) {
    const id = Number(
      this.db
        .prepare('INSERT INTO setlist_runs (profile_id, key, name, items, results, score, stars, accuracy, done, total, tbl, break_s, duration, device, date, private) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(pid, r.key, r.name, JSON.stringify(r.items), JSON.stringify(r.results), r.score, r.stars, r.accuracy, r.done, r.total, r.table, r.breakS, r.duration, r.device, r.date, r.private ? 1 : 0).lastInsertRowid,
    );
    const better = this.db.prepare('SELECT COUNT(*) AS n FROM setlist_runs WHERE key = ? AND tbl = ? AND (score > ? OR (score = ? AND id < ?))').get(r.key, r.table, r.score, r.score, id);
    return Number(better.n) + 1;
  }

  /**
   * Zapisane setlisty (0.4.33, autor 2026-12-17: publiczne albo prywatne, własne nazwy). Zapis nowej (bez id) albo
   * zmiana swojej; zwraca id albo null (cudza / nie ma). Najwyżej 100 na gracza.
   */
  saveSetlist(pid, s) {
    const now = Date.now();
    if (s.id) {
      const own = this.db.prepare('SELECT profile_id FROM setlists WHERE id = ?').get(s.id);
      if (!own || own.profile_id !== pid) return null;
      this.db.prepare('UPDATE setlists SET name = ?, key = ?, items = ?, public = ?, updated = ? WHERE id = ?').run(s.name, s.key, JSON.stringify(s.items), s.public ? 1 : 0, now, s.id);
      return s.id;
    }
    // Ta sama nazwa u tego gracza (bez wielkości liter) = nadpisanie; inni gracze mogą mieć własne o tej nazwie.
    const same = this.db.prepare('SELECT id FROM setlists WHERE profile_id = ? AND lower(name) = lower(?)').get(pid, s.name);
    if (same) return this.saveSetlist(pid, { ...s, id: same.id });
    if (Number(this.db.prepare('SELECT COUNT(*) AS n FROM setlists WHERE profile_id = ?').get(pid).n) >= 100) throw new UserError('setlistsFull');
    const id = randomUUID();
    this.db.prepare('INSERT INTO setlists (id, profile_id, name, key, items, public, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, pid, s.name, s.key, JSON.stringify(s.items), s.public ? 1 : 0, now, now);
    return id;
  }

  deleteSetlist(pid, id) {
    return this.db.prepare('DELETE FROM setlists WHERE id = ? AND profile_id = ?').run(id, pid).changes > 0;
  }

  /**
   * Zapisane setlisty z autorem, liczbą przebiegów i rekordem (po kluczu, bez przebiegów prywatnych cudzych):
   * `mine` = setlisty gracza (publiczne i prywatne), inaczej wszystkie publiczne; `q` szuka w nazwie, autorze i utworach.
   */
  savedSetlists({ mine = null, q = '', limit = 300 } = {}) {
    const rows = this.db
      .prepare(
        `SELECT s.*, p.nick,
           (SELECT COUNT(*) FROM setlist_runs r WHERE r.key = s.key) AS plays,
           (SELECT MAX(r.score) FROM setlist_runs r WHERE r.key = s.key) AS best,
           (SELECT p2.nick FROM setlist_runs r JOIN profiles p2 ON p2.id = r.profile_id WHERE r.key = s.key ORDER BY r.score DESC, r.date ASC LIMIT 1) AS bestNick
         FROM setlists s JOIN profiles p ON p.id = s.profile_id
         WHERE ${mine ? 's.profile_id = ?' : 's.public = 1 AND p.deleted = 0'} ORDER BY s.updated DESC`,
      )
      .all(...(mine ? [mine] : []));
    const needle = q.trim().toLowerCase();
    const out = [];
    for (const r of rows) {
      let items = [];
      try {
        items = JSON.parse(r.items);
      } catch {
        /* uszkodzony wpis */
      }
      const s = { id: r.id, key: r.key, name: r.name, items, author: r.nick, public: r.public === 1, created: r.created, updated: r.updated, plays: Number(r.plays ?? 0), best: r.best == null ? null : Number(r.best), bestNick: r.bestNick ?? null };
      if (needle && !`${s.name} ${s.author} ${items.map((i) => `${i.title} ${i.artist}`).join(' ')}`.toLowerCase().includes(needle)) continue;
      out.push(s);
      if (out.length >= limit) break;
    }
    return out;
  }

  /** Tabela setlisty: każdy przebieg ze szczegółami, od najlepszego. */
  setlistBoard(key) {
    return this.db
      .prepare('SELECT r.*, p.nick FROM setlist_runs r JOIN profiles p ON p.id = r.profile_id WHERE r.key = ? ORDER BY r.score DESC, r.date ASC, r.id ASC LIMIT 500')
      .all(key)
      .map(setlistRun);
  }

  /**
   * Rozegrane setlisty (do grania cudzej setlisty i do /stats): jedna pozycja na klucz z ostatnią nazwą, utworami,
   * autorem (kto zagrał ją pierwszy), liczbą przebiegów i graczy, najlepszym wynikiem i datą ostatniej gry.
   */
  setlistsPlayed(q = '', limit = 200) {
    const rows = this.db
      .prepare(
        `SELECT r.key, COUNT(*) AS plays, COUNT(DISTINCT r.profile_id) AS players, MAX(r.date) AS last, MIN(r.date) AS first,
           (SELECT name FROM setlist_runs x WHERE x.key = r.key AND x.private = 0 ORDER BY x.date DESC LIMIT 1) AS name,
           (SELECT items FROM setlist_runs x WHERE x.key = r.key AND x.private = 0 ORDER BY x.date DESC LIMIT 1) AS items,
           (SELECT p.nick FROM setlist_runs x JOIN profiles p ON p.id = x.profile_id WHERE x.key = r.key AND x.private = 0 ORDER BY x.date ASC LIMIT 1) AS author,
           (SELECT p.nick FROM setlist_runs x JOIN profiles p ON p.id = x.profile_id WHERE x.key = r.key AND x.private = 0 ORDER BY x.score DESC, x.date ASC LIMIT 1) AS bestNick,
           MAX(r.score) AS best
         FROM setlist_runs r WHERE r.private = 0 GROUP BY r.key ORDER BY last DESC LIMIT ?`,
      )
      .all(limit * 3);
    const needle = q.trim().toLowerCase();
    const out = [];
    for (const r of rows) {
      let items = [];
      try {
        items = JSON.parse(r.items);
      } catch {
        /* uszkodzony wpis */
      }
      const s = { key: r.key, name: r.name, items, author: r.author, plays: Number(r.plays), players: Number(r.players), best: Number(r.best), bestNick: r.bestNick, first: r.first, last: r.last };
      if (needle && !`${s.name} ${s.author} ${items.map((i) => `${i.title} ${i.artist}`).join(' ')}`.toLowerCase().includes(needle)) continue;
      out.push(s);
      if (out.length >= limit) break;
    }
    return out;
  }

  /** Wszystkie wyniki partii (każde podejście każdego gracza), od najlepszego. */
  /**
   * Rywale do pojedynku z duchem (0.4.27): wyniki partii z przebiegiem, od najlepszego. Od 0.4.29 (autor 2026-12-17)
   * każdy wynik, nie tylko najlepszy gracza, ze szczegółami do tabeli wyboru (do 500).
   */
  /** Dokładny zapis gry (wersja 2) wskazanego wyniku albo null. */
  replayOf(key, nick, date) {
    return this.db
      .prepare("SELECT i.data FROM scores s JOIN profiles p ON p.id = s.profile_id JOIN score_inputs i ON i.score_id = s.id WHERE s.key = ? AND p.nick = ? AND s.date BETWEEN ? AND ? AND i.data LIKE '2%' ORDER BY ABS(s.date - ?) LIMIT 1")
      .get(key, nick, date - 2000, date + 2000, date)?.data ?? null;
  }

  ghosts(key) {
    const rows = this.db
      .prepare(`SELECT s.score, s.date, s.strum, s.mods, s.timeline, s.accuracy, s.stars, s.rank, s.max_combo, s.device, p.nick FROM scores s JOIN profiles p ON p.id = s.profile_id WHERE s.key = ? AND s.timeline IS NOT NULL ORDER BY s.score DESC, s.date ASC, s.id ASC LIMIT 500`)
      .all(key);
    const out = [];
    for (const r of rows) {
      let timeline;
      try {
        timeline = JSON.parse(r.timeline);
      } catch {
        continue;
      }
      if (!Array.isArray(timeline)) continue;
      const table = (r.strum ? 'strum' : 'pad') + (r.mods ? `|${r.mods}` : '');
      out.push({ nick: r.nick, score: r.score, date: r.date, table, timeline, accuracy: r.accuracy, stars: r.stars, rank: r.rank, maxCombo: r.max_combo, device: r.device ?? 'keyboard' });
    }
    return out;
  }

  board(key, limit = -1) {
    return this.db
      .prepare(`SELECT s.*, p.nick FROM scores s JOIN profiles p ON p.id = s.profile_id WHERE s.key = ? ORDER BY ${ORDER} LIMIT ?`)
      .all(key, limit)
      .map((r) => ({ nick: r.nick, profileId: r.profile_id, ...scoreRec(r) }));
  }

  /** Wszystkie partie ze wszystkimi wynikami (do ekranu najlepszych wyników; autor 2026-12-10: każdy wynik). */
  allBoards(perPart = Infinity, withSections = false) {
    const rows = this.db
      .prepare(
        `SELECT s.*, p.nick, pt.title, pt.artist, pt.instrument, pt.difficulty
         FROM scores s JOIN profiles p ON p.id = s.profile_id
         JOIN parts pt ON pt.profile_id = s.profile_id AND pt.key = s.key
         ORDER BY s.key, s.score DESC, s.date ASC, s.id ASC`,
      )
      .all();
    const parts = new Map();
    const tours = new Map();
    for (const r of rows) {
      const part = parts.get(r.key) ?? { key: r.key, title: r.title, artist: r.artist, instrument: r.instrument, difficulty: r.difficulty, best: [] };
      if (part.best.length < perPart) part.best.push({ nick: r.nick, ...scoreRec(r), ...(withSections && r.sections ? { sections: parseSections(r.sections) } : {}), ...(withSections && r.analysis ? { analysis: parseAnalysis(r.analysis) } : {}), ...(withSections && r.campaign ? { tour: this.scoreTour(r, tours) } : {}) });
      parts.set(r.key, part);
    }
    return [...parts.values()];
  }

  /** Wynik drużyny z kooperacji (nic nie usuwa). Zwraca miejsce. */
  async addTeam(key, info, rec) {
    return this.tx(() => {
      this.putCoopSong(key, info);
      const id = this.putTeam(key, rec);
      const ids = this.db.prepare(`SELECT id FROM coop_scores WHERE key = ? ORDER BY ${ORDER}`).all(key).map((r) => Number(r.id));
      const del = this.db.prepare('DELETE FROM coop_scores WHERE id = ?');
      for (const old of ids.slice(KEEP_TEAMS)) del.run(old);
      const place = ids.indexOf(id);
      return place < KEEP_TEAMS ? place : -1;
    });
  }

  coopAll() {
    const songs = new Map();
    for (const s of this.db.prepare('SELECT * FROM coop_songs').all()) songs.set(s.key, { key: s.key, title: s.title, artist: s.artist, scores: [] });
    for (const r of this.db.prepare(`SELECT * FROM coop_scores ORDER BY key, ${ORDER}`).all()) {
      songs.get(r.key)?.scores.push({ score: r.score, stars: r.stars, date: r.date, players: JSON.parse(r.players) });
    }
    return [...songs.values()].filter((e) => e.scores.length);
  }

  adminList() {
    return this.db
      .prepare(
        `SELECT p.id, p.nick, p.created,
           (SELECT COUNT(DISTINCT key) FROM scores s WHERE s.profile_id = p.id) AS parts,
           (SELECT MAX(last_seen) FROM sessions x WHERE x.profile_id = p.id) AS last_seen
         FROM profiles p WHERE p.deleted = 0`,
      )
      .all()
      .map((r) => ({ id: r.id, nick: r.nick, created: r.created, parts: r.parts, lastSeen: r.last_seen || null }))
      .sort((a, b) => a.nick.localeCompare(b.nick, 'pl'));
  }

  /**
   * Problem w bibliotece utworów zgłoszony przez grę (autor 2026-12-10: do wglądu administratora).
   * Zwraca true tylko za pierwszym razem dla danego pliku i opisu, żeby każdy skan nie dublował wpisów.
   */
  noteLibraryIssue(path, message) {
    return this.db.prepare('INSERT OR IGNORE INTO library_issues (path, message, first) VALUES (?, ?, ?)').run(path, message, Date.now()).changes > 0;
  }

  /** Wspólny indeks biblioteki (autor 2026-12-11): opisy utworów z gry (`SongSummary`), żeby kolejne urządzenia nie czytały chartów. */
  songIndex() {
    const out = [];
    for (const r of this.db.prepare('SELECT data FROM song_index').all()) {
      try {
        out.push(JSON.parse(r.data));
      } catch {
        /* zepsuty wpis: gra przeczyta plik sama */
      }
    }
    return out;
  }

  putSongIndex(list) {
    const put = this.db.prepare(
      'INSERT INTO song_index (key, mtime, data, updated) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET mtime = excluded.mtime, data = excluded.data, updated = excluded.updated',
    );
    const now = Date.now();
    this.db.exec('BEGIN');
    try {
      for (const s of list) put.run(s.key, s.mtime, JSON.stringify(s), now);
      this.db.exec('COMMIT');
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }

  dropSongIndex(keys) {
    const del = this.db.prepare('DELETE FROM song_index WHERE key = ?');
    for (const k of keys) del.run(k);
  }

  /** Spójna kopia bazy do pliku (działa przy pracującym serwerze). */
  backupTo(file) {
    this.db.prepare('VACUUM INTO ?').run(file);
  }

  close() {
    this.db.close();
  }
}

/** Błąd po stronie gracza (zła nazwa, hasło…): kod trafia do gry, która pokazuje tekst w jego języku. */

// --- Kampania (0.4.52, docs/kampania.md krok 2) --------------------------------------------------------------
// Metody dopięte do `Store` (poniżej), żeby nie rozdmuchiwać klasy: lista, tworzenie, wynik utworu z wypłatą,
// zmiana nazwy, zamiana utworu, usuwanie, konto Ultcoinów.

/** Wpisy konta, które są zarobkiem (stawka zakładu wraca w wygranej); reszta (`reroll`, później sklep) to wydatki. */
const EARNINGS = ['song', 'sponsor', 'rival', 'event', 'finale', 'stake', 'guest', 'quick', 'goals'];

function campaignRow(c) {
  return {
    id: c.id,
    name: c.name,
    instrument: c.instrument,
    difficulty: c.difficulty,
    rules: c.rules === 'classic' ? 'classic' : 'simple',
    ...(c.tour_rule ? { rule: c.tour_rule } : {}),
    ...(c.pool ? { pool: JSON.parse(c.pool) } : {}),
    seed: Number(c.seed),
    stages: Number(c.stages),
    stage: Number(c.stage),
    ultcoins: Number(c.ultcoins),
    created: Number(c.created),
    lastPlay: Number(c.last_play),
    finished: c.finished == null ? null : Number(c.finished),
  };
}

function campaignSong(r) {
  return {
    id: r.song_id,
    stage: Number(r.stage),
    pos: Number(r.pos),
    title: r.title,
    artist: r.artist,
    stars: Number(r.stars),
    score: Number(r.score),
    accuracy: Number(r.accuracy),
    passed: !!r.passed,
    plays: Number(r.plays),
    fails: Number(r.fails),
    paid: Number(r.paid),
    rival: !!r.rival,
    last: r.last == null ? null : Number(r.last),
  };
}

Object.assign(Store.prototype, {
  /** Kampanie gracza z podsumowaniem (gwiazdki, zagrane utwory). */
  campaigns(pid) {
    return this.db
      .prepare(
        `SELECT c.*, (SELECT COALESCE(SUM(CASE WHEN s.passed THEN s.stars ELSE 0 END), 0) FROM campaign_songs s WHERE s.campaign_id = c.id) AS star_sum,
                (SELECT COUNT(*) FROM campaign_songs s WHERE s.campaign_id = c.id) AS songs
         FROM campaigns c WHERE c.profile_id = ? ORDER BY c.last_play DESC`,
      )
      .all(pid)
      .map((c) => ({ ...campaignRow(c), stars: Number(c.star_sum), songs: Number(c.songs) }));
  },

  /** Pełny stan kampanii (utwory po etapach) albo null, gdy nie należy do gracza. */
  campaign(pid, id) {
    const c = this.db.prepare('SELECT * FROM campaigns WHERE id = ? AND profile_id = ?').get(id, pid);
    if (!c) return null;
    const songs = this.db.prepare('SELECT * FROM campaign_songs WHERE campaign_id = ? ORDER BY stage, pos').all(id).map(campaignSong);
    return { ...campaignRow(c), events: JSON.parse(c.events || '[]'), songs, bank: this.ultcoins(pid) };
  },

  /** Nowa kampania (trasa z gry, po `cleanCampaign`). Zwraca id. */
  createCampaign(pid, c) {
    const id = randomUUID();
    const now = Date.now();
    this.tx(() => {
      this.db
        .prepare('INSERT INTO campaigns (id, profile_id, name, instrument, difficulty, seed, stages, created, last_play, rules, tour_rule, pool) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(id, pid, c.name, c.instrument, c.difficulty, c.seed, c.stages.length, now, now, c.rules ?? 'simple', c.rule ?? null, c.pool ? JSON.stringify(c.pool) : null);
      const ins = this.db.prepare('INSERT INTO campaign_songs (campaign_id, song_id, stage, pos, title, artist) VALUES (?, ?, ?, ?, ?, ?)');
      c.stages.forEach((songs, stage) => songs.forEach((s, pos) => ins.run(id, s.id, stage, pos, s.title, s.artist)));
    });
    return id;
  },

  /**
   * Wynik utworu w kampanii. Serwer sam liczy wypłatę (tylko poprawa gwiazdek, przegrana nic nie płaci),
   * a po zaliczeniu bieżącego etapu otwiera następny z przedpłatą sponsora; po ostatnim kończy kampanię.
   * null = brak kampanii albo utworu; 'locked' = utwór z etapu, który jeszcze nie jest otwarty.
   */
  campaignResult(pid, id, r) {
    if (r.gig) return this.gigResult(pid, id, r);
    return this.tx(() => {
      const c = this.db.prepare('SELECT * FROM campaigns WHERE id = ? AND profile_id = ?').get(id, pid);
      if (!c) return null;
      const s = this.db.prepare('SELECT * FROM campaign_songs WHERE campaign_id = ? AND song_id = ?').get(id, r.songId);
      if (!s) return null;
      const stage = Number(s.stage);
      if (stage > Number(c.stage) && c.finished == null) return 'locked';
      const now = Date.now();
      const out = { paid: 0, rival: 0, sponsor: 0, grade: null, cleared: null, finished: false };
      const mult = tourMult(c.tour_rule, JSON.parse(c.events || '[]'), stage);
      // Trasa „wszystko na niebiesko”: zwykłe ukończenie nie zalicza utworu, ale nie jest też przegraną.
      out.short = !r.failed && c.tour_rule === 'blue' && !isBlue(r);
      if (out.short) {
        this.db.prepare('UPDATE campaign_songs SET plays = plays + 1, last = ? WHERE campaign_id = ? AND song_id = ?').run(now, id, r.songId);
      } else if (r.failed) {
        this.db.prepare('UPDATE campaign_songs SET plays = plays + 1, fails = fails + (passed = 0), last = ? WHERE campaign_id = ? AND song_id = ?').run(now, id, r.songId);
      } else {
        const old = s.passed ? Number(s.stars) : 0;
        out.paid = roundPay(payImprovement(old, r.stars, c.difficulty, stage + 1, this.songLengthMs(r.songId) ?? r.lengthMs, c.rules) * mult);
        this.db
          .prepare(
            `UPDATE campaign_songs SET plays = plays + 1, passed = 1, stars = MAX(stars, ?), score = MAX(score, ?), accuracy = MAX(accuracy, ?),
             paid = paid + ?, last = ? WHERE campaign_id = ? AND song_id = ?`,
          )
          .run(r.stars, r.score, r.accuracy, out.paid, now, id, r.songId);
        if (out.paid) this.db.prepare('INSERT INTO ultcoin_log (profile_id, campaign_id, amount, reason, song_id, t) VALUES (?, ?, ?, ?, ?, ?)').run(pid, id, out.paid, 'song', r.songId, now);
        // Rywal-duch (0.4.63): premia raz na utwór; wynik rywala musi być w bazie (inny gracz, ta partia, bez modyfikatorów).
        if (r.rivalScore && r.score > r.rivalScore && !s.rival && this.rivalExists(pid, `${r.songId}|${c.instrument}|${c.difficulty}`, r.rivalScore, c.rules)) {
          out.rival = roundPay(rivalPay(r.stars, c.difficulty, stage + 1, this.songLengthMs(r.songId) ?? r.lengthMs, c.rules) * mult);
          this.db.prepare('UPDATE campaign_songs SET rival = 1 WHERE campaign_id = ? AND song_id = ?').run(id, r.songId);
          this.ultcoinLog(pid, id, out.rival, 'rival', r.songId, now);
        }
      }
      let ultcoins = Number(c.ultcoins) + out.paid + out.rival;
      let cur = Number(c.stage);
      let finished = c.finished;
      let events = null;
      if (stage === cur && finished == null) {
        const songs = this.db.prepare('SELECT stars, passed FROM campaign_songs WHERE campaign_id = ? AND stage = ?').all(id, stage).map((x) => ({ stars: Number(x.stars), passed: !!x.passed }));
        if (stagePassed(songs)) {
          out.grade = stageGrade(songs);
          out.cleared = stage + 1;
          const stars = stageStars(songs);
          const all = JSON.parse(c.events || '[]');
          if (stage + 1 >= Number(c.stages)) {
            finished = now;
            out.finished = true;
          } else {
            // Sława z koncertu charytatywnego podnosi najbliższą przedpłatę (raz).
            const fame = all.find((e) => e.type === 'gig' && e.kind === 'charity' && e.state === 'done' && !e.used);
            if (fame) fame.used = true;
            out.sponsor = sponsorAdvance(stage + 1, out.grade, fame ? 1 + CHARITY_FAME * fame.stars : 1);
            cur = stage + 1;
            ultcoins += out.sponsor;
            this.db.prepare('INSERT INTO ultcoin_log (profile_id, campaign_id, amount, reason, song_id, t) VALUES (?, ?, ?, ?, ?, ?)').run(pid, id, out.sponsor, 'sponsor', null, now);
          }
          // Historyjka między etapami (0.4.58): ocena i przedpłata z tej chwili, `seen` po obejrzeniu w grze.
          events = [...all, { type: 'stage', stage: stage + 1, grade: out.grade, stars, sponsor: out.sponsor, t: now, seen: false }];
        }
      }
      this.db.prepare('UPDATE campaigns SET ultcoins = ?, stage = ?, finished = ?, last_play = ?, events = ? WHERE id = ?').run(ultcoins, cur, finished ?? null, now, events ? JSON.stringify(events) : (c.events ?? '[]'), id);
      return out;
    });
  },

  /**
   * Zarobek za zapisany wynik (0.5.76): gość kampanii według swoich gwiazdek i poziomu, a poza kampanią drobna
   * wypłata za ukończony utwór. Wynik właściciela kampanii rozlicza `campaignResult`, więc tu nic nie płaci.
   */
  payScore(pid, key, rec) {
    if (rec.campaign) return 0;
    const cut = key.lastIndexOf('|', key.lastIndexOf('|') - 1);
    const songId = key.slice(0, cut);
    const difficulty = key.slice(key.lastIndexOf('|') + 1);
    const now = Date.now();
    return this.tx(() => {
      if (rec.tour) {
        const paid = this.guestResult(pid, rec.tour, songId, difficulty, rec, now);
        if (paid !== null) return paid;
      }
      const today = new Date(now).setHours(0, 0, 0, 0);
      const repeat = !!this.db.prepare("SELECT 1 FROM ultcoin_log WHERE profile_id = ? AND reason = 'quick' AND song_id = ? AND t >= ?").get(pid, songId, today);
      // Kilkunastosekundowe utwory nie są sposobem na zarobek.
      const length = this.songLengthMs(songId);
      // Zwolnione tempo to nauka utworu, więc nie zarabia (0.6.19).
      const slow = /(^|\+)t(\d\d)(\+|$)/.test(rec.mods ?? '');
      const paid = slow || (length !== null && length < 60e3) ? 0 : quickPay(rec, difficulty, repeat, rulesOf(rec.mods));
      this.ultcoinLog(pid, null, paid, 'quick', songId, now);
      return paid;
    });
  },

  /** Gość kampanii: płaci tylko to, co ponad jego dotychczasową wypłatę za ten utwór. null = tego utworu nie ma w trasie. */
  /** Cele utworu (0.6.21): płacą zawsze, także w kampanii; zwolnione tempo i bardzo krótkie utwory nie. */
  payGoals(pid, key, rec) {
    if (!rec.feats?.goals || /(^|\+)t(\d\d)(\+|$)/.test(rec.mods ?? '')) return 0;
    const [difficulty, , ...rest] = key.split('|').reverse();
    const songId = rest.reverse().join('|');
    const length = this.songLengthMs(songId);
    if (length !== null && length < 60e3) return 0;
    const now = Date.now();
    const repeat = !!this.db.prepare("SELECT 1 FROM ultcoin_log WHERE profile_id = ? AND reason = 'goals' AND song_id = ? AND t >= ?").get(pid, songId, new Date(now).setHours(0, 0, 0, 0));
    const paid = goalPay(rec.feats.goals, difficulty, repeat, rulesOf(rec.mods));
    this.ultcoinLog(pid, null, paid, 'goals', songId, now);
    return paid;
  },

  /** Słabe miejsca gracza (0.6.21): najgorsze sekcje z ostatniego grania każdej partii z `days` dni. */
  weakSpots(pid, days = 60, limit = 40) {
    const rows = this.db
      .prepare('SELECT s.key, s.date, s.sections, p.title, p.artist, p.instrument, p.difficulty FROM scores s JOIN parts p ON p.profile_id = s.profile_id AND p.key = s.key WHERE s.profile_id = ? AND s.date >= ? AND s.sections IS NOT NULL ORDER BY s.date DESC')
      .all(pid, Date.now() - days * 864e5);
    const seen = new Set();
    const out = [];
    const last = {};
    for (const r of rows) {
      if (seen.has(r.key)) continue;
      seen.add(r.key);
      const list = parseSections(r.sections) ?? [];
      last[r.key] = list.map((x) => (x.total ? Math.round((x.hit / x.total) * 1000) / 1000 : null));
      list.forEach((x, index) => {
        if (x.total >= 10 && x.hit / x.total < 0.9) out.push({ key: r.key, title: r.title, artist: r.artist, instrument: r.instrument, difficulty: r.difficulty, index, name: x.name, hit: x.hit, total: x.total, date: Number(r.date) });
      });
    }
    out.sort((a, b) => a.hit / a.total - b.hit / b.total || b.total - a.total);
    return { spots: out.slice(0, limit), last };
  },

  guestResult(pid, tour, songId, difficulty, rec, now) {
    const c = this.db.prepare('SELECT * FROM campaigns WHERE id = ?').get(tour.id);
    if (!c || c.profile_id === pid) return null;
    let stage;
    let gig = null;
    if (tour.gig) {
      gig = JSON.parse(c.events || '[]').find((e) => e.type === 'gig' && e.stage === tour.gig && e.song.id === songId && e.state !== 'offer' && e.state !== 'declined');
      if (!gig) return null;
      stage = gigStage(gig.stage, Number(c.stages));
    } else {
      const s = this.db.prepare('SELECT stage FROM campaign_songs WHERE campaign_id = ? AND song_id = ?').get(tour.id, songId);
      if (!s || (Number(s.stage) > Number(c.stage) && c.finished == null)) return null;
      stage = Number(s.stage) + 1;
    }
    const slot = gig ? `gig:${gig.stage}` : songId;
    const had = Number(this.db.prepare('SELECT paid FROM campaign_guests WHERE campaign_id = ? AND slot = ? AND profile_id = ?').get(tour.id, slot, pid)?.paid ?? 0);
    const paid = Math.max(0, guestPay(rec, difficulty, stage, this.songLengthMs(songId) ?? 0, gig, c.rules) - had);
    if (!paid) return 0;
    this.db
      .prepare('INSERT INTO campaign_guests (campaign_id, slot, profile_id, paid, t) VALUES (?, ?, ?, ?, ?) ON CONFLICT (campaign_id, slot, profile_id) DO UPDATE SET paid = paid + excluded.paid, t = excluded.t')
      .run(tour.id, slot, pid, paid, now);
    this.ultcoinLog(pid, null, paid, 'guest', songId, now);
    return paid;
  },

  ultcoinLog(pid, id, amount, reason, songId, t) {
    if (amount) this.db.prepare('INSERT INTO ultcoin_log (profile_id, campaign_id, amount, reason, song_id, t) VALUES (?, ?, ?, ?, ?, ?)').run(pid, id, amount, reason, songId, t);
  },

  /** Rywale gracza na partiach kampanii: najlepszy przebieg innego gracza na utwór i tryb strumu, bez modyfikatorów. */
  rivals(pid, instrument, difficulty, rules = 'simple') {
    const tail = `|${instrument}|${difficulty}`;
    const best = new Map();
    for (const r of this.db
      .prepare(`SELECT s.key, s.score, s.strum, p.nick FROM scores s JOIN profiles p ON p.id = s.profile_id
                WHERE s.profile_id != ? AND s.timeline IS NOT NULL AND COALESCE(s.mods, '') = ? AND substr(s.key, -length(?)) = ? ORDER BY s.score DESC, s.date ASC`)
      .all(pid, rules === 'classic' ? 'classic' : '', tail, tail)) {
      const table = r.strum ? 'strum' : 'pad';
      const k = `${table} ${r.key}`;
      if (!best.has(k)) best.set(k, { id: r.key.slice(0, -tail.length), table, nick: r.nick, score: Number(r.score) });
    }
    return [...best.values()];
  },

  rivalExists(pid, key, score, rules = 'simple') {
    return !!this.db.prepare(`SELECT 1 FROM scores WHERE key = ? AND score = ? AND profile_id != ? AND timeline IS NOT NULL AND COALESCE(mods, '') = ?`).get(key, score, pid, rules === 'classic' ? 'classic' : '');
  },

  /**
   * Występ po ostatnio zaliczonym etapie (0.4.63): zdarzenie albo propozycja na koniec trasy. Utwór losuje gra
   * (zna bibliotekę), rodzaj, rywala, stawkę i mnożnik ustala serwer. Jeden na etap; powtórka nic nie zmienia.
   */
  offerGig(pid, id, { stage, song, table, lengthMs, more }) {
    return this.tx(() => {
      const c = this.db.prepare('SELECT * FROM campaigns WHERE id = ? AND profile_id = ?').get(id, pid);
      if (!c) return null;
      const events = JSON.parse(c.events || '[]');
      const stages = Number(c.stages);
      if (stage < 1 || stage !== (c.finished == null ? Number(c.stage) : stages) || events.some((e) => e.type === 'gig' && e.stage === stage)) return 'state';
      if (this.db.prepare('SELECT 1 FROM campaign_songs WHERE campaign_id = ? AND song_id = ?').get(id, song.id)) return 'song';
      const gig = { type: 'gig', stage, kind: stage >= stages ? 'finale' : eventKind(Number(c.seed), stage, stages, more ? events.filter((e) => e.type === 'gig').map((e) => e.kind) : null), state: 'offer', song, difficulty: c.difficulty, t: Date.now(), paid: 0, stars: 0, score: 0, plays: 0, ...(c.rules === 'classic' ? { rules: 'classic' } : {}) };
      if (gig.kind === 'finale') gig.difficulty = harderLevel(c.difficulty);
      if (gig.kind === 'sponsor') gig.mult = sponsorMult(Number(c.seed), stage);
      if (gig.kind === 'bet') {
        const rival = this.rivals(pid, c.instrument, c.difficulty, c.rules).find((r) => r.id === song.id && r.table === table);
        // Nikt inny nie zostawił tu przebiegu: zamiast zakładu prośba publiczności.
        if (rival) {
          gig.rival = { nick: rival.nick, score: rival.score, table };
          gig.stake = betStake(c.difficulty, gigStage(stage, stages), this.songLengthMs(song.id) ?? lengthMs, c.rules);
        } else gig.kind = 'crowd';
      }
      this.db.prepare('UPDATE campaigns SET events = ? WHERE id = ?').run(JSON.stringify([...events, gig]), id);
      return gig;
    });
  },

  /** Przyjęcie albo odrzucenie występu; stawka zakładu schodzi z konta od razu. Zwraca występ, 'state' albo 'money'. */
  answerGig(pid, id, stage, accept) {
    return this.tx(() => {
      const c = this.db.prepare('SELECT * FROM campaigns WHERE id = ? AND profile_id = ?').get(id, pid);
      const events = c ? JSON.parse(c.events || '[]') : [];
      const gig = events.find((e) => e.type === 'gig' && e.stage === stage);
      if (!gig || gig.state !== 'offer') return 'state';
      const stake = accept ? (gig.stake ?? 0) : 0;
      if (stake && this.ultcoins(pid) < stake) return 'money';
      gig.state = accept ? 'accepted' : 'declined';
      this.ultcoinLog(pid, id, -stake, 'stake', gig.song.id, Date.now());
      this.db.prepare('UPDATE campaigns SET events = ?, ultcoins = ultcoins - ? WHERE id = ?').run(JSON.stringify(events), stake, id);
      return gig;
    });
  },

  /**
   * Wynik występu. Dograny do końca rozlicza się raz; przegrana nic nie płaci i można próbować dalej,
   * ale zakład przegrywa się od razu. Występ już rozliczony = `settled` bez wypłaty.
   */
  gigResult(pid, id, r) {
    return this.tx(() => {
      const c = this.db.prepare('SELECT * FROM campaigns WHERE id = ? AND profile_id = ?').get(id, pid);
      if (!c) return null;
      const events = JSON.parse(c.events || '[]');
      const gig = events.find((e) => e.type === 'gig' && e.stage === r.gig);
      if (!gig || gig.song.id !== r.songId) return null;
      const out = { paid: 0, rival: 0, sponsor: 0, grade: null, cleared: null, finished: false, gig, settled: false };
      if (gig.state === 'offer' || gig.state === 'declined') return 'locked';
      if (gig.state !== 'accepted') return { ...out, settled: true };
      const now = Date.now();
      gig.plays++;
      if (!r.failed || gig.kind === 'bet') {
        const won = gig.kind === 'bet' ? !r.failed && r.score > gig.rival.score : true;
        out.paid = gigPay(gig, { ...r, won }, gigStage(gig.stage, Number(c.stages)), this.songLengthMs(r.songId) ?? r.lengthMs);
        Object.assign(gig, { state: won ? 'done' : 'lost', paid: out.paid, stars: r.stars, score: r.score, t: now });
        this.ultcoinLog(pid, id, out.paid, gig.kind === 'finale' ? 'finale' : 'event', r.songId, now);
      }
      this.db.prepare('UPDATE campaigns SET events = ?, ultcoins = ultcoins + ?, last_play = ? WHERE id = ?').run(JSON.stringify(events), out.paid, now, id);
      return out;
    });
  },

  /** Długość utworu serwera ze wspólnego indeksu biblioteki (id w grze = `linked:` + klucz); null = utwór z przeglądarki gracza. */
  songLengthMs(songId) {
    if (!String(songId).startsWith('linked:')) return null;
    const row = this.db.prepare('SELECT data FROM song_index WHERE key = ?').get(String(songId).slice(7));
    const ms = row ? Number(JSON.parse(row.data).meta?.songLengthMs) : 0;
    return ms > 0 ? ms : null;
  },

  /** Trasa koncertowa przy wyniku na /stats (autor 2026-12-18, 0.4.64): stan kampanii teraz, etap i wypłata tego utworu; bez id. */
  scoreTour(r, cache = new Map()) {
    const k = `${r.profile_id}|${r.campaign}`;
    let c = cache.get(k);
    if (!c) {
      const row = this.db.prepare('SELECT * FROM campaigns WHERE id = ? AND profile_id = ?').get(r.campaign, r.profile_id);
      if (row) {
        const songs = this.db.prepare('SELECT * FROM campaign_songs WHERE campaign_id = ?').all(r.campaign).map(campaignSong);
        const passed = songs.filter((s) => s.passed);
        const { id: _id, ...info } = campaignRow(row);
        c = {
          info: { ...info, stars: passed.reduce((a, s) => a + s.stars, 0), songs: songs.length, passed: passed.length, plays: songs.reduce((a, s) => a + s.plays, 0), fails: songs.reduce((a, s) => a + s.fails, 0) },
          songs: new Map(songs.map((s) => [s.id, s])),
          gigs: JSON.parse(row.events || '[]').filter((e) => e.type === 'gig'),
        };
      } else c = { info: null };
      cache.set(k, c);
    }
    if (!c.info) return { deleted: true };
    // Klucz partii = `id|instrument|poziom`.
    const songId = String(r.key).split('|').slice(0, -2).join('|');
    const song = c.songs.get(songId);
    const gig = song ? null : c.gigs.find((g) => g.song?.id === songId);
    return { ...c.info, ...(song ? { songStage: song.stage, songPaid: song.paid } : gig ? { songStage: gig.stage - 1, songPaid: gig.paid ?? 0, gig: gig.kind } : {}) };
  },

  /** Historyjka po etapie `stage` (od 1) obejrzana: gra nie pokaże jej sama drugi raz. */
  campaignStorySeen(pid, id, stage) {
    const c = this.db.prepare('SELECT events FROM campaigns WHERE id = ? AND profile_id = ?').get(id, pid);
    if (!c) return false;
    const events = JSON.parse(c.events || '[]').map((e) => (e.type === 'stage' && e.stage === stage ? { ...e, seen: true } : e));
    return this.db.prepare('UPDATE campaigns SET events = ? WHERE id = ?').run(JSON.stringify(events), id).changes > 0;
  },

  renameCampaign(pid, id, name) {
    return this.db.prepare('UPDATE campaigns SET name = ? WHERE id = ? AND profile_id = ?').run(name, id, pid).changes > 0;
  },

  /** Zamiana utworu, którego nie ma już w bibliotece (stan utworu od zera; zarobione Ultcoiny zostają). */
  swapCampaignSong(pid, id, oldId, song) {
    return this.tx(() => {
      if (!this.db.prepare('SELECT 1 FROM campaigns WHERE id = ? AND profile_id = ?').get(id, pid)) return false;
      if (this.db.prepare('SELECT 1 FROM campaign_songs WHERE campaign_id = ? AND song_id = ?').get(id, song.id)) return false;
      this.keepLost(id, oldId);
      return (
        this.db
          .prepare('UPDATE campaign_songs SET song_id = ?, title = ?, artist = ?, stars = 0, score = 0, accuracy = 0, passed = 0, plays = 0, fails = 0, paid = 0, rival = 0, last = NULL WHERE campaign_id = ? AND song_id = ?')
          .run(song.id, song.title, song.artist, id, oldId).changes > 0
      );
    });
  },

  /** Płatna wymiana niezaliczonego utworu (0.4.60). Zwraca 'ok', 'locked' (zaliczony albo zamknięty etap), 'money' lub 'song'. */
  rerollCampaignSong(pid, id, oldId, song) {
    return this.tx(() => {
      const c = this.db.prepare('SELECT * FROM campaigns WHERE id = ? AND profile_id = ?').get(id, pid);
      const old = c && this.db.prepare('SELECT * FROM campaign_songs WHERE campaign_id = ? AND song_id = ?').get(id, oldId);
      if (!old || this.db.prepare('SELECT 1 FROM campaign_songs WHERE campaign_id = ? AND song_id = ?').get(id, song.id)) return 'song';
      if (c.tour_rule === 'noswap' || old.passed || (!c.finished && Number(old.stage) > Number(c.stage))) return 'locked';
      if (this.ultcoins(pid) < REROLL_COST) return 'money';
      this.keepLost(id, oldId);
      this.db
        .prepare('UPDATE campaign_songs SET song_id = ?, title = ?, artist = ?, stars = 0, score = 0, accuracy = 0, plays = 0, fails = 0, paid = 0, rival = 0, last = NULL WHERE campaign_id = ? AND song_id = ?')
        .run(song.id, song.title, song.artist, id, oldId);
      this.db.prepare('INSERT INTO ultcoin_log (profile_id, campaign_id, amount, reason, song_id, t) VALUES (?, ?, ?, ?, ?, ?)').run(pid, id, -REROLL_COST, 'reroll', song.id, Date.now());
      return 'ok';
    });
  },

  /**
   * Droga na bieżący etap (0.6.22): spokojny klub zostawia utwory, festiwal daje trudniejsze (losuje gra) i większą wypłatę.
   * Raz na etap, zanim zagra się pierwszy utwór. Zwraca 'ok', 'state' albo 'song'.
   */
  chooseRoad(pid, id, { stage, choice, songs }) {
    return this.tx(() => {
      const c = this.db.prepare('SELECT * FROM campaigns WHERE id = ? AND profile_id = ?').get(id, pid);
      const events = c ? JSON.parse(c.events || '[]') : [];
      if (!c || c.finished != null || stage < 1 || stage !== Number(c.stage) || roadAt(events, stage)) return 'state';
      const now = this.db.prepare('SELECT song_id, plays FROM campaign_songs WHERE campaign_id = ? AND stage = ? ORDER BY pos').all(id, stage);
      if (now.some((s) => Number(s.plays) > 0)) return 'state';
      if (choice === 'fest') {
        const used = new Set([...this.db.prepare('SELECT song_id FROM campaign_songs WHERE campaign_id = ?').all(id).map((s) => s.song_id), ...events.filter((e) => e.type === 'gig').map((e) => e.song.id)]);
        if (songs.length !== now.length || songs.some((s) => used.has(s.id)) || new Set(songs.map((s) => s.id)).size !== songs.length) return 'song';
        const put = this.db.prepare('UPDATE campaign_songs SET song_id = ?, title = ?, artist = ? WHERE campaign_id = ? AND song_id = ?');
        now.forEach((s, i) => put.run(songs[i].id, songs[i].title, songs[i].artist, id, s.song_id));
      }
      this.db.prepare('UPDATE campaigns SET events = ? WHERE id = ?').run(JSON.stringify([...events, { type: 'road', stage, choice, t: Date.now() }]), id);
      return 'ok';
    });
  },

  /** Trasy z zasadą odblokowuje pierwsza ukończona kampania (liczy się też usunięta). */
  toursDone(pid) {
    return Number(this.db.prepare('SELECT COUNT(*) AS n FROM campaigns WHERE profile_id = ? AND finished IS NOT NULL').get(pid).n) + Number(this.db.prepare("SELECT COUNT(*) AS n FROM campaign_awards WHERE profile_id = ? AND id LIKE 'done:%' AND substr(id, 6) NOT IN (SELECT id FROM campaigns)").get(pid).n);
  },

  /** Usunięcie kampanii (wyniki w `scores` i zarobione Ultcoiny zostają). */
  deleteCampaign(pid, id) {
    return this.tx(() => {
      if (!this.db.prepare('SELECT 1 FROM campaigns WHERE id = ? AND profile_id = ?').get(id, pid)) return false;
      this.db.prepare('DELETE FROM campaign_songs WHERE campaign_id = ?').run(id);
      this.db.prepare('DELETE FROM campaigns WHERE id = ?').run(id);
      return true;
    });
  },

  /** Konto Ultcoinów gracza: suma wszystkich wypłat (wydatki dojdą ze sklepem). */
  /**
   * Statystyki trasy (0.4.66, docs/kampania.md krok 5): z `campaign_songs`, wyników z kolumną `campaign`, konta i czasu gry.
   * `crowd` (średni pasek publiczności) zapisuje się od 0.4.66; null = brak danych.
   */
  campaignStats(pid, id) {
    const c = this.campaign(pid, id);
    if (!c) return null;
    const passed = c.songs.filter((s) => s.passed);
    const gigs = c.events.filter((e) => e.type === 'gig' && e.state !== 'offer' && e.state !== 'declined');
    const by = Object.fromEntries(this.db.prepare('SELECT reason, SUM(amount) AS n FROM ultcoin_log WHERE profile_id = ? AND campaign_id = ? GROUP BY reason').all(pid, id).map((r) => [r.reason, Number(r.n)]));
    const rows = this.db
      .prepare('SELECT key, max_combo, feats, EXISTS (SELECT 1 FROM play_sessions p WHERE p.id = scores.play AND p.profile_id = scores.profile_id) AS tracked FROM scores WHERE profile_id = ? AND campaign = ?')
      .all(pid, id)
      .map((r) => ({ key: r.key, combo: Number(r.max_combo), feats: r.feats ? JSON.parse(r.feats) : {}, tracked: !!r.tracked }));
    const timed = Number(
      this.db
        .prepare('SELECT COALESCE(SUM(sec), 0) AS n FROM play_sessions WHERE profile_id = ? AND (campaign = ? OR id IN (SELECT play FROM scores WHERE profile_id = ? AND campaign = ?))')
        .get(pid, id, pid, id).n,
    );
    const crowd = rows.map((r) => r.feats.crowd).filter((x) => typeof x === 'number');
    return {
      earned: c.ultcoins,
      money: { songs: by.song ?? 0, sponsors: by.sponsor ?? 0, rivals: by.rival ?? 0, gigs: (by.event ?? 0) + (by.finale ?? 0) + (by.stake ?? 0), rerolls: by.reroll ?? 0 },
      stars: passed.reduce((a, s) => a + s.stars, 0),
      songs: c.songs.length,
      passed: passed.length,
      score: c.songs.reduce((a, s) => a + s.score, 0),
      accuracy: passed.length ? passed.reduce((a, s) => a + s.accuracy, 0) / passed.length : null,
      combo: rows.reduce((a, r) => Math.max(a, r.combo), 0),
      fullCombos: new Set(rows.filter((r) => r.feats.fc).map((r) => r.key)).size,
      plays: c.songs.reduce((a, s) => a + s.plays, 0) + gigs.reduce((a, g) => a + g.plays, 0),
      fails: c.songs.reduce((a, s) => a + s.fails, 0),
      seconds: timed + rows.reduce((a, r) => a + (r.tracked ? 0 : (r.feats.sec ?? 0)), 0),
      crowd: crowd.length ? crowd.reduce((a, x) => a + x, 0) / crowd.length : null,
      rivals: c.songs.filter((s) => s.rival).length,
      gigs: gigs.filter((g) => g.state === 'done').length,
      stages: Array.from({ length: c.stages }, (_, stage) => {
        const list = c.songs.filter((s) => s.stage === stage);
        return { stars: stageStars(list), songs: list.length, passed: list.filter((s) => s.passed).length, paid: list.reduce((a, s) => a + s.paid, 0) };
      }),
    };
  },

  /** Kampanie na /stats (0.4.66): wszystkich graczy albo jednego; bez id. */
  publicCampaigns(pid = null) {
    return this.db
      .prepare(
        `SELECT c.*, p.nick, (SELECT COUNT(*) FROM campaign_songs s WHERE s.campaign_id = c.id) AS songs,
                (SELECT COUNT(*) FROM campaign_songs s WHERE s.campaign_id = c.id AND s.passed = 1) AS passed,
                (SELECT COALESCE(SUM(s.stars), 0) FROM campaign_songs s WHERE s.campaign_id = c.id AND s.passed = 1) AS star_sum
         FROM campaigns c JOIN profiles p ON p.id = c.profile_id WHERE p.deleted = 0 ${pid ? 'AND c.profile_id = ?' : ''} ORDER BY c.last_play DESC`,
      )
      .all(...(pid ? [pid] : []))
      .map((c) => {
        const { id: _id, ...info } = campaignRow(c);
        return { ...info, nick: c.nick, songs: Number(c.songs), passed: Number(c.passed), stars: Number(c.star_sum) };
      });
  },

  /** Ranking po Ultcoinach: zarobek (bez wydatków) i stan konta każdego gracza, który coś zarobił. */
  ultcoinRanking() {
    return this.db
      .prepare(
        `SELECT p.id, p.nick, SUM(CASE WHEN l.reason IN (${EARNINGS.map(() => '?').join(', ')}) THEN l.amount ELSE 0 END) AS earned, SUM(l.amount) AS bank,
                (SELECT COUNT(*) FROM campaigns c WHERE c.profile_id = p.id) AS campaigns,
                (SELECT COUNT(*) FROM campaigns c WHERE c.profile_id = p.id AND c.finished IS NOT NULL) AS finished
         FROM ultcoin_log l JOIN profiles p ON p.id = l.profile_id WHERE p.deleted = 0 GROUP BY p.id ORDER BY earned DESC, p.nick_key`,
      )
      .all(...EARNINGS)
      .map((r) => ({ nick: r.nick, earned: Number(r.earned), bank: Number(r.bank), campaigns: Number(r.campaigns), finished: Number(r.finished) }));
  },

  /** Szczegóły jednej kampanii na /stats; kampanię wskazuje nick i chwila utworzenia (id zostaje prywatne). */
  publicCampaign(nick, created) {
    const row = this.db.prepare('SELECT c.id, c.profile_id FROM campaigns c JOIN profiles p ON p.id = c.profile_id WHERE lower(p.nick) = lower(?) AND p.deleted = 0 AND c.created = ?').get(nick, created);
    if (!row) return null;
    const c = this.campaign(row.profile_id, row.id);
    return {
      stats: this.campaignStats(row.profile_id, row.id),
      songs: c.songs.map(({ id: _id, pos: _pos, last: _last, ...s }) => s),
      gigs: c.events.filter((e) => e.type === 'gig' && e.state !== 'offer' && e.state !== 'declined').map((g) => ({ stage: g.stage, kind: g.kind, state: g.state, title: g.song.title, artist: g.song.artist, stars: g.stars, score: g.score, paid: g.paid })),
    };
  },

  // --- Sklep (0.4.70, docs/kampania.md krok 7) ---

  /** Kupione rzeczy i założone (najwyżej jedna z rodzaju). */
  shop(pid) {
    const worn = Object.fromEntries(this.db.prepare('SELECT kind, item FROM shop_worn WHERE profile_id = ?').all(pid).map((r) => [r.kind, r.item]));
    // The former store item is now the default. Keep purchase history intact.
    if (worn.sparks === 'sparksBlaze') delete worn.sparks;
    return {
      owned: this.db.prepare('SELECT item FROM shop_items WHERE profile_id = ? ORDER BY t, item').all(pid).map((r) => r.item).filter(id => shopItem(id)?.price > 0),
      worn,
      fav: this.db.prepare('SELECT item FROM shop_favs WHERE profile_id = ? ORDER BY item').all(pid).map((r) => r.item),
    };
  },

  /** Zakup od razu zakłada rzecz. Wynik: ok / missing / owned / money. */
  buyItem(pid, id) {
    const item = shopItem(id);
    if (!item) return 'missing';
    if (item.price === 0) return 'owned';
    return this.tx(() => {
      if (this.db.prepare('SELECT 1 FROM shop_items WHERE profile_id = ? AND item = ?').get(pid, id)) return 'owned';
      if (this.ultcoins(pid) < item.price) return 'money';
      const now = Date.now();
      this.db.prepare('INSERT INTO shop_items (profile_id, item, price, t) VALUES (?, ?, ?, ?)').run(pid, id, item.price, now);
      this.db.prepare('INSERT INTO ultcoin_log (profile_id, campaign_id, amount, reason, song_id, t) VALUES (?, ?, ?, ?, ?, ?)').run(pid, null, -item.price, 'shop', null, now);
      this.db.prepare('INSERT OR REPLACE INTO shop_worn (profile_id, kind, item) VALUES (?, ?, ?)').run(pid, item.kind, id);
      return 'ok';
    });
  },

  /** Serduszko przy rzeczy (także niekupionej). */
  favItem(pid, id, on) {
    if (!shopItem(id)) return false;
    this.db.prepare(on ? 'INSERT OR IGNORE INTO shop_favs (profile_id, item) VALUES (?, ?)' : 'DELETE FROM shop_favs WHERE profile_id = ? AND item = ?').run(pid, id);
    return true;
  },

  /** Zakłada kupioną rzecz albo (`id` null) wraca do zwykłego wyglądu. */
  wearItem(pid, kind, id) {
    if (id === null) {
      this.db.prepare('DELETE FROM shop_worn WHERE profile_id = ? AND kind = ?').run(pid, kind);
      return true;
    }
    if (isRandom(id)) {
      if (!RANDOM_KINDS.includes(kind) || poolOf(id, this.shop(pid), kind).length < RANDOM_MIN) return false;
    } else {
      const item = shopItem(id);
      if (!item || item.kind !== kind) return false;
      if (item.price !== 0 && !this.db.prepare('SELECT 1 FROM shop_items WHERE profile_id = ? AND item = ?').get(pid, id)) return false;
    }
    this.db.prepare('INSERT OR REPLACE INTO shop_worn (profile_id, kind, item) VALUES (?, ?, ?)').run(pid, kind, id);
    return true;
  },

  /** Założone kolory nicków i tytuły wszystkich graczy (publiczne): nick → {nick, badge, title}. */
  nickLooks() {
    const out = {};
    for (const r of this.db.prepare("SELECT p.nick, w.kind, w.item FROM shop_worn w JOIN profiles p ON p.id = w.profile_id WHERE p.deleted = 0 AND w.kind IN ('nick', 'badge', 'title', 'frame', 'banner')").all()) (out[r.nick] ??= {})[r.kind] = r.item;
    return out;
  },

  /** Wymiana zeruje licznik utworu; jego przegrane zostają przy kampanii. */
  keepLost(id, songId) {
    this.db.prepare('UPDATE campaigns SET lost = lost + COALESCE((SELECT fails FROM campaign_songs WHERE campaign_id = ? AND song_id = ?), 0) WHERE id = ?').run(id, songId, id);
  },

  /**
   * Osiągnięcia kampanii (0.4.69, docs/kampania.md): sprawdza trasy i konto gracza i dopisuje nowe do `campaign_awards`.
   * Raz zdobyte zostają, także po usunięciu kampanii, wydaniu pieniędzy albo przegranej po końcu trasy.
   */
  awardCampaigns(pid) {
    const add = this.db.prepare('INSERT OR IGNORE INTO campaign_awards (profile_id, id, t) VALUES (?, ?, ?)');
    const give = (id, t) => add.run(pid, id, Number(t));
    for (const c of this.db.prepare('SELECT * FROM campaigns WHERE profile_id = ?').all(pid)) {
      if (Number(c.ultcoins) >= TOUR_ULTCOINS) give('ucTour', c.last_play);
      if (c.finished == null) continue;
      give(`done:${c.id}`, c.finished);
      const s = this.db.prepare('SELECT COALESCE(SUM(fails), 0) AS fails, MIN(CASE WHEN passed = 1 THEN stars ELSE 0 END) AS low FROM campaign_songs WHERE campaign_id = ?').get(c.id);
      if (Number(s.fails) + Number(c.lost) === 0) give('campClean', c.finished);
      if (Number(s.low) >= 5) give('campStars', c.last_play);
      const finale = JSON.parse(c.events || '[]').find((e) => e.type === 'gig' && e.kind === 'finale' && e.state === 'done');
      if (finale) give('campFinale', finale.t ?? c.last_play);
    }
    const done = this.db.prepare("SELECT t FROM campaign_awards WHERE profile_id = ? AND id LIKE 'done:%' ORDER BY t").all(pid);
    for (const n of CAMPAIGNS_DONE) if (done.length >= n) give(`camp${n}`, done[n - 1].t);
    let sum = 0;
    for (const r of this.db.prepare(`SELECT amount, t FROM ultcoin_log WHERE profile_id = ? AND reason IN (${EARNINGS.map(() => '?').join(', ')}) ORDER BY id`).all(pid, ...EARNINGS)) {
      sum += Number(r.amount);
      for (const n of ULTCOINS_K) if (sum >= n * 1000) give(`uc${n}`, r.t);
    }
    let spent = 0;
    for (const r of this.db.prepare("SELECT amount, t FROM ultcoin_log WHERE profile_id = ? AND reason = 'shop' ORDER BY id").all(pid)) {
      spent -= Number(r.amount);
      for (const n of SPENT_K) if (spent >= n * 1000) give(`spent${n}`, r.t);
    }
    const items = this.db.prepare('SELECT t FROM shop_items WHERE profile_id = ? AND price > 0 ORDER BY t').all(pid);
    for (const n of SHOP_N) if (items.length >= n) give(`shop${n}`, items[n - 1].t);
    const guest = this.db.prepare("SELECT MIN(t) AS t FROM ultcoin_log WHERE profile_id = ? AND reason = 'guest'").get(pid);
    if (guest?.t) give('guest1', guest.t);
  },

  /** Liczby z kampanii i sklepu do pasków postępu osiągnięć na stronie gracza. */
  walletCounts(pid) {
    const one = (sql, ...p) => Number(this.db.prepare(sql).get(pid, ...p).n ?? 0);
    return {
      earned: one(`SELECT SUM(amount) AS n FROM ultcoin_log WHERE profile_id = ? AND reason IN (${EARNINGS.map(() => '?').join(', ')})`, ...EARNINGS),
      spent: -one("SELECT SUM(amount) AS n FROM ultcoin_log WHERE profile_id = ? AND reason = 'shop'"),
      tours: one("SELECT COUNT(*) AS n FROM campaign_awards WHERE profile_id = ? AND id LIKE 'done:%'"),
      items: one('SELECT COUNT(*) AS n FROM shop_items WHERE profile_id = ? AND price > 0'),
    };
  },

  ultcoins(pid) {
    return Number(this.db.prepare('SELECT COALESCE(SUM(amount), 0) AS n FROM ultcoin_log WHERE profile_id = ?').get(pid).n);
  },
});

export class UserError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}
