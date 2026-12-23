// Paczki gry: opis w wydaniu, wybór wersji, pobieranie ze sprawdzeniem, zainstalowane wersje. Bez Electrona (testy).
// SPDX-License-Identifier: GPL-3.0-or-later
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { copyFile, mkdir, readdir, readFile, rename, rm, stat, statfs, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';

// W Electronie zwykłe `fs` traktuje plik .asar jak folder, dlatego launcher.mjs ustawia `process.noAsar`.
const GAME_TAG = /^v\d+\.\d+\.\d+$/;
const LAUNCHER_TAG = /^launcher-v(\d+\.\d+\.\d+)$/;
const VERSION = /^\d+\.\d+\.\d+$/;
/** Tyle wersji zostaje na dysku: ta i poprzednia. */
const KEPT = 2;
const STALL_MS = 30000;

/** Porównanie wersji: dodatnie, gdy `a` jest nowsza. */
export function newer(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

/** Opis paczki z sieci albo z dysku; null = nie wygląda na nasz. */
export function readManifest(m) {
  const ok = m?.app === 'ultrahero-game' && VERSION.test(m.version) && Number.isInteger(m.engine) && Number.isInteger(m.size)
    && m.size > 0 && /^[0-9a-f]{64}$/.test(m.sha256) && typeof m.file === 'string' && /^[\w.-]+\.game\.gz$/.test(m.file);
  return ok ? { version: m.version, engine: m.engine, size: m.size, unpacked: Number(m.unpacked) || 0, sha256: m.sha256, file: m.file, compat: m.compat ?? null } : null;
}

/** Opis paczki launchera (tools/launcher-package.mjs); null = nie wygląda na nasz. */
export function readLauncher(m) {
  const ok = m?.app === 'ultrahero-launcher' && VERSION.test(m.version) && Number.isInteger(m.size) && m.size > 0
    && /^[0-9a-f]{64}$/.test(m.sha256) && typeof m.file === 'string' && /^[\w.-]+\.zip$/.test(m.file);
  return ok ? { version: m.version, size: m.size, sha256: m.sha256, file: m.file } : null;
}

/** Paczka nowego launchera albo null, gdy wydanie jej nie ma (wtedy zostaje strona wydania). */
export async function launcherPack(release, fetchJson) {
  const manifest = release.assets?.find((a) => a.name?.endsWith('.launcher.json'))?.browser_download_url;
  const m = manifest ? readLauncher(await fetchJson(manifest)) : null;
  const url = m && m.version === release.version ? release.assets.find((a) => a.name === m.file)?.browser_download_url : null;
  return url ? { ...m, url } : null;
}

/** Wydania z GitHuba: gry z paczką (od najnowszej) i najnowszy launcher. */
export function sortReleases(list) {
  const games = [];
  let launcher = null;
  for (const r of Array.isArray(list) ? list : []) {
    if (r?.draft || r?.prerelease) continue;
    const own = LAUNCHER_TAG.exec(r.tag_name ?? '');
    if (own && (!launcher || newer(own[1], launcher.version) > 0)) launcher = { version: own[1], page: r.html_url, assets: r.assets ?? [] };
    if (!GAME_TAG.test(r.tag_name ?? '')) continue;
    const manifest = r.assets?.find((a) => a.name?.endsWith('.game.json'));
    if (manifest) games.push({ version: r.tag_name.slice(1), page: r.html_url, manifest: manifest.browser_download_url, assets: r.assets });
  }
  games.sort((a, b) => newer(b.version, a.version));
  return { games, launcher };
}

/** Najnowsza paczka, którą ten silnik uruchomi. `blocked` = nowsza wersja, która czeka na nowy launcher. */
export async function findPack(games, engine, fetchJson) {
  let blocked = null;
  for (const g of games) {
    const m = readManifest(await fetchJson(g.manifest));
    if (!m || m.version !== g.version) continue;
    if (m.engine > engine) {
      blocked ??= m.version;
      continue;
    }
    const url = g.assets.find((a) => a.name === m.file)?.browser_download_url;
    if (url) return { pack: { ...m, url, page: g.page }, blocked };
  }
  return { pack: null, blocked };
}

/** Paczka położona obok launchera (np. z pendrive'a). */
export async function packBeside(dir, engine) {
  if (!dir) return null;
  let best = null;
  for (const name of await readdir(dir).catch(() => [])) {
    if (!name.endsWith('.game.json')) continue;
    const m = readManifest(await readFile(join(dir, name), 'utf8').then(JSON.parse).catch(() => null));
    if (!m || m.engine > engine || (best && newer(m.version, best.version) <= 0)) continue;
    const at = join(dir, m.file);
    if ((await stat(at).catch(() => null))?.size === m.size) best = { ...m, path: at };
  }
  return best;
}

const packFile = (dir, version) => join(dir, `${version}.asar`);

/** Zainstalowane wersje, od najnowszej. */
export async function installed(dir) {
  const out = [];
  for (const name of await readdir(dir).catch(() => [])) {
    if (!name.endsWith('.json')) continue;
    const m = readManifest(await readFile(join(dir, name), 'utf8').then(JSON.parse).catch(() => null));
    if (m && (await stat(packFile(dir, m.version)).catch(() => null))?.isFile()) out.push({ version: m.version, engine: m.engine, compat: m.compat, unpacked: m.unpacked, path: packFile(dir, m.version) });
  }
  return out.sort((a, b) => newer(b.version, a.version));
}

async function sha256(file) {
  const hash = createHash('sha256');
  await pipeline(createReadStream(file), hash);
  return hash.digest('hex');
}

/** Pobiera do `part`, zaczynając od miejsca, w którym poprzednio stanęło. */
async function download(pack, part, progress, signal) {
  let have = (await stat(part).catch(() => null))?.size ?? 0;
  if (have > pack.size) {
    await rm(part);
    have = 0;
  }
  if (have === pack.size) return;
  const stall = new AbortController();
  let timer = setTimeout(() => stall.abort(), STALL_MS);
  try {
    const res = await fetch(pack.url, { headers: have ? { Range: `bytes=${have}-` } : {}, signal: AbortSignal.any([signal, stall.signal]) });
    if (!res.ok || !res.body) throw Object.assign(new Error(`HTTP ${res.status}`), { code: 'http' });
    if (res.status !== 206) have = 0;
    const count = async function* (source) {
      for await (const chunk of source) {
        clearTimeout(timer);
        timer = setTimeout(() => stall.abort(), STALL_MS);
        have += chunk.length;
        if (have > pack.size) throw Object.assign(new Error('za duży plik'), { code: 'damaged' });
        progress(have / pack.size);
        yield chunk;
      }
    };
    await pipeline(res.body, count, createWriteStream(part, { flags: have ? 'a' : 'w' }));
  } catch (e) {
    throw stall.signal.aborted && !signal.aborted ? Object.assign(new Error('brak danych'), { code: 'network' }) : e;
  } finally {
    clearTimeout(timer);
  }
}

/** Plik z sieci (`url`) albo z dysku (`path`) w `part`, sprawdzony co do rozmiaru i skrótu; zły znika. */
export async function fetchChecked(pack, part, progress, signal) {
  if (pack.path) await copyFile(pack.path, part);
  else await download(pack, part, progress, signal);
  progress(1);
  if ((await stat(part)).size !== pack.size || (await sha256(part)) !== pack.sha256) {
    await rm(part, { force: true });
    throw Object.assign(new Error('zły skrót'), { code: 'damaged' });
  }
  signal.throwIfAborted();
}

/**
 * Instaluje paczkę z sieci (`url`) albo z dysku (`path`). Nowa wersja pojawia się dopiero po sprawdzeniu skrótu,
 * więc przerwanie w dowolnej chwili zostawia poprzednią. Błąd ma `code`: network, http, damaged, space.
 */
export async function install(pack, dir, progress, signal) {
  await mkdir(dir, { recursive: true });
  const part = join(dir, `${pack.version}.part`), temp = join(dir, `${pack.version}.tmp`), target = packFile(dir, pack.version);
  const space = await statfs(dir).then((s) => s.bavail * s.bsize, () => Infinity);
  if (space < pack.size + (pack.unpacked || pack.size * 2)) throw Object.assign(new Error('brak miejsca'), { code: 'space' });
  await fetchChecked(pack, part, progress, signal);
  await pipeline(createReadStream(part), createGunzip(), createWriteStream(temp));
  await rename(temp, target);
  const { url, path, page, ...own } = pack;
  await writeFile(join(dir, `${pack.version}.json`), JSON.stringify({ app: 'ultrahero-game', ...own }));
  await rm(part, { force: true });
  await tidy(dir);
}

/** Usuwa jedną pobraną wersję. */
export async function remove(dir, version) {
  if (!VERSION.test(version)) return;
  // Najpierw opis: bez niego wersja znika z listy, nawet gdyby dużego pliku nie dało się jeszcze usunąć.
  await rm(join(dir, `${version}.json`), { force: true });
  await rm(packFile(dir, version), { force: true });
}

/** Usuwa starsze wersje i resztki po przerwanych pobraniach innych wersji. Tylko pliki o nazwach, które sam tworzy. */
async function tidy(dir) {
  const keep = new Set((await installed(dir)).slice(0, KEPT).map((g) => g.version));
  for (const name of await readdir(dir)) {
    const own = /^(\d+\.\d+\.\d+)\.(asar|json|part|tmp)$/.exec(basename(name));
    if (own && !keep.has(own[1])) await rm(join(dir, name), { force: true }).catch(() => {});
  }
}

