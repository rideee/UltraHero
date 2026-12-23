// Foldery z utworami (autor 2026-12-23: kilka naraz w aplikacji). Gra widzi je jako jedną bibliotekę: ścieżki
// z pierwszego są takie jak dawniej, a z kolejnych zaczynają się od `@nazwa~skrót`, więc nie zależą od kolejności.
// SPDX-License-Identifier: GPL-3.0-or-later
import { createHash } from 'node:crypto';
import { basename, resolve, sep } from 'node:path';

const key = (dir) => (process.platform === 'win32' ? dir.toLowerCase() : dir);
const inside = (dir, parent) => dir !== parent && dir.startsWith(parent.endsWith(sep) ? parent : parent + sep);

/** Ścieżka względna wewnątrz `root`, albo null, gdy próbuje z niego wyjść. */
export function safeJoin(root, rel) {
  const base = resolve(root);
  const full = resolve(base, rel.replace(/\\/g, '/').replace(/^\/+/, ''));
  return full === base || inside(full, base) ? full : null;
}

/** `[{ dir, prefix }]` bez powtórek i bez folderów leżących w innym z listy (utwory byłyby podwójnie). */
export function songRoots(value) {
  const all = [value].flat().filter((d) => typeof d === 'string' && d).map((d) => resolve(d));
  const dirs = all.filter((d, i) => all.findIndex((o) => key(o) === key(d)) === i && !all.some((o) => inside(key(d), key(o))));
  return dirs.map((dir, i) => ({
    dir,
    prefix: i ? `@${basename(dir) || dir.replace(/\W/g, '')}~${createHash('sha256').update(key(dir)).digest('hex').slice(0, 8)}` : '',
  }));
}

export const withPrefix = (root, path) => (root.prefix ? `${root.prefix}/${path}` : path);

/** Folder i ścieżka w nim dla ścieżki z biblioteki; null = nie ma folderów. */
export function rootOf(roots, path) {
  const rel = String(path).replace(/\\/g, '/').replace(/^\/+/, '');
  const root = roots.find((r) => r.prefix && rel.startsWith(`${r.prefix}/`));
  if (root) return { root, rel: rel.slice(root.prefix.length + 1) };
  return roots.length ? { root: roots[0], rel } : null;
}

/** Plik na dysku dla ścieżki z biblioteki, bez wychodzenia poza foldery. */
export function songFile(roots, path) {
  const at = path ? rootOf(roots, path) : null;
  return at && safeJoin(at.root.dir, at.rel);
}

/**
 * Foldery z ustawień aplikacji. `songsDir` (jedyny przed 0.5.68) zostaje pierwszym folderem, więc starsza gra
 * uruchomiona z launchera dalej go widzi, a gdy go zmieni albo usunie, wygrywa jej wybór.
 */
export function foldersOf(config) {
  if (!config?.songsDir) return [];
  const more = Array.isArray(config.songsDirs) ? config.songsDirs.filter((d) => typeof d === 'string' && d && d !== config.songsDir) : [];
  return [config.songsDir, ...more];
}
export const foldersConfig = (dirs) => ({ songsDir: dirs[0] ?? null, songsDirs: dirs });
/** Lista z dodanym folderem; ta sama, gdy już w niej jest albo leży w jednym z nich. */
export const addFolder = (dirs, dir) => songRoots([...dirs, dir]).map((r) => r.dir);
