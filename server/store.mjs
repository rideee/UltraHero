// Profile graczy, sesje i wyniki w jednym pliku JSON (DATA_DIR/ultrahero-data.json).
// Hasła jako skróty scrypt z solą: nie da się ich odczytać, ale administrator może profil usunąć
// albo ustawić mu nowe hasło. Tokeny sesji też tylko jako skróty SHA-256.
// SPDX-License-Identifier: GPL-3.0-or-later
import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const KEEP_PER_PART = 5;
export const KEEP_TEAMS = 10;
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

/** Wstawia wynik do tabeli jednej partii (jak `addScore` w grze). Zwraca miejsce albo -1. */
export function insertScore(table, key, info, rec) {
  const entry = (table[key] ??= { ...info, scores: [] });
  Object.assign(entry, info);
  entry.scores.push(rec);
  entry.scores.sort((a, b) => b.score - a.score || a.date - b.date);
  entry.scores.length = Math.min(entry.scores.length, KEEP_PER_PART);
  return entry.scores.indexOf(rec);
}

export class Store {
  constructor(dir) {
    this.file = join(dir, 'ultrahero-data.json');
    mkdirSync(dir, { recursive: true });
    this.data = { version: 1, admin: null, profiles: [], sessions: {}, scores: {}, coop: {} };
    try {
      this.data = { ...this.data, ...JSON.parse(readFileSync(this.file, 'utf8')) };
    } catch (e) {
      if (e.code !== 'ENOENT') throw new Error(`Nie da się odczytać ${this.file}: ${e.message}`);
    }
    this.queue = Promise.resolve();
  }

  /** Zapis atomowy (plik tymczasowy + zmiana nazwy), kolejno. */
  save() {
    const json = JSON.stringify(this.data, null, 1);
    this.queue = this.queue.then(async () => {
      const tmp = `${this.file}.tmp`;
      await writeFile(tmp, json);
      await rename(tmp, this.file);
    });
    return this.queue;
  }

  publicProfile(p) {
    return { id: p.id, nick: p.nick };
  }

  profiles() {
    return [...this.data.profiles].sort((a, b) => a.nick.localeCompare(b.nick, 'pl')).map((p) => this.publicProfile(p));
  }

  byNick(nick) {
    const k = nickKey(nick);
    return this.data.profiles.find((p) => nickKey(p.nick) === k) ?? null;
  }

  byId(id) {
    return this.data.profiles.find((p) => p.id === id) ?? null;
  }

  async createProfile(nick, password) {
    nick = String(nick ?? '').trim().replace(/\s+/g, ' ');
    if (!NICK_RE.test(nick)) throw new UserError('nick');
    if (String(password ?? '').length < MIN_PASSWORD) throw new UserError('password');
    if (this.byNick(nick)) throw new UserError('taken');
    const p = { id: randomUUID(), nick, ...(await hashPassword(String(password))), created: Date.now() };
    this.data.profiles.push(p);
    await this.save();
    return p;
  }

  async setPassword(id, password) {
    const p = this.byId(id);
    if (!p) throw new UserError('missing');
    if (String(password ?? '').length < MIN_PASSWORD) throw new UserError('password');
    Object.assign(p, await hashPassword(String(password)));
    this.dropSessions(id);
    await this.save();
  }

  async deleteProfile(id) {
    const i = this.data.profiles.findIndex((p) => p.id === id);
    if (i < 0) throw new UserError('missing');
    this.data.profiles.splice(i, 1);
    delete this.data.scores[id];
    this.dropSessions(id);
    await this.save();
  }

  dropSessions(profileId) {
    for (const [k, s] of Object.entries(this.data.sessions)) if (s.profileId === profileId) delete this.data.sessions[k];
  }

  async newSession(profileId) {
    const token = randomBytes(32).toString('base64url');
    this.data.sessions[sha256(token)] = { profileId, created: Date.now(), lastSeen: Date.now() };
    await this.save();
    return token;
  }

  /** Profil z tokenu sesji albo null. */
  session(token) {
    if (!token) return null;
    const s = this.data.sessions[sha256(token)];
    const p = s && this.byId(s.profileId);
    if (!p) return null;
    // lastSeen zapisujemy co najwyżej raz na godzinę
    if (Date.now() - s.lastSeen > 3600e3) {
      s.lastSeen = Date.now();
      void this.save();
    }
    return p;
  }

  async endSession(token) {
    delete this.data.sessions[sha256(token)];
    await this.save();
  }

  tableOf(profileId) {
    return this.data.scores[profileId] ?? {};
  }

  async addScore(profileId, key, info, rec) {
    const table = (this.data.scores[profileId] ??= {});
    const place = insertScore(table, key, info, rec);
    await this.save();
    return place;
  }

  /** Najlepszy wynik każdego gracza na partii, od najlepszego. */
  board(key, limit = 10) {
    const rows = [];
    for (const p of this.data.profiles) {
      const best = this.data.scores[p.id]?.[key]?.scores[0];
      if (best) rows.push({ nick: p.nick, profileId: p.id, ...best });
    }
    rows.sort((a, b) => b.score - a.score || a.date - b.date);
    return rows.slice(0, limit);
  }

  /** Wszystkie partie z najlepszymi graczami (do ekranu najlepszych wyników). */
  allBoards(perPart = Infinity) {
    const parts = new Map();
    for (const p of this.data.profiles) {
      for (const [key, entry] of Object.entries(this.data.scores[p.id] ?? {})) {
        const best = entry.scores[0];
        if (!best) continue;
        const part = parts.get(key) ?? { key, title: entry.title, artist: entry.artist, instrument: entry.instrument, difficulty: entry.difficulty, best: [] };
        part.best.push({ nick: p.nick, ...best });
        parts.set(key, part);
      }
    }
    return [...parts.values()].map((part) => {
      part.best.sort((a, b) => b.score - a.score || a.date - b.date);
      part.best.length = Math.min(part.best.length, perPart);
      return part;
    });
  }

  /** Wynik drużyny z kooperacji (tabela na utwór, `KEEP_TEAMS` najlepszych). Zwraca miejsce albo -1. */
  async addTeam(key, info, rec) {
    const coop = (this.data.coop ??= {});
    const entry = (coop[key] ??= { key, ...info, scores: [] });
    Object.assign(entry, info);
    entry.scores.push(rec);
    entry.scores.sort((a, b) => b.score - a.score || a.date - b.date);
    entry.scores.length = Math.min(entry.scores.length, KEEP_TEAMS);
    await this.save();
    return entry.scores.indexOf(rec);
  }

  coopAll() {
    return Object.values(this.data.coop ?? {}).filter((e) => e.scores.length);
  }

  adminList() {
    return this.data.profiles
      .map((p) => {
        const table = this.data.scores[p.id] ?? {};
        const lastSeen = Math.max(0, ...Object.values(this.data.sessions).filter((s) => s.profileId === p.id).map((s) => s.lastSeen));
        return { id: p.id, nick: p.nick, created: p.created, parts: Object.keys(table).length, lastSeen: lastSeen || null };
      })
      .sort((a, b) => a.nick.localeCompare(b.nick, 'pl'));
  }
}

/** Błąd po stronie gracza (zła nazwa, hasło…): kod trafia do gry, która pokazuje tekst w jego języku. */
export class UserError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}
