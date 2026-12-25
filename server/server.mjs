// Ultra Hero: serwer gry. Ten sam kod chodzi w Dockerze (serwer domowy) i w aplikacji Electron (lokalnie).
// Podaje zbudowaną grę (dist/) i utwory z folderu na dysku. Tylko moduły wbudowane Node, bez zależności.
// SPDX-License-Identifier: GPL-3.0-or-later
import { Rooms } from './rooms.mjs';
import { ACHIEVEMENTS } from './progress.mjs';
import { SHOP_KINDS, shopItem } from './shop.mjs';
import { Singers, singerRole } from './singers.mjs';
import { createServer } from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { readdir, stat, readFile } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { Store, UserError, checkPassword, hashPassword, MIN_PASSWORD } from './store.mjs';
import { ActivityLog } from './activity.mjs';
import { adminStats, filteredLog, playerPage, profileDetail, publicStats, scoreList } from './stats.mjs';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import { rm } from 'node:fs/promises';
import { BUILTIN_SONGS, emptyTrash, entryArt, entryMeta, groupEntries, hiddenBuiltinIds, hiddenBy, issueFix, moveToTrash, renameToZip, restoreFromTrash, sizeOf, uploadChunk, writable } from './library.mjs';
import { compat } from './compat.mjs';
import { rootOf, safeJoin, songFile, songRoots, withPrefix } from './folders.mjs';
import { relay } from './relay.mjs';

/** Pliki, które mogą należeć do utworu (jak `walkFolder` w grze). */
const RELEVANT = /^(notes\.(mid|chart)|song\.ini|album\.(png|jpe?g)|.+\.(ogg|opus|mp3|wav|webm|mp4|m4v|ogv|sng|zip))$/i;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mid': 'audio/midi',
  '.zip': 'application/zip',
};

export { safeJoin };

/** Rekurencyjna lista plików utworów: ścieżki względne z ukośnikami, rozmiar, czas zmiany (ms). */
export async function listSongFiles(root) {
  const out = [];
  const walk = async (dir, prefix) => {
    let items;
    try {
      items = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    await Promise.all(
      items.map(async (it) => {
        // Foldery i pliki z kropką (kosz, wgrywanie, pliki systemowe) nie należą do biblioteki.
        if (it.name.startsWith('.')) return;
        const path = prefix ? `${prefix}/${it.name}` : it.name;
        if (it.isDirectory()) return walk(join(dir, it.name), path);
        if (!RELEVANT.test(it.name)) return;
        try {
          const s = await stat(join(dir, it.name));
          if (s.isFile()) out.push({ path, size: s.size, mtime: Math.round(s.mtimeMs) });
        } catch {
          /* plik zniknął w trakcie */
        }
      }),
    );
  };
  await walk(resolve(root), '');
  out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return out;
}

/** Pliki ze wszystkich folderów jako jedna lista (server/folders.mjs). */
async function listRoots(roots) {
  const lists = await Promise.all(roots.map(async (root) => (await listSongFiles(root.dir)).map((f) => ({ ...f, path: withPrefix(root, f.path) }))));
  return lists.flat();
}

const MAX_BODY = 64 * 1024;

/** Grafika profilu (0.4.45): najwyżej 64 KB; przeglądarka przycina i koduje ją do kwadratu 128 px przed wysłaniem. */
export const AVATAR_MAX = 64 * 1024;
export const BIO_MAX = 300;

/** Rodzaj obrazka po pierwszych bajtach (webp, png, jpeg) albo null; nagłówek pliku, nie to, co twierdzi klient. */
export function imageType(buf) {
  if (buf.length > 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  if (buf.length > 8 && buf[0] === 0x89 && buf.toString('latin1', 1, 4) === 'PNG') return 'image/png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  return null;
}

/** Opis „o mnie” i ulubiony utwór (zwykły tekst, bez znaków sterujących) albo null przy złych danych. */
/** Kolory strony gracza (`.ac-…` w web.css), puste = zwykły. */
const ACCENTS = ['ember', 'gold', 'lime', 'mint', 'violet', 'pink', 'red', 'steel'];
const SHOWCASE_MAX = 6;
export function cleanLook(b) {
  if (!b || typeof b !== 'object') return null;
  const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, max) : '');
  const bio = text(b.bio, BIO_MAX).replace(/\n{3,}/g, '\n\n');
  const f = b.fav && typeof b.fav === 'object' ? { title: text(b.fav.title, 120), artist: text(b.fav.artist, 120) } : null;
  const accent = ACCENTS.includes(b.accent) ? b.accent : '';
  const showcase = Array.isArray(b.showcase) ? [...new Set(b.showcase)].filter((id) => ACHIEVEMENTS.some((a) => a.id === id)).slice(0, SHOWCASE_MAX) : [];
  return { bio, fav: f && f.title ? f : null, accent, showcase };
}

function readJson(req, max = MAX_BODY) {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > max) {
        fail(new UserError('body'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      try {
        ok(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        fail(new UserError('body'));
      }
    });
    req.on('error', fail);
  });
}

/** Surowe ciało żądania (kawałek wgrywanego pliku), najwyżej `max` bajtów. */
function readRaw(req, max) {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > max) {
        fail(new UserError('body'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => ok(Buffer.concat(chunks)));
    req.on('error', fail);
  });
}

const bearer = (req) => /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1] ?? null;
const RANKS = ['S', 'A', 'B', 'C', 'D'];
const str = (v, max) => typeof v === 'string' && v.length <= max;
const num = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** Sprawdza wynik przysłany przez grę (rozsądne zakresy, bez dodatkowych pól). */
/** Czym i jak grał (autor 2026-12-10): znane urządzenie albo klawiatura, strum tak/nie. */
const playStyle = (r) => ({ device: ['keyboard', 'gamepad', 'guitar'].includes(r?.device) ? r.device : 'keyboard', strum: r?.strum === true, mods: cleanModsKey(r?.mods) });

/** Zestaw modyfikatorów wyniku (autor 2026-12-17, 0.4.21), ten sam zapis co `modsKey` w grze; pusty = bez. */
const TEMPO_PCT = Array.from({ length: 21 }, (_, i) => 50 + i * 5).filter((p) => p !== 100);
const MOD_PARTS = ['classic', 'precision', 'sudden', 'allStrum', 'allHopo', 'allTap', 'openGreen', ...TEMPO_PCT.map((p) => `t${p}`)];
function cleanModsKey(v) {
  if (typeof v !== 'string' || !v) return '';
  const parts = [...new Set(v.split('+'))].filter((x) => MOD_PARTS.includes(x));
  return MOD_PARTS.filter((x) => parts.includes(x)).join('+');
}

/** Trafienia w sekcjach (autor 2026-12-11): do 300 sekcji {name, hit, total}; zły wpis = bez sekcji. */
function cleanSections(list) {
  if (!Array.isArray(list) || list.length === 0 || list.length > 300) return undefined;
  const out = [];
  for (const s of list) {
    if (!s || !(s.name === null || str(s.name, 80)) || !Number.isInteger(s.hit) || !Number.isInteger(s.total)) return undefined;
    if (s.total < 0 || s.total > 100000 || s.hit < 0 || s.hit > s.total) return undefined;
    out.push({ name: s.name, hit: s.hit, total: s.total });
  }
  return out;
}

/**
 * Analiza gry (autor 2026-12-17, 0.4.24): liczby z gry w znanych granicach (histogram 30 kubełków, progi 0–5,
 * rodzaje nut z listy); zły wpis = bez analizy.
 */
const AN_TYPES = ['single', 'chord', 'open', 'strum', 'hopo', 'tap', 'sustain'];
const count = (v) => Number.isInteger(v) && v >= 0 && v <= 1e6;
function cleanAnalysis(a) {
  if (!a || typeof a !== 'object' || a.v !== 1) return undefined;
  if (![a.hits, a.early, a.late, a.overstrum].every(count) || !num(a.mean, -1000, 1000) || !num(a.median, -1000, 1000)) return undefined;
  if (!Array.isArray(a.hist) || a.hist.length !== 30 || !a.hist.every(count)) return undefined;
  const lanes = a.lanes;
  if (!lanes || !['hit', 'miss'].every((k) => Array.isArray(lanes[k]) && lanes[k].length === 6 && lanes[k].every(count))) return undefined;
  if (!a.types || typeof a.types !== 'object') return undefined;
  const types = {};
  for (const [k, v] of Object.entries(a.types)) {
    if (!AN_TYPES.includes(k) || !Array.isArray(v) || v.length !== 2 || !v.every(count) || v[0] > v[1]) return undefined;
    types[k] = [v[0], v[1]];
  }
  return { v: 1, hits: a.hits, mean: a.mean, median: a.median, early: a.early, late: a.late, hist: [...a.hist], lanes: { hit: [...lanes.hit], miss: [...lanes.miss] }, types, overstrum: a.overstrum };
}

/** Przebieg wyniku (0.4.27): wynik co sekundę utworu, liczby całkowite, do 7200 punktów; zły = bez przebiegu. */
function cleanTimeline(v) {
  if (!Array.isArray(v) || v.length === 0 || v.length > 7200) return undefined;
  return v.every((x) => Number.isInteger(x) && x >= 0 && x <= 1e9) ? v : undefined;
}

const SETLIST_KEY = /^sl-[0-9a-f]{16}$/;

/** Wyczyny wyniku do osiągnięć (0.4.43): tylko znane flagi i długość gry (do 2 h). */
export function cleanFeats(v) {
  if (!v || typeof v !== 'object') return undefined;
  const out = {};
  for (const k of ['fc', 'ultra', 'solo', 'ghost']) if (v[k] === true) out[k] = true;
  if (Number.isFinite(v.crowd) && v.crowd >= 0 && v.crowd <= 1) out.crowd = Math.round(v.crowd * 1000) / 1000;
  if (Number.isFinite(v.sec) && v.sec > 0 && v.sec <= 7200) out.sec = Math.round(v.sec);
  if ([1, 2, 3].includes(v.goals)) out.goals = v.goals;
  return Object.keys(out).length ? out : undefined;
}
const DEV = ['keyboard', 'gamepad', 'guitar'];

/** Przebieg setlisty z gry (0.4.32). Zwraca dane do zapisu albo null. */
export function cleanSetlistRun(body) {
  const b = body ?? {};
  if (typeof b.key !== 'string' || !SETLIST_KEY.test(b.key) || !str(b.name, 60) || !b.name.trim()) return null;
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 30 || !Array.isArray(b.results) || b.results.length !== b.items.length) return null;
  const items = [];
  for (const i of b.items) {
    if (!i || !str(i.id, 80) || !str(i.title, 300) || !str(i.artist ?? '', 300) || !str(i.instrument, 20) || !str(i.difficulty, 20)) return null;
    items.push({ id: i.id, title: i.title, artist: i.artist ?? '', instrument: i.instrument, difficulty: i.difficulty });
  }
  const results = [];
  for (const r of b.results) {
    if (!r || typeof r !== 'object') return null;
    if (r.failed === true) {
      results.push({ failed: true });
      continue;
    }
    if (!num(r.score, 0, 1e9) || !num(r.stars, 0, 7) || !RANKS.includes(r.rank) || !num(r.accuracy, 0, 1) || !num(r.maxCombo, 0, 1e6)) return null;
    results.push({ score: Math.floor(r.score), stars: Math.floor(r.stars), rank: r.rank, accuracy: r.accuracy, maxCombo: Math.floor(r.maxCombo) });
  }
  const done = results.filter((r) => !r.failed);
  if (typeof b.table !== 'string' || !/^(pad|strum)(\|[a-z0-9+]{1,60})?$/.test(b.table)) return null;
  return {
    key: b.key,
    name: b.name.trim(),
    items,
    results,
    score: done.reduce((s, r) => s + r.score, 0),
    stars: done.reduce((s, r) => s + r.stars, 0),
    accuracy: done.length ? done.reduce((s, r) => s + r.accuracy, 0) / done.length : 0,
    done: done.length,
    total: results.length,
    table: b.table,
    breakS: num(b.breakS, 0, 60) ? Math.floor(b.breakS) : 0,
    duration: num(b.duration, 0, 864e5) ? Math.floor(b.duration) : 0,
    device: DEV.includes(b.device) ? b.device : 'keyboard',
    date: Date.now(),
    private: b.private === true,
  };
}

/** Zapisana setlista z gry (0.4.33): nazwa, utwory z tytułami, publiczna. */
// --- Czas gry (0.4.55) ---
const PLAY_ID = /^[0-9a-f]{32}$/;
const PLAY_KINDS = ['solo', 'campaign', 'setlist', 'versus', 'coop', 'practice'];
const PLAY_OUTCOMES = ['playing', 'finished', 'failed', 'quit'];
/** Podejście z gry: sekundy faktycznego grania i to, jak się skończyło. */
export function cleanPlaySession(b) {
  if (!b || typeof b !== 'object' || !str(b.id, 32) || !PLAY_ID.test(b.id)) return null;
  if (!PLAY_KINDS.includes(b.kind) || !PLAY_OUTCOMES.includes(b.outcome) || !num(b.sec, 1, 6 * 3600)) return null;
  if (!str(b.title, 300) || !str(b.artist ?? '', 300) || !str(b.instrument, 20) || !str(b.difficulty, 20)) return null;
  return { id: b.id, kind: b.kind, outcome: b.outcome, sec: Math.round(b.sec), title: b.title, artist: b.artist ?? '', instrument: b.instrument, difficulty: b.difficulty, ...(typeof b.campaign === 'string' && CAMPAIGN_ID.test(b.campaign) ? { campaign: b.campaign } : {}) };
}

// --- Kampania (0.4.52, docs/kampania.md krok 2) ---
const CAMPAIGN_ID = /^[0-9a-f-]{36}$/;
const CAMPAIGN_INSTRUMENTS = ['guitar', 'bass', 'rhythm', 'keys'];
const CAMPAIGN_DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'];
const campaignName = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 48) : '');
const songRef = (s) =>
  s && typeof s === 'object' && str(s.id, 600) && s.id && str(s.title ?? '', 300) && str(s.artist ?? '', 300)
    ? { id: s.id, title: String(s.title ?? ''), artist: String(s.artist ?? '') }
    : null;

/** Nowa kampania z gry: nazwa, instrument, poziom, ziarno, trasa (3–8 etapów po 1–5 utworów, bez powtórzeń). */
export function cleanCampaign(body) {
  if (!body || typeof body !== 'object') return null;
  const name = campaignName(body.name);
  if (!name || !CAMPAIGN_INSTRUMENTS.includes(body.instrument) || !CAMPAIGN_DIFFICULTIES.includes(body.difficulty)) return null;
  if (!Number.isInteger(body.seed) || body.seed < 0 || body.seed > 2 ** 32) return null;
  if (!Array.isArray(body.stages) || body.stages.length < 1 || body.stages.length > 8) return null;
  const seen = new Set();
  const stages = [];
  for (const st of body.stages) {
    if (!Array.isArray(st) || st.length < 1 || st.length > 5) return null;
    const songs = [];
    for (const raw of st) {
      const s = songRef(raw);
      if (!s || seen.has(s.id)) return null;
      seen.add(s.id);
      songs.push(s);
    }
    stages.push(songs);
  }
  return { name, instrument: body.instrument, difficulty: body.difficulty, seed: body.seed, stages, rules: body.rules === 'classic' ? 'classic' : 'simple', rule: body.rule === 'noswap' || body.rule === 'blue' ? body.rule : undefined, pool: cleanPool(body.pool) };
}

/** Filtr puli utworów trasy (0.6.22): grupy z `songFilter.ts` i krótkie teksty; stosuje go gra. */
function cleanPool(v) {
  if (!v || typeof v !== 'object') return undefined;
  const out = {};
  for (const g of ['genre', 'decade', 'extra', 'length', 'list']) {
    const list = Array.isArray(v[g]) ? v[g].filter((x) => str(x, 60) && x).slice(0, 20) : [];
    if (list.length) out[g] = list;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Wynik utworu w kampanii: gwiazdki i wynik z gry; wypłatę liczy serwer. */
export function cleanCampaignResult(body) {
  if (!body || typeof body !== 'object' || !str(body.songId, 600) || !body.songId) return null;
  const lengthMs = num(body.lengthMs, 0, 3 * 3600e3) ? body.lengthMs : 0;
  // Występ między etapami (0.4.63): numer etapu, po którym był zaproponowany.
  const gig = Number.isInteger(body.gig) && body.gig >= 1 && body.gig <= 8 ? body.gig : undefined;
  if (body.failed) return { songId: body.songId, failed: true, stars: 0, score: 0, accuracy: 0, lengthMs, gig };
  if (!num(body.stars, 0, 5) || !num(body.score, 0, 1e9) || !num(body.accuracy, 0, 1)) return null;
  return { songId: body.songId, failed: false, stars: Math.floor(body.stars), score: Math.floor(body.score), accuracy: body.accuracy, lengthMs, gig, crowd: num(body.crowd, 0, 1) ? body.crowd : 0, rivalScore: Number.isInteger(body.rivalScore) && body.rivalScore > 0 ? body.rivalScore : 0 };
}

export function cleanSavedSetlist(body) {
  const b = body ?? {};
  if (b.id !== undefined && (typeof b.id !== 'string' || !/^[0-9a-f-]{36}$/.test(b.id))) return null;
  if (typeof b.key !== 'string' || !SETLIST_KEY.test(b.key) || typeof b.name !== 'string' || !b.name.trim() || b.name.trim().length > 40) return null;
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 30) return null;
  const items = [];
  for (const i of b.items) {
    if (!i || !str(i.id, 80) || !str(i.title, 300) || !str(i.artist ?? '', 300) || !str(i.instrument, 20) || !str(i.difficulty, 20)) return null;
    items.push({ id: i.id, title: i.title, artist: i.artist ?? '', instrument: i.instrument, difficulty: i.difficulty });
  }
  return { id: b.id, key: b.key, name: b.name.trim(), items, public: b.public === true };
}

/** Zaproszony do kampanii innego gracza (0.5.76): id trasy i numer występu; tylko do wypłaty, nie do zapisu wyniku. */
function cleanTourGuest(t) {
  if (!t || typeof t.id !== 'string' || !CAMPAIGN_ID.test(t.id)) return undefined;
  return { id: t.id, gig: Number.isInteger(t.gig) && t.gig >= 1 && t.gig <= 8 ? t.gig : undefined };
}

function cleanScore(body) {
  const { key, info, rec } = body ?? {};
  if (!str(key, 600) || !key || !info || !rec) return null;
  if (!str(info.title, 300) || !str(info.artist ?? '', 300) || !str(info.instrument, 20) || !str(info.difficulty, 20)) return null;
  if (!num(rec.score, 0, 1e9) || !num(rec.stars, 0, 7) || !RANKS.includes(rec.rank) || !num(rec.accuracy, 0, 1) || !num(rec.maxCombo, 0, 1e6)) return null;
  return {
    key,
    info: { title: info.title, artist: info.artist ?? '', instrument: info.instrument, difficulty: info.difficulty },
    rec: { score: Math.floor(rec.score), stars: Math.floor(rec.stars), rank: rec.rank, accuracy: rec.accuracy, maxCombo: Math.floor(rec.maxCombo), date: Date.now(), ...playStyle(rec), sections: cleanSections(rec.sections), analysis: cleanAnalysis(rec.analysis), timeline: cleanTimeline(rec.timeline), setlist: typeof rec.setlist === 'string' && SETLIST_KEY.test(rec.setlist) ? rec.setlist : undefined, feats: cleanFeats(rec.feats), campaign: typeof rec.campaign === 'string' && CAMPAIGN_ID.test(rec.campaign) ? rec.campaign : undefined, tour: cleanTourGuest(rec.tour), crowd: num(rec.feats?.crowd, 0, 1) ? rec.feats.crowd : 0, inputs: typeof rec.inputs === 'string' && /^[12][A-Za-z0-9+/=]{1,300000}$/.test(rec.inputs) ? rec.inputs : undefined, play: typeof rec.play === 'string' && PLAY_ID.test(rec.play) ? rec.play : undefined },
  };
}

/**
 * Wynik drużyny z kooperacji. Wysyła go jeden z graczy z profilem (token); pozostali gracze z profilem są
 * podani przez id (nick bierzemy z serwera), goście przez nick. Zwraca dane do zapisu albo null.
 */
const PREF_TEMPLATES = ['kb1', 'kb2', 'pad1', 'pad2', 'guitar', 'custom'];
const PREF_ACTIONS = ['fret0', 'fret1', 'fret2', 'fret3', 'fret4', 'strumUp', 'strumDown', 'ultra', 'whammy', 'pause'];
const shortStr = (v, n) => (typeof v === 'string' ? v.slice(0, n) : null);

/**
 * Ustawienia gracza z gry: tylko znane pola i rozsądne rozmiary (gra i tak sprawdza je przy wczytaniu).
 * Kalibracja jest osobno dla każdego urządzenia (id urządzenia z przeglądarki → ms).
 */
export function cleanPrefs(body) {
  if (!body || typeof body !== 'object') return null;
  const out = {};
  if (Array.isArray(body.controlProfiles)) {
    out.controlProfiles = body.controlProfiles.slice(0, 8).flatMap((p) => {
      if (!p || typeof p !== 'object' || typeof p.id !== 'string') return [];
      const map = (src, kind) => {
        const m = {};
        for (const a of PREF_ACTIONS) {
          const list = Array.isArray(src?.[a]) ? src[a] : [];
          m[a] = list
            .filter((c) => (kind === 'kb' ? typeof c === 'string' && c.length <= 40 : Number.isInteger(c) && c >= 0 && c < 1000))
            .slice(0, 8);
        }
        return m;
      };
      return [
        {
          id: p.id.slice(0, 40),
          template: PREF_TEMPLATES.includes(p.template) ? p.template : 'custom',
          name: shortStr(p.name, 24),
          gamepadMode: p.gamepadMode !== false,
          ...(p.rumble === false ? { rumble: false } : {}),
          ...(typeof p.tilt === 'number' && p.tilt > 0.2 && p.tilt < 1 ? { tilt: p.tilt } : {}),
          bindings: { keyboard: map(p.bindings?.keyboard, 'kb'), gamepad: map(p.bindings?.gamepad, 'pad') },
          ...(Number.isInteger(p.defaults) && p.defaults > 0 && p.defaults < 100 ? { defaults: p.defaults } : {}),
        },
      ];
    });
  }
  if (typeof body.noteSpeed === 'number' && body.noteSpeed >= 0.5 && body.noteSpeed <= 5) out.noteSpeed = body.noteSpeed;
  if (['underground', 'black', 'house', 'clubLive', 'clubEmpty', 'club', 'stage', 'dark'].includes(body.background)) out.background = body.background;
  if (typeof body.highwayScale === 'number' && body.highwayScale >= 0.5 && body.highwayScale <= 1) out.highwayScale = body.highwayScale;
  if (typeof body.trackAngle === 'number' && body.trackAngle >= 10 && body.trackAngle <= 60) out.trackAngle = body.trackAngle;
  if (typeof body.trackLength === 'number' && body.trackLength >= 0.3 && body.trackLength <= 2) out.trackLength = body.trackLength;
  if (typeof body.lastPart?.instrument === 'string' && typeof body.lastPart.difficulty === 'string')
    out.lastPart = { instrument: body.lastPart.instrument.slice(0, 20), difficulty: body.lastPart.difficulty.slice(0, 20) };
  if (body.rules === 'classic' || body.rules === 'simple') out.rules = body.rules;
  if (body.rulesSeen === true) out.rulesSeen = true;
  if (body.goals === false) out.goals = false;
  if (body.band && str(body.band.name, 24) && body.band.name.trim()) out.band = { name: body.band.name.trim(), logo: num(body.band.logo, 0, 7) ? Math.floor(body.band.logo) : 0, color: num(body.band.color, 0, 5) ? Math.floor(body.band.color) : 0 };
  // Szkoła gitary: zaliczone tempa lekcji (suma 1, 2, 4).
  if (body.lessons && typeof body.lessons === 'object') out.lessons = Object.fromEntries(Object.entries(body.lessons).filter(([k, v]) => /^[a-z]{1,12}$/.test(k) && Number.isInteger(v) && v > 0 && v < 8).slice(0, 40));
  if (typeof body.colorblind === 'boolean') out.colorblind = body.colorblind;
  if (typeof body.autoUltra === 'boolean') out.autoUltra = body.autoUltra;
  if (typeof body.missMute === 'boolean') out.missMute = body.missMute;
  if (typeof body.missSound === 'boolean') out.missSound = body.missSound;
  if (body.missMuteV === 2) out.missMuteV = 2;
  if (typeof body.failOn === 'boolean') out.failOn = body.failOn;
  if (typeof body.mirror === 'boolean') out.mirror = body.mirror;
  if (typeof body.ghost === 'string' && body.ghost.length <= 160 && /^(none|mine|top|nick:.+)$/s.test(body.ghost)) out.ghost = body.ghost;
  if (body.mods && typeof body.mods === 'object') {
    const m = {};
    for (const f of ['precision', 'sudden', 'allStrum', 'allHopo', 'allTap', 'openGreen']) if (body.mods[f] === true) m[f] = true;
    if (TEMPO_PCT.some((p) => p / 100 === body.mods.tempo)) m.tempo = body.mods.tempo;
    out.mods = m;
  }
  if (body.highwayScaleV === 1) out.highwayScaleV = 1;
  if (typeof body.lastControls === 'string') out.lastControls = body.lastControls.slice(0, 40);
  if (typeof body.songSort === 'string' && /^[a-z]{1,20}$/i.test(body.songSort)) out.songSort = body.songSort;
  if (typeof body.lastSong === 'string' && body.lastSong.length <= 600) out.lastSong = body.lastSong;
  if (Array.isArray(body.favorites)) out.favorites = body.favorites.filter((f) => typeof f === 'string' && f.length > 0 && f.length <= 600).slice(0, 5000);
  // Zestawy sprzętu (0.4.13): do 12, nazwa do 24 znaków, kalibracje ±300 ms.
  if (Array.isArray(body.calibSets)) {
    const ms = (v) => (Number.isFinite(v) ? Math.max(-300, Math.min(300, Math.round(v))) : 0);
    out.calibSets = [];
    for (const c of body.calibSets.slice(0, 12)) {
      if (!c || typeof c.id !== 'string' || !/^[a-z0-9-]{1,40}$/i.test(c.id) || out.calibSets.some((x) => x.id === c.id)) continue;
      out.calibSets.push({ id: c.id, name: shortStr(String(c.name ?? ''), 24) || '?', audio: ms(c.audio), video: ms(c.video) });
    }
  }
  if (body.calibActive && typeof body.calibActive === 'object') {
    out.calibActive = {};
    for (const [dev, id] of Object.entries(body.calibActive).slice(0, 40)) {
      if (/^[a-z0-9-]{4,40}$/i.test(dev) && typeof id === 'string' && /^[a-z0-9-]{1,40}$/i.test(id)) out.calibActive[dev] = id;
    }
  }
  if (body.calibration && typeof body.calibration === 'object') {
    out.calibration = {};
    for (const [dev, ms] of Object.entries(body.calibration).slice(0, 20)) {
      if (/^[a-z0-9-]{4,40}$/i.test(dev) && Number.isFinite(ms)) out.calibration[dev] = Math.max(-1000, Math.min(1000, Math.round(ms)));
    }
  }
  return out;
}

function cleanTeam(store, body, sender) {
  const { key, info, rec } = body ?? {};
  if (!str(key, 600) || !key || !info || !rec || !Array.isArray(rec.players)) return null;
  if (!str(info.title, 300) || !str(info.artist ?? '', 300)) return null;
  if (!num(rec.score, 0, 4e9) || !num(rec.stars, 0, 7) || rec.players.length < 2 || rec.players.length > 4) return null;
  const players = [];
  for (const p of rec.players) {
    if (!p || !str(p.instrument, 20) || !str(p.difficulty, 20)) return null;
    if (p.profileId) {
      const prof = store.byId(String(p.profileId));
      if (!prof) return null;
      players.push({ nick: prof.nick, profileId: prof.id, instrument: p.instrument, difficulty: p.difficulty, ...playStyle(p) });
    } else {
      const nick = String(p.nick ?? '').trim().slice(0, 16);
      if (!nick) return null;
      players.push({ nick, guest: true, instrument: p.instrument, difficulty: p.difficulty, ...playStyle(p) });
    }
  }
  if (!players.some((p) => p.profileId === sender.id)) return null;
  return {
    key,
    info: { title: info.title, artist: info.artist ?? '' },
    rec: { score: Math.floor(rec.score), stars: Math.floor(rec.stars), date: Date.now(), players },
  };
}

/** Ochrona przed zgadywaniem haseł: po 5 nieudanych próbach w 10 min blokada na minutę. */
class LoginGuard {
  constructor() {
    this.fails = new Map();
  }
  blocked(key) {
    const f = this.fails.get(key);
    return !!f && f.until > Date.now();
  }
  fail(key) {
    const now = Date.now();
    const f = this.fails.get(key);
    const rec = f && now - f.first < 600e3 ? f : { first: now, count: 0, until: 0 };
    rec.count++;
    if (rec.count >= 5) {
      rec.until = now + 60e3;
      rec.count = 0;
      rec.first = now;
    }
    this.fails.set(key, rec);
  }
  ok(key) {
    this.fails.delete(key);
  }
}

/**
 * Zdarzenia na żywo (autor 2026-12-10): ktoś się zalogował, ktoś zaczął grać utwór. Gra słucha przez
 * Server-Sent Events (`GET /api/live?c=<id klienta>`); własnych zdarzeń klient nie dostaje (po id klienta).
 */
class LiveHub {
  constructor() {
    this.clients = new Set();
    this.lastPlay = new Map(); // profil → czas ostatniego zgłoszenia gry (ms)
    this.timer = null;
    /** Kto teraz gra (autor 2026-12-11): profil → {nicks, title, artist, mode, part, difficulty, since, until}. */
    this.playing = new Map();
  }
  /** Gracze w trakcie utworu; wpis bez zgłoszenia końca znika po długości utworu + zapas (karta zamknięta). */
  nowPlaying() {
    const now = Date.now();
    for (const [k, v] of this.playing) if (v.until < now) this.playing.delete(k);
    return [...this.playing.values()].sort((a, b) => b.since - a.since).map(({ until, ...v }) => v);
  }
  open(req, res, client) {
    if (this.clients.size >= 500) return sendJson(res, 503, { error: 'busy' });
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no', // Nginx przed serwerem nie może buforować strumienia
    });
    res.write('retry: 5000\n\n');
    const c = { res, client };
    this.clients.add(c);
    req.on('close', () => this.clients.delete(c));
    // Komentarz co 25 s: pośrednicy nie zamykają cichego połączenia.
    this.timer ??= setInterval(() => {
      for (const x of this.clients) x.res.write(': ping\n\n');
    }, 25e3);
    this.timer.unref?.();
  }
  /** Do jednej karty gry (pokoje na żywo). */
  sendTo(client, event) {
    const data = `data: ${JSON.stringify(event)}\n\n`;
    for (const x of this.clients) if (x.client === client) x.res.write(data);
  }
  online(client) {
    for (const x of this.clients) if (x.client === client) return true;
    return false;
  }
  send(event, from) {
    const data = `data: ${JSON.stringify(event)}\n\n`;
    for (const x of this.clients) if (!from || x.client !== from) x.res.write(data);
  }
  /** Najwyżej jedno zgłoszenie gry na profil co 3 s. */
  allowPlay(profileId) {
    const now = Date.now();
    if (now - (this.lastPlay.get(profileId) ?? 0) < 3000) return false;
    this.lastPlay.set(profileId, now);
    return true;
  }
}

const clientId = (v) => (typeof v === 'string' && /^[\w-]{8,64}$/.test(v) ? v : null);

function sendJson(res, status, body) {
  const data = Buffer.from(JSON.stringify(body));
  res.writeHead(status, { 'Content-Type': MIME['.json'], 'Content-Length': data.length, 'Cache-Control': 'no-store' });
  res.end(data);
}

/** Duża odpowiedź JSON skompresowana, gdy klient to przyjmuje (indeks biblioteki: setki opisów utworów). */
function sendJsonGz(req, res, body) {
  if (!/\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) return sendJson(res, 200, body);
  const data = gzipSync(Buffer.from(JSON.stringify(body)));
  res.writeHead(200, { 'Content-Type': MIME['.json'], 'Content-Encoding': 'gzip', 'Content-Length': data.length, 'Cache-Control': 'no-store', Vary: 'Accept-Encoding' });
  res.end(data);
}

/** Plik z obsługą nagłówka Range (gra czyta z .sng tylko wycinki). */
async function sendFile(req, res, file, cache) {
  let s;
  try {
    s = await stat(file);
    if (!s.isFile()) throw new Error('nie plik');
  } catch {
    return sendJson(res, 404, { error: 'not found' });
  }
  const headers = {
    'Content-Type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Last-Modified': s.mtime.toUTCString(),
    'Cache-Control': cache,
  };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (m && (m[1] || m[2])) {
    let start = m[1] ? Number(m[1]) : Math.max(0, s.size - Number(m[2]));
    let end = m[1] && m[2] ? Math.min(Number(m[2]), s.size - 1) : s.size - 1;
    if (start > end || start >= s.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${s.size}` });
      return res.end();
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${s.size}`, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') return res.end();
    return createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...headers, 'Content-Length': s.size });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}

/**
 * Uruchamia serwer.
 * @param {object} opts
 * @param {'home'|'local'} opts.mode  home = serwer domowy (Docker), local = aplikacja na jednym komputerze
 * @param {() => string|string[]|null} opts.songsDir  folder albo foldery z utworami (funkcja: w aplikacji gracz je zmienia)
 * @param {string} opts.distDir  zbudowana gra (dist/)
 * @param {number} [opts.port]  0 = dowolny wolny
 * @param {string} [opts.host]
 * @param {string} [opts.version]
 * @param {string} [opts.songsName]  nazwa folderu pokazywana w grze (domyślnie nazwa katalogu)
 * @param {string} [opts.dataDir]  folder na profile i wyniki (bez niego profile są wyłączone)
 * @param {string} [opts.adminPassword]  hasło administratora (serwer domowy: zmienna ADMIN_PASSWORD);
 *   w trybie local administrator ustawia hasło sam przy pierwszym wejściu do panelu
 * @param {import('./songCache.mjs').SongCache} [opts.relayCache]  aplikacja: utwory z serwera zapamiętane na dysku
 * @param {() => string|null} [opts.relayTo]  aplikacja: adres serwera gry, któremu podajemy wszystkie /api/…
 */
export function startServer(opts) {
  const { mode, distDir, port = 8080, host = '0.0.0.0', version = '0.0.0', songsName, dataDir, adminPassword, singerLookup = false, relayTo, relayCache } = opts;
  const store = dataDir ? new Store(dataDir) : null;
  const singers = store ? new Singers(store, { version, enabled: singerLookup }) : null;
  const playerTools = () => ({ songs: mode !== 'home' || store?.meta('playerSongs') === '1', rescan: mode !== 'home' || store?.meta('playerRescan') === '1' });
  const songFolders = () => songRoots(opts.songsDir());
  const artists = () => store.songIndex().map((s) => s.meta?.artist).filter((a) => typeof a === 'string' && a);
  const log = store ? new ActivityLog(store.db) : null;
  const guard = new LoginGuard();
  const live = new LiveHub();
  const rooms = new Rooms((client, event) => live.sendTo(client, event), (client) => live.online(client));
  const adminTokens = new Map(); // token → wygasa (ms)
  /** off = brak panelu, env = hasło ze zmiennej, setup = trzeba ustawić (local), ready = ustawione (local). */
  const adminState = () => (!store ? 'off' : mode === 'home' ? (adminPassword ? 'env' : 'off') : store.admin ? 'ready' : 'setup');
  const isAdmin = (req) => {
    // Okładki w /admin to zwykłe <img>, które nie wyślą nagłówka: tylko ta trasa przyjmuje token w adresie (autor 2026-12-11).
    const t = bearer(req) || (req.url.startsWith('/api/admin/songs/art?') ? new URL(req.url, 'http://x').searchParams.get('k') : null);
    const exp = t && adminTokens.get(t);
    if (exp && exp > Date.now()) return true;
    if (t) adminTokens.delete(t);
    return false;
  };

  const hiddenSet = () => store.db.prepare('SELECT path FROM hidden_songs').all().map((r) => r.path);

  /** API profili, wyników i administratora; zwraca false, gdy adres nie pasuje. */
  async function api(req, res, path, method) {
    if (!store) return false;
    const ip = req.socket.remoteAddress ?? '';
    // Listy wszystkich profili nie podajemy (decyzja autora): logowanie przez wpisanie nicku, listę widzi administrator.
    if (path === '/api/profiles' && method === 'POST') {
      const { nick, password, client } = await readJson(req);
      const p = await store.createProfile(nick, password);
      live.send({ type: 'login', nick: p.nick, created: true }, clientId(client));
      log.add({ type: 'created', nick: p.nick });
      return sendJson(res, 200, { token: await store.newSession(p.id), profile: store.publicProfile(p) });
    }
    if (path === '/api/login' && method === 'POST') {
      const { nick, password, client, site } = await readJson(req);
      const key = `${ip}|${String(nick ?? '').toLowerCase()}`;
      if (guard.blocked(key)) return sendJson(res, 429, { error: 'blocked' });
      const p = str(nick, 64) ? store.byNick(nick) : null;
      if (!p || !(await checkPassword(password, p))) {
        guard.fail(key);
        log.add({ type: 'loginFail', nick: p?.nick ?? String(nick ?? '').slice(0, 32) });
        return sendJson(res, 401, { error: 'login' });
      }
      guard.ok(key);
      // Logowanie na /stats (0.4.45) nie jest wejściem do gry: bez dymka w grach, osobny wpis w dzienniku.
      if (site === 'stats') log.add({ type: 'statsLogin', nick: p.nick });
      else {
        live.send({ type: 'login', nick: p.nick }, clientId(client));
        log.add({ type: 'login', nick: p.nick });
      }
      return sendJson(res, 200, { token: await store.newSession(p.id), profile: store.publicProfile(p) });
    }
    if (path === '/api/logout' && method === 'POST') {
      const t = bearer(req);
      const who = t ? store.session(t) : null;
      if (who) log.add({ type: 'logout', nick: who.nick });
      if (t) await store.endSession(t);
      return sendJson(res, 200, { ok: true });
    }
    if (path === '/api/live' && method === 'GET') {
      const client = clientId(new URL(req.url, 'http://x').searchParams.get('c'));
      live.open(req, res, client);
      if (client) rooms.opened(client);
      return true;
    }
    // Pokoje do grania na żywo (0.6.23): tylko zalogowani gracze.
    if (path === '/api/rooms' && method === 'GET') {
      if (!store.session(bearer(req))) return sendJson(res, 401, { error: 'session' });
      return sendJson(res, 200, { rooms: rooms.list() });
    }
    if (path === '/api/room' && method === 'POST') {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      const b = await readJson(req);
      const client = clientId(b?.client);
      if (!client) return sendJson(res, 400, { error: 'client' });
      const out = rooms.act(p, client, b);
      return sendJson(res, out.error ? 409 : 200, out);
    }
    if (path === '/api/live/play' && method === 'POST') {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      const b = await readJson(req);
      if (!str(b.title, 300) || !b.title || !str(b.artist ?? '', 300) || !['solo', 'versus', 'coop'].includes(b.mode)) return sendJson(res, 400, { error: 'live' });
      const others = Array.isArray(b.others) ? b.others.slice(0, 3).map((n) => String(n ?? '').trim().slice(0, 16)).filter(Boolean) : [];
      const lengthMs = Number.isFinite(b.lengthMs) && b.lengthMs > 0 ? Math.min(b.lengthMs, 3 * 3600e3) : 10 * 60e3;
      const pick = (v, list) => (list.includes(v) ? v : null);
      live.playing.set(p.id, {
        nicks: [p.nick, ...others],
        title: b.title,
        artist: b.artist ?? '',
        mode: b.mode,
        part: pick(b.part, ['guitar', 'bass', 'rhythm', 'coop', 'keys']),
        difficulty: pick(b.difficulty, ['easy', 'medium', 'hard', 'expert']),
        since: Date.now(),
        until: Date.now() + lengthMs * 1.5 + 60e3,
      });
      live.send({ type: 'playing' });
      if (live.allowPlay(p.id)) {
        const ev = { type: 'play', nicks: [p.nick, ...others], title: b.title, artist: b.artist ?? '', mode: b.mode };
        live.send(ev, clientId(b.client));
        log.add(ev);
      }
      return sendJson(res, 200, { ok: true });
    }
    // Koniec gry (wyniki, wyjście do menu, zamknięta karta przez sendBeacon: token w treści, bo beacon nie ma nagłówków).
    if (path === '/api/live/stop' && method === 'POST') {
      const b = await readJson(req).catch(() => ({}));
      const p = store.session(bearer(req) || (typeof b.token === 'string' ? b.token : ''));
      if (!p) return sendJson(res, 401, { error: 'session' });
      if (live.playing.delete(p.id)) live.send({ type: 'playing' });
      return sendJson(res, 200, { ok: true });
    }
    // Czas gry (0.4.55): podejście z sekundami grania; token także w treści, bo przy zamykaniu karty idzie `sendBeacon`.
    if (path === '/api/playtime' && method === 'POST') {
      const b = await readJson(req);
      const p = store.session(bearer(req) || (typeof b?.token === 'string' ? b.token : ''));
      if (!p) return sendJson(res, 401, { error: 'session' });
      const s = cleanPlaySession(b);
      if (!s) return sendJson(res, 400, { error: 'playtime' });
      const closed = store.savePlaySession(p.id, s);
      if (closed === null) return sendJson(res, 403, { error: 'playtime' });
      // Ukończony utwór ma już wynik; w dzienniku przegrane, przerwane i ćwiczenia (bez przypadkowych wejść).
      if (closed && s.sec >= 5 && (s.kind === 'practice' || s.outcome !== 'finished'))
        log.add({ type: 'playEnd', nick: p.nick, what: s.kind === 'practice' ? 'practice' : s.outcome, title: s.title, artist: s.artist, count: s.sec });
      return sendJson(res, 200, closed && s.outcome !== 'finished' ? { progress: store.progress(p.id) } : { ok: true });
    }
    // Zgubione klatki po utworze (0.6.10): do szukania przyczyn spadków płynności. Tylko liczby z gry, 200 ostatnich raportów.
    if (path === '/api/frames' && method === 'POST') {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      const r = (await readJson(req))?.report;
      const text = r && typeof r === 'object' && r.v === 1 && (r.kind === 'song' || r.kind === 'test') && Array.isArray(r.list) && r.list.length <= 60 ? JSON.stringify(r) : '';
      if (!text || text.length > 32_000) return sendJson(res, 400, { error: 'frames' });
      store.saveFrames(p.id, text);
      return sendJson(res, 200, { ok: true });
    }
    // Problemy w bibliotece utworów (autor 2026-12-10): gra skanuje pliki serwera i zgłasza te, których nie da się
    // grać; nowe trafiają do dziennika administratora. Tylko zalogowany profil i tylko pliki, które są w folderze.
    if (path === '/api/library/problems' && method === 'POST') {
      const p = store.session(bearer(req)) ?? (isAdmin(req) && { nick: 'admin' });
      if (!p) return sendJson(res, 401, { error: 'session' });
      const b = await readJson(req);
      const roots = songFolders();
      const list = Array.isArray(b.problems) ? b.problems.slice(0, 50) : [];
      let logged = 0;
      for (const it of list) {
        const rel = String(it?.path ?? '').split('::')[0]; // utwór w ZIP-ie: sam plik ZIP
        const msg = String(it?.message ?? '').trim().slice(0, 300);
        const file = rel && rel.length <= 600 ? songFile(roots, rel) : null;
        if (!file || !msg || !existsSync(file)) continue;
        if (store.noteLibraryIssue(rel, msg)) {
          log.add({ type: 'library', path: rel, message: msg, nick: p.nick });
          logged++;
        }
      }
      return sendJson(res, 200, { logged });
    }
    // Wspólny indeks biblioteki (autor 2026-12-11): gra po skanie zapisuje opisy utworów, kolejne urządzenia biorą je
    // stąd zamiast czytać charty z każdego pliku. Zapis tylko z zalogowanym profilem i tylko dla plików z folderu.
    if (path === '/api/library/index' && method === 'PUT') {
      const p = store.session(bearer(req)) ?? isAdmin(req);
      if (!p) return sendJson(res, 401, { error: 'session' });
      const b = await readJson(req, 8 * 1024 * 1024);
      const roots = songFolders();
      if (!roots.length || !Array.isArray(b.songs)) return sendJson(res, 400, { error: 'index' });
      const ok = [];
      for (const s of b.songs.slice(0, 500)) {
        // Utwór z ZIP-a ma klucz `plik.zip::folder`: sprawdzamy sam plik ZIP (od 0.3.30).
        if (!s || typeof s !== 'object' || typeof s.key !== 'string' || s.key.length > 600) continue;
        if (!Number.isFinite(s.mtime) || !Number.isInteger(s.v) || typeof s.meta !== 'object' || !Array.isArray(s.parts) || !Array.isArray(s.audio)) continue;
        if (JSON.stringify(s).length > 64 * 1024) continue;
        const file = songFile(roots, s.key.split('::')[0]);
        if (file && existsSync(file)) ok.push(s);
      }
      store.putSongIndex(ok);
      // Przy okazji wpisy plików, których już nie ma.
      store.dropSongIndex(store.songIndex().map((s) => s.key).filter((k) => { const f = songFile(roots, k.split('::')[0]); return !f || !existsSync(f); }));
      singers.fill(artists());
      return sendJson(res, 200, { saved: ok.length });
    }
    // Kto śpiewa u wykonawcy (autor 2026-12-23). Do sieci pyta tylko o wykonawców z biblioteki albo dla zalogowanego gracza.
    if (path === '/api/singer' && method === 'GET') {
      const q = new URL(req.url, 'http://x').searchParams;
      const artist = (q.get('artist') ?? '').slice(0, 200), year = Number(/\d{4}/.exec(q.get('year') ?? '')?.[0]) || undefined;
      let rec = singers.cached(artist);
      if (!rec && (mode === 'local' || store.session(bearer(req)) || artists().includes(artist))) {
        let timer;
        rec = await Promise.race([singers.ask(artist), new Promise((ok) => { timer = setTimeout(ok, 12000, null); })]);
        clearTimeout(timer);
      }
      return sendJson(res, 200, { known: !!rec, ...singerRole(rec, year) });
    }
    if (path === '/api/me' && method === 'GET') {
      const p = store.session(bearer(req));
      return p
        ? sendJson(res, 200, { profile: store.publicProfile(p), scores: store.tableOf(p.id), prefs: store.prefs(p.id), progress: store.progress(p.id), look: store.look(p.id), ultcoins: store.ultcoins(p.id), shop: store.shop(p.id) })
        : sendJson(res, 401, { error: 'session' });
    }
    // Sklep (0.4.70): zakup, zakładanie, publiczne kolory nicków i tytuły.
    if (path === '/api/looks' && method === 'GET') return sendJson(res, 200, { looks: store.nickLooks() });
    if (path === '/api/shop' && method === 'GET') {
      const p = store.session(bearer(req));
      return p ? sendJson(res, 200, { shop: store.shop(p.id), ultcoins: store.ultcoins(p.id) }) : sendJson(res, 401, { error: 'session' });
    }
    if (path === '/api/shop/fav' && method === 'PUT') {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      const { item, on } = await readJson(req);
      return store.favItem(p.id, String(item), on === true) ? sendJson(res, 200, { shop: store.shop(p.id), ultcoins: store.ultcoins(p.id) }) : sendJson(res, 400, { error: 'item' });
    }
    if ((path === '/api/shop/buy' && method === 'POST') || (path === '/api/shop/wear' && method === 'PUT')) {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      const { item, kind } = await readJson(req);
      let progress;
      if (path === '/api/shop/buy') {
        const out = store.buyItem(p.id, String(item));
        if (out !== 'ok') return sendJson(res, out === 'missing' ? 404 : 409, { error: out });
        store.awardCampaigns(p.id);
        progress = store.progress(p.id);
        log.add({ type: 'shopBuy', nick: p.nick, name: String(item), uc: shopItem(item).price });
      } else if (!SHOP_KINDS.includes(kind) || !(item === null || typeof item === 'string') || !store.wearItem(p.id, kind, item)) return sendJson(res, 400, { error: 'item' });
      return sendJson(res, 200, { shop: store.shop(p.id), ultcoins: store.ultcoins(p.id), progress });
    }
    // Mój profil (0.4.45, /stats po zalogowaniu): wygląd, grafika, hasło, inne urządzenia.
    if (path.startsWith('/api/profile/')) {
      const t = bearer(req);
      const p = store.session(t);
      if (!p) return sendJson(res, 401, { error: 'session' });
      if (path === '/api/profile/look' && method === 'GET') return sendJson(res, 200, { profile: store.publicProfile(p), look: store.look(p.id), sessions: store.sessionCount(p.id), achievements: Object.keys(store.progress(p.id).achievements) });
      if (path === '/api/profile/look' && method === 'PUT') {
        const look = cleanLook(await readJson(req));
        if (!look) return sendJson(res, 400, { error: 'look' });
        store.setLook(p.id, look);
        log.add({ type: 'profileLook', nick: p.nick, what: 'text' });
        return sendJson(res, 200, { look: store.look(p.id) });
      }
      if (path === '/api/profile/avatar' && method === 'PUT') {
        const { data } = await readJson(req, AVATAR_MAX * 2);
        const buf = typeof data === 'string' ? Buffer.from(data.replace(/^data:[^,]*,/, ''), 'base64') : null;
        const type = buf && buf.length <= AVATAR_MAX ? imageType(buf) : null;
        if (!type) return sendJson(res, 400, { error: 'avatar' });
        store.setAvatar(p.id, buf, type);
        log.add({ type: 'profileLook', nick: p.nick, what: 'avatar' });
        return sendJson(res, 200, { look: store.look(p.id) });
      }
      if (path === '/api/profile/avatar' && method === 'DELETE') {
        store.setAvatar(p.id, null);
        log.add({ type: 'profileLook', nick: p.nick, what: 'avatarOff' });
        return sendJson(res, 200, { look: store.look(p.id) });
      }
      if (path === '/api/profile/password' && method === 'POST') {
        const { old, password } = await readJson(req);
        const key = `${ip}|${p.nick.toLowerCase()}`;
        if (guard.blocked(key)) return sendJson(res, 429, { error: 'blocked' });
        if (!(await checkPassword(old, p))) {
          guard.fail(key);
          return sendJson(res, 401, { error: 'login' });
        }
        guard.ok(key);
        await store.setPassword(p.id, password); // wylogowuje wszędzie, więc dajemy nową sesję temu urządzeniu
        log.add({ type: 'profilePassword', nick: p.nick });
        return sendJson(res, 200, { token: await store.newSession(p.id) });
      }
      if (path === '/api/profile/sessions' && method === 'DELETE') {
        const n = store.dropOtherSessions(p.id, t);
        log.add({ type: 'profileSessions', nick: p.nick, count: n });
        return sendJson(res, 200, { ended: n, sessions: store.sessionCount(p.id) });
      }
      return sendJson(res, 404, { error: 'missing' });
    }
    if (path === '/api/avatar' && method === 'GET') {
      const a = store.avatarOf((new URL(req.url, 'http://x').searchParams.get('nick') ?? '').slice(0, 40));
      if (!a) return sendJson(res, 404, { error: 'missing' });
      // Adres ma wersję (`v`), więc grafikę można trzymać długo; nowa grafika = nowy adres.
      res.writeHead(200, { 'Content-Type': a.type, 'Content-Length': a.data.length, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
      res.end(a.data);
      return true;
    }
    if (path === '/api/prefs' && method === 'PUT') {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      // Ustawienia z ulubionymi (do 5000 ścieżek utworów) bywają większe niż zwykłe zapytania.
      const prefs = cleanPrefs(await readJson(req, 1024 * 1024));
      if (!prefs) return sendJson(res, 400, { error: 'prefs' });
      // Clients before 0.5.9 omit the stage when saving unrelated preferences.
      if (!prefs.background) prefs.background = store.prefs(p.id)?.background ?? 'underground';
      store.setPrefs(p.id, prefs);
      return sendJson(res, 200, { ok: true });
    }
    if (path === '/api/scores' && method === 'POST') {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      const s = cleanScore(await readJson(req, 512 * 1024));
      if (!s) return sendJson(res, 400, { error: 'score' });
      const place = await store.addScore(p.id, s.key, s.info, s.rec);
      const paid = store.payScore(p.id, s.key, s.rec);
      const goals = store.payGoals(p.id, s.key, s.rec);
      if (paid || goals) store.awardCampaigns(p.id);
      return sendJson(res, 200, { place, paid, goals, ultcoins: store.ultcoins(p.id), progress: store.progress(p.id) });
    }
    // Słabe miejsca gracza: najgorsze sekcje i trafienia z ostatniego grania partii (do celów utworu).
    if (path === '/api/weak' && method === 'GET') {
      const p = store.session(bearer(req));
      return p ? sendJson(res, 200, store.weakSpots(p.id)) : sendJson(res, 401, { error: 'session' });
    }
    if (path === '/api/scores/board' && method === 'GET') {
      const key = new URL(req.url, 'http://x').searchParams.get('key') ?? '';
      return sendJson(res, 200, { board: store.board(key).map(({ profileId, ...r }) => r) });
    }
    // Setlisty (0.4.32): zapis przebiegu (token), tabela setlisty i rozegrane setlisty (publiczne jak tabele wyników).
    if (path === '/api/setlists/runs' && method === 'POST') {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      const r = cleanSetlistRun(await readJson(req));
      if (!r) return sendJson(res, 400, { error: 'setlist' });
      const place = store.addSetlistRun(p.id, r);
      log.add({ type: 'setlist', nick: p.nick, name: r.name, score: r.score, done: r.done, total: r.total });
      return sendJson(res, 200, { place, progress: store.progress(p.id) });
    }
    // Zapisane setlisty (0.4.33): moje (token), publiczne wszystkich, zapis i usuwanie swoich.
    if (path === '/api/setlists/saved' && method === 'GET') {
      const u = new URL(req.url, 'http://x');
      const q = (u.searchParams.get('q') ?? '').slice(0, 100);
      if (u.searchParams.get('mine') === '1') {
        const p = store.session(bearer(req));
        if (!p) return sendJson(res, 401, { error: 'session' });
        return sendJson(res, 200, { setlists: store.savedSetlists({ mine: p.id, q }) });
      }
      return sendJson(res, 200, { setlists: store.savedSetlists({ q }) });
    }
    if (path === '/api/setlists/saved' && method === 'POST') {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      const s = cleanSavedSetlist(await readJson(req));
      if (!s) return sendJson(res, 400, { error: 'setlist' });
      const id = store.saveSetlist(p.id, s);
      if (!id) return sendJson(res, 404, { error: 'missing' });
      return sendJson(res, 200, { id });
    }
    const delSet = path.match(/^\/api\/setlists\/saved\/([0-9a-f-]{36})$/);
    if (delSet && method === 'DELETE') {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      return sendJson(res, store.deleteSetlist(p.id, delSet[1]) ? 200 : 404, {});
    }
    if (path === '/api/setlists/board' && method === 'GET') {
      const key = new URL(req.url, 'http://x').searchParams.get('key') ?? '';
      return sendJson(res, 200, { runs: SETLIST_KEY.test(key) ? store.setlistBoard(key) : [] });
    }
    if (path === '/api/setlists' && method === 'GET') {
      const q = new URL(req.url, 'http://x').searchParams.get('q') ?? '';
      return sendJson(res, 200, { setlists: store.setlistsPlayed(q.slice(0, 100)) });
    }
    // Kampanie (0.4.52): tylko własne, z tokenem profilu.
    if (path === '/api/campaigns' || path.startsWith('/api/campaigns/')) {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      if (path === '/api/campaigns' && method === 'GET') return sendJson(res, 200, { campaigns: store.campaigns(p.id), ultcoins: store.ultcoins(p.id), tours: store.toursDone(p.id) });
      if (path === '/api/campaigns' && method === 'POST') {
        const c = cleanCampaign(await readJson(req));
        if (!c) return sendJson(res, 400, { error: 'campaign' });
        if (c.rule && !store.toursDone(p.id)) return sendJson(res, 400, { error: 'rule' });
        const id = store.createCampaign(p.id, c);
        log.add({ type: 'campaignStart', nick: p.nick, name: c.name, instrument: c.instrument, difficulty: c.difficulty, songs: c.stages.flat().length });
        return sendJson(res, 200, { id, campaign: store.campaign(p.id, id) });
      }
      const m = path.match(/^\/api\/campaigns\/([0-9a-f-]{36})(\/play|\/result|\/rivals|\/gig|\/stats)?$/);
      if (!m || !CAMPAIGN_ID.test(m[1])) return sendJson(res, 404, { error: 'not-found' });
      const id = m[1];
      const c = store.campaign(p.id, id);
      if (!c) return sendJson(res, 404, { error: 'missing' });
      if (!m[2] && method === 'GET') return sendJson(res, 200, { campaign: c, ultcoins: store.ultcoins(p.id) });
      if (m[2] === '/play' && method === 'POST') {
        const { songId } = await readJson(req);
        const gig = c.events.find((e) => e.type === 'gig' && e.state === 'accepted' && e.song.id === songId);
        const s = c.songs.find((x) => x.id === songId) ?? (gig && { ...gig.song, stage: Math.min(gig.stage, c.stages - 1) });
        if (!s) return sendJson(res, 404, { error: 'song' });
        log.add({ type: 'campaignPlay', nick: p.nick, name: c.name, stage: s.stage + 1, title: s.title, artist: s.artist });
        return sendJson(res, 200, { ok: true });
      }
      if (m[2] === '/stats' && method === 'GET') return sendJson(res, 200, { stats: store.campaignStats(p.id, id) });
      if (m[2] === '/rivals' && method === 'GET') return sendJson(res, 200, { rivals: store.rivals(p.id, c.instrument, c.difficulty, c.rules) });
      // Występ po etapie (0.4.63): `song` = propozycja (utwór wylosowała gra), `accept` = odpowiedź gracza.
      if (m[2] === '/gig' && method === 'POST') {
        const body = await readJson(req);
        if (!Number.isInteger(body.stage)) return sendJson(res, 400, { error: 'stage' });
        const song = body.song === undefined ? null : songRef(body.song);
        if (body.song !== undefined && !song) return sendJson(res, 400, { error: 'song' });
        if (!song && typeof body.accept !== 'boolean') return sendJson(res, 400, { error: 'gig' });
        const g = song
          ? store.offerGig(p.id, id, { stage: body.stage, song, table: body.table === 'strum' ? 'strum' : 'pad', lengthMs: num(body.lengthMs, 0, 3 * 3600e3) ? body.lengthMs : 0, more: body.more === true })
          : store.answerGig(p.id, id, body.stage, body.accept);
        if (!g || typeof g === 'string') return sendJson(res, g === 'song' ? 400 : 409, { error: g ?? 'missing' });
        if (!song) log.add({ type: 'campaignEvent', nick: p.nick, name: c.name, stage: g.stage, kind: g.kind, state: g.state, title: g.song.title, artist: g.song.artist, uc: 0 });
        return sendJson(res, 200, { campaign: store.campaign(p.id, id) });
      }
      if (m[2] === '/result' && method === 'POST') {
        const r = cleanCampaignResult(await readJson(req));
        if (!r) return sendJson(res, 400, { error: 'result' });
        const out = store.campaignResult(p.id, id, r);
        if (out === 'locked') return sendJson(res, 409, { error: 'locked' });
        if (!out) return sendJson(res, 404, { error: 'song' });
        if (out.gig && out.gig.state !== 'accepted' && !out.settled) log.add({ type: 'campaignEvent', nick: p.nick, name: c.name, stage: out.gig.stage, kind: out.gig.kind, state: out.gig.state, title: out.gig.song.title, artist: out.gig.song.artist, uc: out.paid });
        if (out.rival) {
          const s = c.songs.find((x) => x.id === r.songId);
          log.add({ type: 'campaignRival', nick: p.nick, name: c.name, stage: s.stage + 1, title: s.title, artist: s.artist, uc: out.rival });
        }
        if (out.cleared) log.add({ type: 'campaignStage', nick: p.nick, name: c.name, stage: out.cleared, grade: out.grade, sponsor: out.sponsor });
        if (out.finished) log.add({ type: 'campaignFinish', nick: p.nick, name: c.name, ultcoins: c.ultcoins + out.paid + out.rival });
        if (!r.failed || out.gig) store.awardCampaigns(p.id);
        return sendJson(res, 200, { ...out, campaign: store.campaign(p.id, id), ultcoins: store.ultcoins(p.id), ...(!r.failed || out.gig ? { progress: store.progress(p.id) } : {}) });
      }
      if (!m[2] && method === 'PATCH') {
        const body = await readJson(req);
        if (body.name !== undefined) {
          const name = campaignName(body.name);
          if (!name) return sendJson(res, 400, { error: 'name' });
          store.renameCampaign(p.id, id, name);
        }
        if (body.swap !== undefined) {
          const song = songRef(body.swap?.song);
          if (!song || !str(body.swap?.old, 600) || !store.swapCampaignSong(p.id, id, body.swap.old, song)) return sendJson(res, 400, { error: 'swap' });
        }
        if (body.reroll !== undefined) {
          const song = songRef(body.reroll?.song);
          if (!song || !str(body.reroll?.old, 600)) return sendJson(res, 400, { error: 'song' });
          const was = c.songs.find((x) => x.id === body.reroll.old);
          const out = store.rerollCampaignSong(p.id, id, body.reroll.old, song);
          if (out !== 'ok') return sendJson(res, out === 'song' ? 400 : 409, { error: out });
          log.add({ type: 'campaignReroll', nick: p.nick, name: c.name, stage: was.stage + 1, old: was.title, title: song.title, artist: song.artist });
        }
        if (body.road !== undefined) {
          const songs = Array.isArray(body.road?.songs) ? body.road.songs.slice(0, 5).map(songRef) : [];
          if (!Number.isInteger(body.road?.stage) || !['fest', 'calm'].includes(body.road.choice) || songs.some((s) => !s)) return sendJson(res, 400, { error: 'road' });
          const out = store.chooseRoad(p.id, id, { stage: body.road.stage, choice: body.road.choice, songs });
          if (out !== 'ok') return sendJson(res, out === 'song' ? 400 : 409, { error: out });
        }
        if (Number.isInteger(body.seen)) store.campaignStorySeen(p.id, id, body.seen);
        return sendJson(res, 200, { campaign: store.campaign(p.id, id) });
      }
      if (!m[2] && method === 'DELETE') {
        store.deleteCampaign(p.id, id);
        log.add({ type: 'campaignDelete', nick: p.nick, name: c.name });
        return sendJson(res, 200, { ok: true });
      }
      return sendJson(res, 405, { error: 'method' });
    }
    // Rywale do pojedynku z duchem (0.4.27): publiczne jak tabele wyników.
    if (path === '/api/ghosts' && method === 'GET') {
      const key = new URL(req.url, 'http://x').searchParams.get('key') ?? '';
      return sendJson(res, 200, { ghosts: str(key, 600) && key ? store.ghosts(key) : [] });
    }
    // Powtórka wyniku (0.6.18): sam zapis naciśnięć, publiczny jak wynik.
    if (path === '/api/replay' && method === 'GET') {
      const q = new URL(req.url, 'http://x').searchParams;
      const key = q.get('key') ?? '', nick = q.get('nick') ?? '';
      const inputs = str(key, 600) && str(nick, 60) ? store.replayOf(key, nick, Number(q.get('date')) || 0) : null;
      return inputs ? sendJson(res, 200, { inputs }) : sendJson(res, 404, { error: 'missing' });
    }
    if (path === '/api/scores/all' && method === 'GET') return sendJson(res, 200, { parts: store.allBoards() });
    if (path === '/api/coop' && method === 'POST') {
      const p = store.session(bearer(req));
      if (!p) return sendJson(res, 401, { error: 'session' });
      const s = cleanTeam(store, await readJson(req), p);
      if (!s) return sendJson(res, 400, { error: 'score' });
      return sendJson(res, 200, { place: await store.addTeam(s.key, s.info, s.rec) });
    }
    if (path === '/api/coop/all' && method === 'GET') {
      const songs = store.coopAll().map((e) => ({ ...e, scores: e.scores.map((r) => ({ ...r, players: r.players.map(({ profileId, ...q }) => q) })) }));
      return sendJson(res, 200, { songs });
    }

    // Publiczne statystyki (strona /stats, autor 2026-12-10): tylko to, co i tak widać w grze.
    if (path === '/api/stats' && method === 'GET') return sendJson(res, 200, { ...publicStats(store), nowPlaying: live.nowPlaying() });
    // Wszystkie wyniki na /stats (autor 2026-12-16): jak w panelu administratora, ale bez id i bez usuwania.
    if (path === '/api/stats/player' && method === 'GET') {
      const page = playerPage(store, (new URL(req.url, 'http://x').searchParams.get('nick') ?? '').slice(0, 40));
      return page ? sendJson(res, 200, page) : sendJson(res, 404, { error: 'missing' });
    }
    // Kampanie na /stats (0.4.66): lista, ranking Ultcoinów i szczegóły jednej trasy.
    if (path === '/api/stats/campaigns' && method === 'GET') return sendJson(res, 200, { campaigns: store.publicCampaigns(), players: store.ultcoinRanking() });
    if (path === '/api/stats/campaign' && method === 'GET') {
      const qs = new URL(req.url, 'http://x').searchParams;
      const c = store.publicCampaign((qs.get('nick') ?? '').slice(0, 40), Number(qs.get('created')) || 0);
      return c ? sendJson(res, 200, c) : sendJson(res, 404, { error: 'missing' });
    }
    if (path === '/api/stats/scores' && method === 'GET') {
      const qs = new URL(req.url, 'http://x').searchParams;
      const size = Math.min(100, Math.max(10, Math.floor(Number(qs.get('size') ?? 25)) || 25));
      const page = scoreList(store.db, { page: Number(qs.get('page') ?? 0), q: (qs.get('q') ?? '').trim().slice(0, 100), size, sections: true, store });
      return sendJson(res, 200, { ...page, entries: page.entries.map(({ id: _id, deleted: _d, ...rest }) => rest) });
    }

    // --- Administrator ---
    if (path === '/api/admin/setup' && method === 'POST') {
      if (adminState() !== 'setup') return sendJson(res, 403, { error: 'admin' });
      const { password } = await readJson(req);
      if (String(password ?? '').length < MIN_PASSWORD) throw new UserError('password');
      store.admin = await hashPassword(String(password));
      log.add({ type: 'admin' });
      const t = randomBytes(32).toString('base64url');
      adminTokens.set(t, Date.now() + 12 * 3600e3);
      return sendJson(res, 200, { token: t });
    }
    if (path === '/api/admin/login' && method === 'POST') {
      const { password } = await readJson(req);
      const key = `${ip}|#admin`;
      if (guard.blocked(key)) return sendJson(res, 429, { error: 'blocked' });
      const state = adminState();
      const ok =
        state === 'env'
          ? typeof password === 'string' && password === adminPassword
          : state === 'ready'
            ? await checkPassword(password, store.admin)
            : false;
      if (!ok) {
        guard.fail(key);
        log.add({ type: 'adminFail' });
        return sendJson(res, 401, { error: 'login' });
      }
      guard.ok(key);
      log.add({ type: 'admin' });
      const t = randomBytes(32).toString('base64url');
      adminTokens.set(t, Date.now() + 12 * 3600e3);
      return sendJson(res, 200, { token: t });
    }
    if (path.startsWith('/api/admin/')) {
      if (!isAdmin(req)) return sendJson(res, 401, { error: 'admin' });
      if (path === '/api/admin/profiles' && method === 'GET') return sendJson(res, 200, { profiles: store.adminList() });
      const qs = new URL(req.url, 'http://x').searchParams;
      if (path === '/api/admin/log' && method === 'GET') {
        // Filtry (strona /admin): typy po przecinku, nick, tekst, zakres dat w ms.
        return sendJson(
          res,
          200,
          filteredLog(store.db, {
            page: Number(qs.get('page') ?? 0),
            types: (qs.get('types') ?? '').split(',').filter(Boolean),
            nick: (qs.get('nick') ?? '').trim().slice(0, 40),
            q: (qs.get('q') ?? '').trim().slice(0, 100),
            from: Number(qs.get('from') ?? 0) || 0,
            to: Number(qs.get('to') ?? 0) || 0,
          }),
        );
      }
      if (path === '/api/admin/stats' && method === 'GET') {
        const songs = (await listRoots(songFolders()).catch(() => [])).filter((f) => /\.(sng|zip|chart|mid)$/i.test(f.path)).length;
        const size = async (f) => (await stat(f).catch(() => null))?.size ?? 0;
        return sendJson(
          res,
          200,
          adminStats(store, {
            server: { version, mode, uptime: Math.round(process.uptime()), songs, dbBytes: (await size(store.file)) + (await size(`${store.file}-wal`)) },
          }),
        );
      }
      if (path === '/api/admin/scores' && method === 'GET') {
        return sendJson(res, 200, scoreList(store.db, { page: Number(qs.get('page') ?? 0), q: (qs.get('q') ?? '').trim().slice(0, 100) }));
      }
      const sm = /^\/api\/admin\/scores\/(\d+)$/.exec(path);
      if (sm && method === 'DELETE') {
        const r = store.db
          .prepare('SELECT s.score, p.nick, pt.title, pt.difficulty FROM scores s JOIN profiles p ON p.id = s.profile_id JOIN parts pt ON pt.profile_id = s.profile_id AND pt.key = s.key WHERE s.id = ?')
          .get(Number(sm[1]));
        if (!r) return sendJson(res, 404, { error: 'missing' });
        store.db.prepare('DELETE FROM scores WHERE id = ?').run(Number(sm[1]));
        log.add({ type: 'adminScore', nick: r.nick, title: r.title, score: r.score, difficulty: r.difficulty });
        return sendJson(res, 200, { ok: true });
      }
      // --- Biblioteka utworów (autor 2026-12-10): lista, ukrywanie, wgrywanie, kosz ---
      if (path === '/api/admin/songs' && method === 'GET') {
        const roots = songFolders(), dir = roots[0]?.dir;
        const hidden = hiddenSet();
        // Wbudowane w grę (0.4.51): zawsze na liście, tylko do ukrywania.
        const builtins = BUILTIN_SONGS.map(({ id: _id, ...b }) => ({ ...b, kind: 'builtin', builtin: true, size: 0, mtime: 0, hidden: hidden.includes(b.path), problem: null, plays: 0 }));
        if (!dir) return sendJson(res, 200, { folder: null, writable: false, songs: builtins, trash: [] });
        const issues = new Map();
        for (const i of store.db.prepare('SELECT path, message FROM library_issues').all()) issues.set(i.path, i.message);
        const plays = new Map();
        for (const r of store.db.prepare("SELECT json_extract(data, '$.title') AS title, json_extract(data, '$.artist') AS artist, COUNT(*) AS n FROM events WHERE json_extract(data, '$.type') = 'play' GROUP BY 1, 2").all()) {
          plays.set(`${String(r.title).toLowerCase()}|${String(r.artist ?? '').toLowerCase()}`, Number(r.n));
        }
        const songs = [];
        for (const root of roots) for (const own of groupEntries(await listSongFiles(root.dir))) {
          const m = await entryMeta(root.dir, own), e = { ...own, path: withPrefix(root, own.path) };
          const problem = [...issues].find(([p]) => p === e.path || p.startsWith(`${e.path}/`))?.[1] ?? null;
          songs.push({ ...e, ...m, hidden: hidden.includes(e.path), problem, plays: plays.get(`${m.title.toLowerCase()}|${m.artist.toLowerCase()}`) ?? 0 });
        }
        songs.sort((a, b) => a.artist.localeCompare(b.artist, 'pl') || a.title.localeCompare(b.title, 'pl'));
        for (const b of builtins) b.plays = plays.get(`${b.title.toLowerCase()}|${b.artist.toLowerCase()}`) ?? 0;
        songs.unshift(...builtins);
        const trash = store.db.prepare('SELECT name, path, t, size FROM song_trash ORDER BY t DESC').all();
        return sendJson(res, 200, { folder: songsName || basename(resolve(dir)), writable: await writable(dir), songs, trash });
      }
      // Okładka utworu do listy w /admin (autor 2026-12-11).
      if (path === '/api/admin/songs/art' && method === 'GET') {
        const rel = qs.get('path') ?? '';
        const at = rel && rel.length <= 1000 ? rootOf(songFolders(), rel) : null;
        if (!at) return sendJson(res, 404, { error: 'not-found' });
        const e = groupEntries(await listSongFiles(at.root.dir)).find((x) => x.path === at.rel);
        const art = e ? await entryArt(at.root.dir, e).catch(() => null) : null;
        if (!art) return sendJson(res, 404, { error: 'not-found' });
        res.writeHead(200, { 'Content-Type': art.type, 'Content-Length': art.data.length, 'Cache-Control': 'private, max-age=3600' });
        return res.end(art.data);
      }
      if (path === '/api/admin/songs/hide' && method === 'POST') {
        const { path: rel, hidden } = await readJson(req);
        if (typeof rel !== 'string' || !rel || rel.length > 1000) return sendJson(res, 400, { error: 'path' });
        if (rel.startsWith('builtin:') && !BUILTIN_SONGS.some((b) => b.path === rel)) return sendJson(res, 400, { error: 'path' });
        if (hidden) store.db.prepare('INSERT OR REPLACE INTO hidden_songs (path, t) VALUES (?, ?)').run(rel, Date.now());
        else store.db.prepare('DELETE FROM hidden_songs WHERE path = ?').run(rel);
        log.add({ type: hidden ? 'adminSongHide' : 'adminSongShow', path: rel });
        return sendJson(res, 200, { ok: true });
      }
      if (path === '/api/admin/songs/upload' && method === 'POST') {
        const dir = songFolders()[0]?.dir;
        if (!dir || !(await writable(dir))) return sendJson(res, 403, { error: 'readonly' });
        const rel = qs.get('path') ?? '';
        const offset = Number(qs.get('offset'));
        const total = Number(qs.get('total'));
        if (!Number.isInteger(offset) || offset < 0) return sendJson(res, 400, { error: 'offset' });
        const chunk = await readRaw(req, 16 * 1024 * 1024);
        try {
          const r = await uploadChunk(dir, rel, offset, total, chunk);
          if (r.done) log.add({ type: 'adminUpload', path: rel, size: total });
          return sendJson(res, r.mismatch ? 409 : 200, r);
        } catch (e) {
          return sendJson(res, e.code === 'exists' ? 409 : 400, { error: e.code ?? 'upload' });
        }
      }
      const trashSong = async (dir, own, rel) => {
        const size = await sizeOf(join(dir, own));
        const name = await moveToTrash(dir, own);
        store.db.prepare('INSERT INTO song_trash (name, path, t, size) VALUES (?, ?, ?, ?)').run(name, rel, Date.now(), size);
        store.db.prepare('DELETE FROM hidden_songs WHERE path = ?').run(rel);
        store.db.prepare('DELETE FROM library_issues WHERE path = ?').run(rel);
        log.add({ type: 'adminSongDelete', path: rel });
      };
      if (path === '/api/admin/songs/delete' && method === 'POST') {
        const { path: rel } = await readJson(req);
        const at = rootOf(songFolders(), rel ?? ''), dir = at?.root.dir;
        if (!dir || !(await writable(dir))) return sendJson(res, 403, { error: 'readonly' });
        try {
          await trashSong(dir, at.rel, String(rel));
          return sendJson(res, 200, { ok: true });
        } catch (e) {
          return sendJson(res, e.code === 'missing' ? 404 : 400, { error: e.code ?? 'delete' });
        }
      }
      if (path === '/api/admin/songs/restore' && method === 'POST') {
        const { name } = await readJson(req);
        const row = store.db.prepare('SELECT * FROM song_trash WHERE name = ?').get(String(name ?? ''));
        if (!row) return sendJson(res, 404, { error: 'missing' });
        const at = rootOf(songFolders(), row.path), dir = at?.root.dir;
        if (!dir || !(await writable(dir))) return sendJson(res, 403, { error: 'readonly' });
        try {
          await restoreFromTrash(dir, row.name, at.rel);
          store.db.prepare('DELETE FROM song_trash WHERE name = ?').run(row.name);
          log.add({ type: 'adminSongRestore', path: row.path });
          return sendJson(res, 200, { ok: true });
        } catch (e) {
          return sendJson(res, e.code === 'exists' ? 409 : 404, { error: e.code ?? 'restore' });
        }
      }
      if (path === '/api/admin/songs/trash' && method === 'DELETE') {
        const dirs = songFolders().map((r) => r.dir);
        if (!dirs.length || !(await writable(dirs[0]))) return sendJson(res, 403, { error: 'readonly' });
        const name = qs.get('name');
        const n = name ? 1 : Number(store.db.prepare('SELECT COUNT(*) AS n FROM song_trash').get().n);
        for (const dir of dirs) await emptyTrash(dir, name);
        if (name) store.db.prepare('DELETE FROM song_trash WHERE name = ?').run(name);
        else store.db.prepare('DELETE FROM song_trash').run();
        log.add({ type: 'adminTrash', count: n });
        return sendJson(res, 200, { ok: true });
      }
      // Naprawa zgłoszonych plików (autor 2026-12-25): zmiana rozszerzenia albo kosz, z którego można wrócić.
      if (path === '/api/admin/library/fix' && method === 'POST') {
        const { paths } = await readJson(req);
        const known = store.db.prepare('SELECT 1 FROM library_issues WHERE path = ?');
        let fixed = 0, failed = 0;
        for (const rel of Array.isArray(paths) ? paths.slice(0, 500).map(String) : []) {
          const at = known.get(rel) && rootOf(songFolders(), rel);
          if (!at || !(await writable(at.root.dir))) {
            failed++;
            continue;
          }
          try {
            const { fix } = await issueFix(join(at.root.dir, at.rel));
            if (fix === 'zip') log.add({ type: 'adminSongFix', path: withPrefix(at.root, await renameToZip(at.root.dir, at.rel)) });
            else if (fix === 'trash') await trashSong(at.root.dir, at.rel, rel);
            store.db.prepare('DELETE FROM library_issues WHERE path = ?').run(rel);
            fixed++;
          } catch {
            failed++;
          }
        }
        return sendJson(res, 200, { fixed, failed });
      }
      if (path === '/api/admin/library' && method === 'GET') {
        const issues = [], roots = songFolders(), can = new Map();
        for (const r of roots) can.set(r.dir, await writable(r.dir));
        for (const i of store.db.prepare('SELECT path, message, first FROM library_issues ORDER BY first DESC').all()) {
          const at = rootOf(roots, i.path);
          const { fix, what } = at ? await issueFix(join(at.root.dir, at.rel)).catch(() => ({ fix: null, what: null })) : { fix: null, what: null };
          // Plik usunięty ręcznie: problemu już nie ma. Odłączonego dysku to nie dotyczy.
          if (fix === 'gone' && existsSync(at.root.dir)) store.db.prepare('DELETE FROM library_issues WHERE path = ?').run(i.path);
          else issues.push({ ...i, fix: fix === 'gone' || !can.get(at?.root.dir) ? null : fix, what });
        }
        return sendJson(res, 200, {
          issues,
          singers: { on: singers.enabled, allowed: singers.allowed, known: singers.count, ...singers.report(artists()) },
          players: playerTools(),
        });
      }
      // Co gracze mogą w wyborze utworu na serwerze domowym (autor 2026-12-23).
      if (path === '/api/admin/players' && method === 'PUT') {
        const b = await readJson(req);
        if (typeof b.songs === 'boolean') store.meta('playerSongs', b.songs ? '1' : '0');
        if (typeof b.rescan === 'boolean') store.meta('playerRescan', b.rescan ? '1' : '0');
        return sendJson(res, 200, playerTools());
      }
      if (path === '/api/admin/singers' && method === 'PUT') {
        singers.enabled = (await readJson(req)).on === true;
        singers.fill(artists());
        return sendJson(res, 200, { on: singers.enabled });
      }
      if (path === '/api/admin/singers' && method === 'POST') {
        singers.again(artists());
        return sendJson(res, 200, singers.report(artists()));
      }
      if (path === '/api/admin/library' && method === 'DELETE') {
        // Wyczyszczone problemy gra zgłosi ponownie przy następnym skanie, jeśli pliki dalej są złe.
        store.db.prepare('DELETE FROM library_issues').run();
        return sendJson(res, 200, { ok: true });
      }
      if (path === '/api/admin/backup' && method === 'GET') {
        const d = new Date();
        const p2 = (n) => String(n).padStart(2, '0');
        const stamp = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
        const file = join(tmpdir(), `ultrahero-${stamp}-${randomBytes(4).toString('hex')}.db`);
        store.backupTo(file);
        log.add({ type: 'adminBackup' });
        const s = await stat(file);
        res.writeHead(200, {
          'Content-Type': 'application/vnd.sqlite3',
          'Content-Length': s.size,
          'Content-Disposition': `attachment; filename="ultrahero-${stamp}.db"`,
          'Cache-Control': 'no-store',
        });
        const stream = createReadStream(file);
        stream.pipe(res);
        stream.on('close', () => void rm(file, { force: true }));
        return;
      }
      if (path === '/api/admin/profiles' && method === 'POST') {
        const { nick, password } = await readJson(req);
        const p = await store.createProfile(nick, password);
        log.add({ type: 'adminCreate', nick: p.nick });
        return sendJson(res, 200, { profile: store.publicProfile(p) });
      }
      const m = /^\/api\/admin\/profiles\/([\w-]+)(\/password|\/prefs|\/sessions|\/avatar|\/bio)?$/.exec(path);
      // Porządek na profilach (0.4.45): administrator usuwa grafikę albo opis gracza.
      if (m && (m[2] === '/avatar' || m[2] === '/bio') && method === 'DELETE') {
        const p = store.byId(m[1]);
        if (!p) return sendJson(res, 404, { error: 'missing' });
        if (m[2] === '/avatar') store.setAvatar(p.id, null);
        else store.setLook(p.id, { ...store.look(p.id), bio: '' });
        log.add({ type: 'adminLook', nick: p.nick, what: m[2].slice(1) });
        return sendJson(res, 200, { ok: true });
      }
      if (m && !m[2] && method === 'GET') {
        const d = profileDetail(store, m[1]);
        return d ? sendJson(res, 200, d) : sendJson(res, 404, { error: 'missing' });
      }
      if (m && (m[2] === '/prefs' || m[2] === '/sessions') && method === 'DELETE') {
        const p = store.byId(m[1]);
        if (!p) return sendJson(res, 404, { error: 'missing' });
        if (m[2] === '/prefs') store.db.prepare('DELETE FROM player_prefs WHERE profile_id = ?').run(p.id);
        else store.dropSessions(p.id);
        log.add({ type: m[2] === '/prefs' ? 'adminPrefs' : 'adminSessions', nick: p.nick });
        return sendJson(res, 200, { ok: true });
      }
      if (m && !m[2] && method === 'DELETE') {
        const nick = store.byId(m[1])?.nick;
        await store.deleteProfile(m[1]);
        if (nick) log.add({ type: 'adminDelete', nick });
        return sendJson(res, 200, { ok: true });
      }
      if (m && m[2] === '/password' && method === 'POST') {
        const { password } = await readJson(req);
        await store.setPassword(m[1], password);
        log.add({ type: 'adminPassword', nick: store.byId(m[1])?.nick ?? '?' });
        return sendJson(res, 200, { ok: true });
      }
      if (path === '/api/admin/logout' && method === 'POST') {
        adminTokens.delete(bearer(req));
        return sendJson(res, 200, { ok: true });
      }
    }
    return false;
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://x');
      const path = decodeURIComponent(url.pathname);
      const method = req.method ?? 'GET';
      if (relayTo && path.startsWith('/api/')) {
        const to = relayTo();
        return to ? await relay(req, res, to, undefined, relayCache) : sendJson(res, 502, { error: 'server-down' });
      }
      if (path.startsWith('/api/') && (await api(req, res, path, method)) !== false) return;
      if (method !== 'GET' && method !== 'HEAD') return sendJson(res, 405, { error: 'method' });

      if (path === '/api/info') {
        const roots = songFolders();
        return sendJson(res, 200, {
          app: 'ultrahero',
          version,
          mode,
          folder: roots.length ? songsName || roots.map((r) => basename(r.dir) || r.dir).join(', ') : null,
          profiles: !!store,
          admin: adminState(),
          // Wbudowane utwory ukryte przez administratora (0.4.51): id wpisów gry.
          hiddenBuiltins: store ? hiddenBuiltinIds(hiddenSet()) : [],
          players: playerTools(),
          compat: compat(),
        });
      }
      if (path === '/api/songs') {
        // Utwory ukryte przez administratora (autor 2026-12-10) gra nie dostaje.
        const hidden = store ? hiddenSet() : [];
        const files = await listRoots(songFolders());
        return sendJson(res, 200, { files: hidden.length ? files.filter((f) => !hiddenBy(f.path, hidden)) : files });
      }
      if (path === '/api/library/index' && method === 'GET') {
        const hidden = store ? hiddenSet() : [];
        const songs = songFolders().length && store ? store.songIndex().filter((s) => !hidden.length || !hiddenBy(s.key.split('::')[0], hidden)) : [];
        return sendJsonGz(req, res, { songs });
      }
      if (path === '/api/songs/file') {
        const rel = url.searchParams.get('p') ?? '';
        const file = songFile(songFolders(), rel);
        if (!file || !RELEVANT.test(basename(file)) || (store && hiddenBy(rel.replace(/\\/g, '/').replace(/^\/+/, ''), hiddenSet()))) {
          return sendJson(res, 404, { error: 'not found' });
        }
        return sendFile(req, res, file, 'no-cache');
      }
      if (path.startsWith('/api/')) return sendJson(res, 404, { error: 'unknown api' });

      // Gra: pliki z dist/, a każdy inny adres to index.html. /admin i /stats to osobne strony (autor 2026-12-10).
      const page = { '/': 'index.html', '/admin': 'admin.html', '/admin/': 'admin.html', '/stats': 'stats.html', '/stats/': 'stats.html' }[path];
      const file = safeJoin(distDir, page ?? path);
      const s = file ? await stat(file).catch(() => null) : null;
      if (file && s?.isFile()) {
        return sendFile(req, res, file, path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
      }
      const index = await readFile(join(distDir, 'index.html'));
      res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : index);
    } catch (e) {
      if (e instanceof UserError && !res.headersSent) return sendJson(res, 400, { error: e.code });
      if (!res.headersSent) sendJson(res, 500, { error: String(e?.message ?? e) });
      else res.destroy();
    }
  });
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, host, () => {
      server.off('error', fail);
      if (singers?.enabled) singers.fill(artists());
      ok({
        server,
        port: server.address().port,
        close: async () => {
          server.closeAllConnections?.();
          await new Promise((r) => server.close(() => r()));
          singers?.close();
          store?.close();
        },
      });
    });
  });
}
