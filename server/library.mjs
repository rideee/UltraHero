// Zarządzanie biblioteką utworów z panelu /admin (autor 2026-12-10): lista utworów z folderu serwera,
// ukrywanie (bez ruszania plików, w bazie), wgrywanie w kawałkach, usuwanie do kosza w folderze utworów,
// przywracanie i opróżnianie kosza. Zapis do folderu tylko, gdy serwer ma do niego prawo zapisu.
// SPDX-License-Identifier: GPL-3.0-or-later

import { open, readFile, mkdir, rename, rm, stat, access, readdir, appendFile, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';

/** Foldery pomocnicze w folderze utworów (z kropką: gra i lista ich nie widzą). */
export const TRASH_DIR = '.ultrahero-trash';
export const UPLOAD_DIR = '.ultrahero-upload';

/** Pliki, które wolno wgrać: pojedynczy utwór (.sng, .zip) albo pliki folderu utworu. */
export const UPLOADABLE = /^(notes\.(mid|chart)|song\.ini|album\.(png|jpe?g)|.+\.(ogg|opus|mp3|wav|webm|mp4|m4v|ogv|sng|zip))$/i;
/** Największy wgrywany plik. */
export const MAX_UPLOAD = 2 * 1024 ** 3;

/** Czy serwer może pisać do folderu utworów. */
export async function writable(root) {
  try {
    await access(root, constants.W_OK);
    // Bind mount tylko do odczytu zgłasza W_OK, ale zapis się nie uda: sprawdzamy prawdziwym plikiem.
    const probe = join(root, `.ultrahero-probe-${process.pid}`);
    await writeFile(probe, '');
    await rm(probe, { force: true });
    return true;
  } catch {
    return false;
  }
}

/** Ścieżka względna wewnątrz `root` (ukośniki /), albo null przy próbie wyjścia albo folderze z kropką. */
export function safeRel(root, rel) {
  const clean = String(rel ?? '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');
  if (!clean || clean.split('/').some((p) => !p || p === '.' || p === '..' || p.startsWith('.'))) return null;
  const base = resolve(root);
  const full = resolve(base, clean);
  return full.startsWith(base + sep) ? { rel: clean, full } : null;
}

/** Utwór na liście: plik .sng/.zip albo folder z chartem; `path` to plik albo folder (względnie). */
export function groupEntries(files) {
  const entries = new Map();
  const isChart = (p) => /(^|\/)notes\.(chart|mid)$/i.test(p);
  const folders = new Set(files.filter((f) => isChart(f.path)).map((f) => dirname(f.path).replace(/\\/g, '/')));
  for (const f of files) {
    let key = null;
    let kind = null;
    if (/\.(sng|zip)$/i.test(f.path)) {
      key = f.path;
      kind = f.path.toLowerCase().endsWith('.sng') ? 'sng' : 'zip';
    } else {
      const d = dirname(f.path).replace(/\\/g, '/');
      if (folders.has(d)) {
        key = d;
        kind = 'folder';
      }
    }
    if (!key || key === '.') continue;
    const e = entries.get(key) ?? { path: key, kind, size: 0, mtime: 0, files: 0 };
    e.size += f.size;
    e.mtime = Math.max(e.mtime, f.mtime);
    e.files++;
    entries.set(key, e);
  }
  return [...entries.values()];
}

/**
 * Utwory wbudowane w grę (0.4.51, autor 2026-12-18: w /admin ich nie było, więc nie dało się ich ukryć).
 * `path` w `hidden_songs` z przedrostkiem `builtin:`, `id` = id wpisu w bibliotece gry.
 */
export const BUILTIN_SONGS = [
  { path: 'builtin:rock-theme-song', id: 'builtin:rock-theme-song', title: 'Rock Theme Song', artist: 'Umplix', charter: 'Ultra Hero', album: 'OpenGameArt', genre: 'Rock', year: '2022', lengthMs: 30500, parts: ['guitar', 'bass'] },
  { path: 'builtin:metronome', id: 'metronome', title: 'Metronom 120 BPM', artist: 'test synchronizacji', charter: 'Ultra Hero', parts: ['guitar'] },
];

/** Id wpisów gry dla ukrytych wbudowanych utworów (gra chowa je w wyborze utworu). */
export function hiddenBuiltinIds(hidden) {
  return BUILTIN_SONGS.filter((b) => hidden.includes(b.path)).map((b) => b.id);
}

/** Czy plik (ścieżka względna) należy do ukrytego utworu. */
export function hiddenBy(path, hidden) {
  for (const h of hidden) if (path === h || path.startsWith(`${h}/`)) return true;
  return false;
}

// --- Metadane (tytuł, wykonawca, charter) z song.ini albo z nagłówka .sng; pamięć po czasie zmiany ---
const metaCache = new Map();

/** Tekst pliku utworu: UTF-8 albo UTF-16 ze znacznikiem (jak `src/formats/text.ts`). */
const textOf = (b) => new TextDecoder(b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : 'utf-8').decode(b);

function parseIni(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([^=;#[\]]+?)\s*=\s*(.*?)\s*$/.exec(line);
    if (m) out[m[1].toLowerCase()] = m[2];
  }
  return out;
}

/**
 * Nagłówek pliku .sng (format jak `parseSngHeader` w grze): metadane, maska i indeks plików
 * (nazwa, rozmiar, offset). Czyta tylko początek pliku.
 */
async function sngHeader(file) {
  const fh = await open(file, 'r');
  try {
    let size = 64 * 1024;
    for (;;) {
      const buf = Buffer.alloc(size);
      const { bytesRead } = await fh.read(buf, 0, size, 0);
      const b = buf.subarray(0, bytesRead);
      if (b.length < 6 || b.toString('latin1', 0, 6) !== 'SNGPKG') return null;
      const grow = () => (bytesRead < size || size >= 8 * 1024 * 1024 ? false : ((size = Math.min(8 * 1024 * 1024, size * 4)), true));
      let pos = 6 + 4;
      const mask = Buffer.from(b.subarray(pos, pos + 16));
      pos += 16;
      if (pos + 16 > b.length) return null;
      const metaLen = Number(b.readBigUInt64LE(pos));
      pos += 8;
      if (pos + metaLen + 16 > b.length) {
        if (grow()) continue;
        return null;
      }
      const metaEnd = pos + metaLen;
      const count = Number(b.readBigUInt64LE(pos));
      pos += 8;
      const meta = {};
      for (let i = 0; i < count; i++) {
        const kl = b.readInt32LE(pos);
        pos += 4;
        const k = b.toString('utf8', pos, pos + kl);
        pos += kl;
        const vl = b.readInt32LE(pos);
        pos += 4;
        meta[k.toLowerCase()] = b.toString('utf8', pos, pos + vl);
        pos += vl;
      }
      pos = metaEnd;
      const indexLen = Number(b.readBigUInt64LE(pos));
      pos += 8;
      if (pos + indexLen > b.length) {
        if (grow()) continue;
        return { meta, mask, entries: [] };
      }
      const fileCount = Number(b.readBigUInt64LE(pos));
      pos += 8;
      const entries = [];
      for (let i = 0; i < fileCount; i++) {
        const nl = b[pos++];
        const name = b.toString('utf8', pos, pos + nl).toLowerCase();
        pos += nl;
        entries.push({ name, size: Number(b.readBigUInt64LE(pos)), offset: Number(b.readBigUInt64LE(pos + 8)) });
        pos += 16;
      }
      return { meta, mask, entries };
    }
  } finally {
    await fh.close();
  }
}

/** Jeden plik z .sng, odmaskowany (do 32 MB). */
async function sngFile(file, header, name) {
  const e = header.entries.find((x) => x.name === name);
  if (!e || e.size > 32 * 1024 * 1024) return null;
  const fh = await open(file, 'r');
  try {
    const buf = Buffer.alloc(e.size);
    await fh.read(buf, 0, e.size, e.offset);
    for (let i = 0; i < buf.length; i++) buf[i] ^= header.mask[i & 15] ^ (i & 0xff);
    return buf;
  } finally {
    await fh.close();
  }
}

const ART = /^album\.(png|jpe?g)$/i;
const AUDIO = /\.(ogg|opus|mp3|wav|flac|m4a)$/i;

/**
 * Co jest w chartcie (autor 2026-12-11, panel /admin): partie, perkusja, wokal i tekst (karaoke),
 * bez pełnego parsowania: nazwy ścieżek .mid i sekcji .chart.
 */
const LEVELS = ['easy', 'medium', 'hard', 'expert'];
const MID_TRACKS = { 'PART GUITAR': 'guitar', 'T1 GEMS': 'guitar', 'PART BASS': 'bass', 'PART RHYTHM': 'rhythm', 'PART GUITAR COOP': 'coop', 'PART DRUMS': 'drums', 'PART KEYS': 'keys' };

/** Nazwy ścieżek .mid i numery nut w każdej (do poziomów trudności); null przy błędzie. */
function midTracks(buf) {
  try {
    if (buf.toString('latin1', 0, 4) !== 'MThd') return null;
    let pos = 8 + buf.readUInt32BE(4);
    const out = [];
    while (pos + 8 <= buf.length) {
      const id = buf.toString('latin1', pos, pos + 4);
      const len = buf.readUInt32BE(pos + 4);
      const end = Math.min(buf.length, pos + 8 + len);
      pos += 8;
      if (id !== 'MTrk') { pos = end; continue; }
      let name = '';
      const notes = new Set();
      let status = 0;
      const vlq = () => { let v = 0; for (;;) { const b = buf[pos++]; v = (v << 7) | (b & 0x7f); if (!(b & 0x80) || pos >= end) return v; } };
      while (pos < end) {
        vlq();
        let st = buf[pos];
        if (st & 0x80) pos++; else st = status;
        if (st === 0xff) {
          const type = buf[pos++];
          const l = vlq();
          if (type === 0x03 && !name) name = buf.toString('latin1', pos, pos + l);
          pos += l;
        } else if (st === 0xf0 || st === 0xf7) pos += vlq();
        else {
          status = st;
          const hi = st & 0xf0;
          if (hi === 0xc0 || hi === 0xd0) pos += 1;
          else { if (hi === 0x90 && buf[pos + 1] > 0) notes.add(buf[pos]); pos += 2; }
        }
      }
      out.push({ name, notes });
      pos = end;
    }
    return out;
  } catch {
    return null;
  }
}

export function chartFeatures(buf, isMid) {
  const parts = [];
  /** Poziomy trudności w charcie (bez generowanych przez grę): partia → easy/medium/hard/expert. */
  const levels = {};
  let lyrics = false;
  if (isMid) {
    for (const tr of midTracks(buf) ?? []) {
      const part = MID_TRACKS[tr.name.trim().toUpperCase()];
      if (!part) continue;
      // Nuty poziomów: łatwy 60–64, średni 72–76, trudny 84–88, ekspert 96–100 (perkusja tak samo).
      const have = LEVELS.filter((_, i) => [0, 1, 2, 3, 4].some((k) => tr.notes.has(60 + i * 12 + k)));
      if (have.length) levels[part] = [...new Set([...(levels[part] ?? []), ...have])].sort((a, b) => LEVELS.indexOf(a) - LEVELS.indexOf(b));
    }
    const t = buf.toString('latin1');
    const has = (re) => re.test(t);
    if (has(/PART GUITAR(?! (COOP|GHL))|T1 GEMS/)) parts.push('guitar');
    if (has(/PART BASS(?! GHL)/)) parts.push('bass');
    if (has(/PART RHYTHM/)) parts.push('rhythm');
    if (has(/PART GUITAR COOP/)) parts.push('coop');
    if (has(/PART GUITAR GHL|PART BASS GHL/)) parts.push('ghl');
    if (has(/PART DRUMS/)) parts.push('drums');
    if (has(/PART KEYS/)) parts.push('keys');
    if (has(/PART VOCALS/)) parts.push('vocals');
    lyrics = has(/PART VOCALS/);
  } else {
    const t = textOf(buf);
    const sec = (re) => re.test(t);
    if (sec(/\[(Expert|Hard|Medium|Easy)Single\]/i)) parts.push('guitar');
    if (sec(/\[(Expert|Hard|Medium|Easy)DoubleBass\]/i)) parts.push('bass');
    if (sec(/\[(Expert|Hard|Medium|Easy)DoubleRhythm\]/i)) parts.push('rhythm');
    if (sec(/\[(Expert|Hard|Medium|Easy)DoubleGuitar\]/i)) parts.push('coop');
    if (sec(/\[(Expert|Hard|Medium|Easy)GHL(Guitar|Bass)\]/i)) parts.push('ghl');
    if (sec(/\[(Expert|Hard|Medium|Easy)Drums\]/i)) parts.push('drums');
    if (sec(/\[(Expert|Hard|Medium|Easy)Keyboard\]/i)) parts.push('keys');
    lyrics = /E\s+"lyric /i.test(t);
    if (lyrics) parts.push('vocals');
    const SEC = { Single: 'guitar', DoubleBass: 'bass', DoubleRhythm: 'rhythm', DoubleGuitar: 'coop', Drums: 'drums', Keyboard: 'keys' };
    for (const m of t.matchAll(/\[(Easy|Medium|Hard|Expert)(Single|DoubleBass|DoubleRhythm|DoubleGuitar|Drums|Keyboard)\]\s*\{([^}]*)\}/gi)) {
      if (!/\bN\s+\d/.test(m[3])) continue; // pusta sekcja to nie poziom
      const part = SEC[Object.keys(SEC).find((k) => k.toLowerCase() === m[2].toLowerCase())];
      const lv = m[1].toLowerCase();
      levels[part] = [...new Set([...(levels[part] ?? []), lv])].sort((a, b) => LEVELS.indexOf(a) - LEVELS.indexOf(b));
    }
  }
  return { parts, lyrics, levels };
}

/** Nazwy ścieżek audio (bez rozszerzenia): song, guitar, bass, drums… */
const stemsOf = (names) => [...new Set(names.filter((n) => AUDIO.test(n)).map((n) => n.replace(/\.[^.]+$/, '').toLowerCase()))].sort();

const stripTags = (s) => String(s ?? '').replace(/<[^>]*>/g, '').trim();

/** Tytuł, wykonawca i charter utworu (dla .zip i przy błędzie: z nazwy pliku „Wykonawca - Tytuł (Charter)”). */
export async function entryMeta(root, e) {
  const key = `${e.path}|${e.mtime}`;
  if (metaCache.has(key)) return metaCache.get(key);
  let m = null;
  let details = { parts: [], lyrics: false, levels: {}, stems: [], art: false };
  try {
    if (e.kind === 'sng') {
      const file = join(root, e.path);
      const h = await sngHeader(file);
      m = h?.meta ?? null;
      if (h) {
        const names = h.entries.map((x) => x.name);
        const chartName = names.includes('notes.mid') ? 'notes.mid' : names.includes('notes.chart') ? 'notes.chart' : null;
        const chart = chartName ? await sngFile(file, h, chartName) : null;
        details = { ...(chart ? chartFeatures(chart, chartName === 'notes.mid') : { parts: [], lyrics: false, levels: {} }), stems: stemsOf(names), art: names.some((n) => ART.test(n)) };
      }
    } else if (e.kind === 'folder') {
      const dir = join(root, e.path);
      m = parseIni(await readFile(join(dir, 'song.ini')).then(textOf).catch(() => ''));
      const names = (await readdir(dir).catch(() => [])).map((n) => n.toLowerCase());
      const chartName = names.includes('notes.mid') ? 'notes.mid' : names.includes('notes.chart') ? 'notes.chart' : null;
      const chart = chartName ? await readFile(join(dir, chartName)).catch(() => null) : null;
      details = { ...(chart ? chartFeatures(chart, chartName === 'notes.mid') : { parts: [], lyrics: false, levels: {} }), stems: stemsOf(names), art: names.some((n) => ART.test(n)) };
    }
  } catch {
    m = null;
  }
  let title = stripTags(m?.name);
  let artist = stripTags(m?.artist);
  const charter = stripTags(m?.charter ?? m?.frets);
  if (!title) {
    const name = basename(e.path).replace(/\.(sng|zip)$/i, '');
    const mm = /^(.+?) - (.+?)(?: \((.+)\))?$/.exec(name);
    title = mm ? mm[2] : name;
    artist ||= mm ? mm[1] : '';
  }
  const num = (v) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
  const out = {
    title,
    artist,
    charter,
    album: stripTags(m?.album) || null,
    year: stripTags(m?.year) || null,
    genre: stripTags(m?.genre) || null,
    lengthMs: num(m?.song_length),
    diff: { guitar: num(m?.diff_guitar), bass: num(m?.diff_bass), rhythm: num(m?.diff_rhythm), drums: num(m?.diff_drums), vocals: num(m?.diff_vocals) },
    ...details,
  };
  metaCache.set(key, out);
  return out;
}

/** Okładka utworu (album.png/jpg z folderu albo z .sng); null = brak. */
export async function entryArt(root, e) {
  if (e.kind === 'sng') {
    const file = join(root, e.path);
    const h = await sngHeader(file);
    const name = h?.entries.map((x) => x.name).find((n) => ART.test(n));
    if (!name) return null;
    const data = await sngFile(file, h, name);
    return data ? { data, type: /png$/i.test(name) ? 'image/png' : 'image/jpeg' } : null;
  }
  if (e.kind === 'folder') {
    const dir = join(root, e.path);
    const name = (await readdir(dir).catch(() => [])).find((n) => ART.test(n));
    if (!name) return null;
    const data = await readFile(join(dir, name)).catch(() => null);
    return data ? { data, type: /png$/i.test(name) ? 'image/png' : 'image/jpeg' } : null;
  }
  return null;
}

// --- Wgrywanie w kawałkach (proxy często ogranicza rozmiar jednego żądania) ---

const partName = (rel) => `${createHash('sha256').update(rel).digest('hex').slice(0, 24)}.part`;

/**
 * Dopisuje kawałek pliku `rel` od `offset`. Gdy plik jest pełny (`total`), przenosi go na miejsce.
 * Nigdy nie nadpisuje istniejącego pliku. Zwraca { received, done }.
 */
export async function uploadChunk(root, rel, offset, total, chunk) {
  const target = safeRel(root, rel);
  if (!target || !UPLOADABLE.test(basename(target.rel))) throw Object.assign(new Error('name'), { code: 'name' });
  if (!Number.isInteger(total) || total <= 0 || total > MAX_UPLOAD) throw Object.assign(new Error('size'), { code: 'size' });
  if (await stat(target.full).catch(() => null)) throw Object.assign(new Error('exists'), { code: 'exists' });
  const dir = join(root, UPLOAD_DIR);
  await mkdir(dir, { recursive: true });
  const part = join(dir, partName(target.rel));
  const have = (await stat(part).catch(() => null))?.size ?? 0;
  if (offset === 0 && have) await rm(part, { force: true });
  else if (offset !== have) return { received: have, done: false, mismatch: true };
  if (offset + chunk.length > total) throw Object.assign(new Error('size'), { code: 'size' });
  await appendFile(part, chunk);
  const received = offset + chunk.length;
  if (received < total) return { received, done: false };
  await mkdir(dirname(target.full), { recursive: true });
  if (await stat(target.full).catch(() => null)) {
    await rm(part, { force: true });
    throw Object.assign(new Error('exists'), { code: 'exists' });
  }
  await rename(part, target.full);
  return { received, done: true };
}

// --- Kosz ---

/** Przenosi utwór (plik albo folder) do kosza. Zwraca nazwę w koszu. */
export async function moveToTrash(root, rel) {
  const target = safeRel(root, rel);
  if (!target || !(await stat(target.full).catch(() => null))) throw Object.assign(new Error('missing'), { code: 'missing' });
  const dir = join(root, TRASH_DIR);
  await mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${basename(target.rel)}`;
  await rename(target.full, join(dir, name));
  return name;
}

/** Przywraca z kosza na dawne miejsce (nie nadpisuje). */
export async function restoreFromTrash(root, name, rel) {
  const src = join(root, TRASH_DIR, basename(String(name)));
  const target = safeRel(root, rel);
  if (!target || !(await stat(src).catch(() => null))) throw Object.assign(new Error('missing'), { code: 'missing' });
  if (await stat(target.full).catch(() => null)) throw Object.assign(new Error('exists'), { code: 'exists' });
  await mkdir(dirname(target.full), { recursive: true });
  await rename(src, target.full);
}

/** Rozmiar pliku albo folderu (rekurencyjnie). */
export async function sizeOf(p) {
  const s = await stat(p).catch(() => null);
  if (!s) return 0;
  if (!s.isDirectory()) return s.size;
  let n = 0;
  for (const it of await readdir(p)) n += await sizeOf(join(p, it));
  return n;
}

/** Usuwa na zawsze cały kosz albo jedną pozycję. */
export async function emptyTrash(root, name = null) {
  const dir = join(root, TRASH_DIR);
  if (name) await rm(join(dir, basename(String(name))), { recursive: true, force: true });
  else await rm(dir, { recursive: true, force: true });
}

// --- Problemy (autor 2026-12-25): propozycja naprawy dla każdego złego pliku ---

/**
 * Co zrobić ze złym plikiem: `gone` = już go nie ma, `zip` = to ZIP ze złym rozszerzeniem, `trash` = tylko kosz.
 * `what` = czym plik naprawdę jest: 'xbox' (paczka Rock Band z Xboksa), 'empty' albo null.
 */
export async function issueFix(full) {
  const s = await stat(full).catch(() => null);
  if (!s) return { fix: 'gone', what: null };
  if (s.isDirectory()) return { fix: 'trash', what: null };
  if (!s.size) return { fix: 'trash', what: 'empty' };
  const head = Buffer.alloc(4), f = await open(full, 'r');
  try {
    await f.read(head, 0, 4, 0);
  } finally {
    await f.close();
  }
  const mark = head.toString('latin1');
  if (mark === 'PK\x03\x04' && !/\.zip$/i.test(full)) return { fix: 'zip', what: null };
  return { fix: 'trash', what: ['CON ', 'LIVE', 'PIRS'].includes(mark) ? 'xbox' : null };
}

/** Zmienia rozszerzenie na .zip, nie nadpisując innego pliku. Zwraca nową ścieżkę względną. */
export async function renameToZip(root, rel) {
  const from = safeRel(root, rel), to = safeRel(root, String(rel).replace(/\.[^./]+$/, '') + '.zip');
  if (!from || !to || !(await stat(from.full).catch(() => null))) throw Object.assign(new Error('missing'), { code: 'missing' });
  if (await stat(to.full).catch(() => null)) throw Object.assign(new Error('exists'), { code: 'exists' });
  await rename(from.full, to.full);
  return to.rel;
}
