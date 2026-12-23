// Kto śpiewa u danego wykonawcy (autor 2026-12-23): MusicBrainz, darmowa i otwarta baza (dane CC0).
// Serwer wysyła tam samą nazwę wykonawcy, najwyżej jedno zapytanie na sekundę, i zapisuje odpowiedź w swojej bazie,
// więc o każdego wykonawcę pyta raz. Na początek zna wykonawców z singers.json (dokłada ich tools/singers.mjs), także bez
// internetu. Wyłącznik pytań do sieci: SINGER_LOOKUP=0 albo przełącznik w /admin (Biblioteka).
// SPDX-License-Identifier: GPL-3.0-or-later
import { readFileSync } from 'node:fs';

const HOST = 'https://musicbrainz.org/ws/2/';
const MONTH = 30 * 24 * 3600e3;

/** Nazwa do porównań: małe litery, bez znaków diakrytycznych i interpunkcji. */
export const artistKey = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** „Heart (WaveGroup)”, „Powerglove feat. Tony Kakko” → sam wykonawca. */
export const mainArtist = (s) => String(s ?? '').replace(/\s*[([].*?[)\]]/g, ' ').replace(/\s+(?:feat|ft|featuring|with)\b\.?.*$/i, '').replace(/\s+/g, ' ').trim().slice(0, 120);

const yearOf = (s) => (/^\d{4}/.test(s ?? '') ? Number(s.slice(0, 4)) : undefined);

/**
 * Kto śpiewał w danym roku: `role` male / female / both / '' (nie wiadomo), `sings` true, gdy baza zna wokalistę,
 * false, gdy zna skład bez wokalisty, null, gdy nie wiadomo (np. solista: może tylko grać).
 */
export function singerRole(rec, year) {
  if (!rec?.found) return { role: '', sings: null };
  if (rec.person) return { role: rec.gender ?? '', sings: null };
  let list = rec.vocalists ?? [];
  if (!list.length) return { role: '', sings: rec.members ? false : null };
  if (year) {
    const then = list.filter((v) => (!v.from || v.from <= year) && (!v.to || v.to >= year));
    if (then.length) list = then;
  }
  const lead = list.filter((v) => v.lead);
  if (lead.length) list = lead;
  // „Lead vocals” ma czasem też gitarzysta albo klawiszowiec: pierwszeństwo mają ci, którzy tylko śpiewają.
  const only = list.filter((v) => v.only);
  if (only.length) list = only;
  const kinds = new Set(list.map((v) => v.gender).filter(Boolean));
  return { role: kinds.size > 1 ? 'both' : [...kinds][0] ?? '', sings: true };
}

const sexOf = (g) => (/^female$/i.test(g ?? '') ? 'female' : /^male$/i.test(g ?? '') ? 'male' : undefined);

let known;
/** Lista startowa z repozytorium. */
function startList() {
  try { known ??= JSON.parse(readFileSync(new URL('./singers.json', import.meta.url), 'utf8')); } catch { known = {}; }
  return known;
}

export class Singers {
  constructor(store, { version = '0', enabled = true, fetcher = globalThis.fetch, gap = 1100, retry = 10 * 60e3, base = startList() } = {}) {
    this.base = base;
    this.store = store;
    this.allowed = enabled;
    this.fetcher = fetcher;
    this.gap = gap;
    this.retry = retry;
    this.agent = `UltraHero/${version} ( https://github.com/rideee/UltraHero )`;
    this.queue = [];
    this.running = false;
    this.failed = new Map();
    this.closed = false;
    this.next = 0;
    store.db.exec('CREATE TABLE IF NOT EXISTS singers (artist TEXT PRIMARY KEY, data TEXT NOT NULL, t INTEGER NOT NULL)');
  }

  get enabled() { return this.allowed && this.store.meta('singerLookup') !== '0'; }
  set enabled(on) {
    this.store.meta('singerLookup', on ? '1' : '0');
    if (!on) this.stop();
  }

  stop() { for (const q of this.queue.splice(0)) q.done(null); }
  close() { this.closed = true; this.stop(); }

  /** Ilu wykonawców gra zna: z listy startowej i z własnej bazy. */
  get count() { return new Set([...Object.keys(this.base), ...this.store.db.prepare('SELECT artist FROM singers').all().map((r) => r.artist)]).size; }

  cached(artist) {
    const key = artistKey(mainArtist(artist)), start = Object.hasOwn(this.base, key) ? this.base[key] : null;
    const row = this.store.db.prepare('SELECT data, t FROM singers WHERE artist = ?').get(key);
    if (!row) return start;
    const rec = JSON.parse(row.data);
    if (!rec.found && start) return start;
    // Nieznanego wykonawcy szukamy ponownie po miesiącu, bo baza rośnie.
    return !rec.found && Date.now() - row.t > MONTH ? null : rec;
  }

  /** Odpowiedź z bazy albo z sieci; null = na razie nie wiadomo. `soon` = przed utworami dobieranymi w tle. */
  ask(artist, soon = true) {
    const name = mainArtist(artist), key = artistKey(name);
    if (!key) return Promise.resolve(null);
    const known = this.cached(name);
    if (known) return Promise.resolve(known);
    if (!this.enabled || this.closed || Date.now() < (this.failed.get(key) ?? 0)) return Promise.resolve(null);
    let q = this.queue.find((x) => x.key === key) ?? (this.now?.key === key ? this.now : undefined);
    if (!q) {
      if (this.queue.length >= 2000) return Promise.resolve(null);
      q = { key, name };
      q.promise = new Promise((ok) => { q.done = ok; });
      this.queue.push(q);
    }
    if (soon && this.queue.includes(q)) this.queue.unshift(...this.queue.splice(this.queue.indexOf(q), 1));
    if (!this.running) void this.run();
    return q.promise;
  }

  /** Wykonawcy z biblioteki, o których baza jeszcze nic nie wie: spokojnie, w tle. */
  fill(artists) {
    if (this.enabled) for (const a of new Set(artists)) void this.ask(a, false);
  }

  /** Administrator: sprawdź jeszcze raz wykonawców bez odpowiedzi, także tych, których baza ostatnio nie znała. */
  again(artists) {
    this.failed.clear();
    const drop = this.store.db.prepare("DELETE FROM singers WHERE artist = ? AND json_extract(data, '$.found') IS NOT 1");
    if (this.enabled) for (const a of new Set(artists)) drop.run(artistKey(mainArtist(a)));
    this.fill(artists);
  }

  /** Ilu wykonawców jest w bibliotece, ilu z nich gra zna i ile pytań czeka. */
  report(artists) {
    const all = [...new Set(artists.map((a) => artistKey(mainArtist(a))).filter(Boolean))];
    return { artists: all.length, matched: all.filter((a) => this.cached(a)?.found).length, left: this.queue.length + (this.now ? 1 : 0) };
  }

  async run() {
    this.running = true;
    while (this.queue.length && !this.closed) {
      const q = this.now = this.queue.shift();
      let rec = null;
      try {
        rec = await this.look(q.name);
        if (!this.closed) this.store.db.prepare('INSERT INTO singers (artist, data, t) VALUES (?, ?, ?) ON CONFLICT(artist) DO UPDATE SET data = excluded.data, t = excluded.t').run(q.key, JSON.stringify(rec), Date.now());
      } catch {
        // Brak sieci albo przeciążona baza: spróbujemy później, a tego wykonawcy nie zapisujemy jako nieznanego.
        rec = null;
        if (this.queue.length && (q.tries = (q.tries ?? 0) + 1) < 4) { this.queue.push(q); continue; }
        this.failed.set(q.key, Date.now() + this.retry);
      }
      // Najpierw koniec pracy, potem odpowiedź: pytający może od razu dołożyć następnego.
      if (!this.queue.length) this.running = false;
      q.done(rec);
      if (!this.running) { this.now = null; return; }
    }
    this.now = null;
    this.running = false;
  }

  async get(path) {
    // Baza bywa chwilami przeciążona (503): kilka prób, coraz rzadziej.
    for (let n = 1; ; n++) {
      const wait = this.next - Date.now();
      if (wait > 0) await new Promise((ok) => setTimeout(ok, wait));
      if (this.closed) throw new Error('closed');
      this.next = Date.now() + this.gap;
      const res = await this.fetcher(HOST + path, { headers: { 'User-Agent': this.agent, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
      if (res.ok) return res.json();
      if (n >= 6 || (res.status !== 503 && res.status !== 429)) throw new Error(String(res.status));
      this.next = Date.now() + this.gap * (1 + n / 2);
    }
  }

  async find(name) {
    const q = encodeURIComponent(`artist:"${name.replace(/["\\]/g, ' ')}" OR alias:"${name.replace(/["\\]/g, ' ')}"`);
    const { artists = [] } = await this.get(`artist?query=${q}&fmt=json&limit=5`);
    const key = artistKey(name), bare = (s) => artistKey(s).replace(/^the /, '');
    return artists.find((a) => bare(a.name) === bare(name)) ?? artists.find((a) => a.score >= 90 && (a.aliases ?? []).some((x) => artistKey(x.name) === key));
  }

  async look(name) {
    let hit = await this.find(name);
    // „Joan Jett & The Blackhearts”, „A, B & C”: gdy całości nie ma, pierwszy z wymienionych.
    const first = name.split(/\s*(?:,|&|\+|\/|\band\b)\s*/i)[0];
    if (!hit && first && first !== name) hit = await this.find(first);
    if (!hit) return { found: false };
    if (hit.type === 'Person' || hit.type === 'Character') return { found: true, id: hit.id, person: true, gender: sexOf(hit.gender) };
    const { relations = [] } = await this.get(`artist/${hit.id}?inc=artist-rels&fmt=json`);
    const members = relations.filter((r) => r.type === 'member of band' && r.direction !== 'forward' && r.artist?.type !== 'Group');
    const found = new Map();
    for (const r of members) {
      const parts = (r.attributes ?? []).filter((a) => !['original', 'guest', 'additional', 'minor', 'founder', 'eponymous'].includes(a));
      if (!parts.some((a) => a === 'lead vocals' || a === 'vocals')) continue;
      const v = { id: r.artist.id, lead: parts.includes('lead vocals'), only: parts.every((a) => /vocal/.test(a)), from: yearOf(r.begin), to: yearOf(r.end) };
      const same = found.get(v.id + v.from);
      if (!same) found.set(v.id + v.from, v);
    }
    const vocalists = [...found.values()].sort((a, b) => Number(b.lead) - Number(a.lead) || Number(b.only) - Number(a.only)).slice(0, 8);
    const sex = new Map();
    for (const v of vocalists) {
      if (!sex.has(v.id)) sex.set(v.id, sexOf((await this.get(`artist/${v.id}?fmt=json`)).gender));
      v.gender = sex.get(v.id);
    }
    return { found: true, id: hit.id, members: members.length, vocalists: vocalists.map(({ id: _, ...v }) => v) };
  }
}
