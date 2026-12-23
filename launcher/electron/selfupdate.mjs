// Aktualizacja samego launchera (autor 2026-12-23). Działający program nie podmieni własnych plików, więc nowa wersja
// rozpakowuje się do `update/new`, startuje stamtąd z `--finish-update`, czeka na zamknięcie starej, kopiuje się na jej
// miejsce i ją uruchamia. Folder `games` i ustawienia gracza zostają nietknięte. Bez Electrona (testy).
// SPDX-License-Identifier: GPL-3.0-or-later
import { execFile } from 'node:child_process';
import { copyFile, mkdir, readdir, rename, rm, stat, statfs } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { fetchChecked } from './packs.mjs';

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const updateDir = (home) => join(home, 'update');

/** Rozpakowanie ZIP-a: tar z Windows (10 od wersji 1803) czyta też ZIP. */
const unzip = (zip, to) => promisify(execFile)(process.platform === 'win32' ? join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar', ['-xf', zip, '-C', to], { windowsHide: true });

/** Pobiera, sprawdza i rozpakowuje nowy launcher. Zwraca ścieżkę jego programu. */
export async function prepare(pack, home, exe, progress, signal, unpack = unzip) {
  const work = updateDir(home), fresh = join(work, 'new'), zip = join(work, `${pack.version}.part`);
  await mkdir(work, { recursive: true });
  const space = await statfs(work).then((s) => s.bavail * s.bsize, () => Infinity);
  if (space < pack.size * 8) throw Object.assign(new Error('brak miejsca'), { code: 'space' });
  await fetchChecked(pack, zip, progress, signal);
  await rm(fresh, { recursive: true, force: true });
  await mkdir(fresh);
  const file = join(fresh, basename(exe));
  try {
    await unpack(zip, fresh);
    if (!(await stat(file)).isFile()) throw new Error('brak programu');
  } catch {
    await rm(work, { recursive: true, force: true });
    throw Object.assign(new Error('zła paczka'), { code: 'damaged' });
  }
  signal.throwIfAborted();
  await rm(zip, { force: true });
  return file;
}

/** Czeka, aż proces się skończy. */
export async function gone(pid, limit = 60000) {
  for (const end = Date.now() + limit; Date.now() < end; await wait(150)) {
    try {
      process.kill(pid, 0);
    } catch {
      return true;
    }
  }
  return false;
}

/**
 * Podmienia pliki w `to` plikami z `from`. Najpierw kopiuje wszystkie obok, potem zmienia nazwy; gdy któregoś pliku
 * nie da się ruszyć, przywraca poprzednie i zgłasza błąd, więc w folderze zawsze jest cała, działająca wersja.
 */
export async function swap(from, to) {
  const files = (await readdir(from, { recursive: true, withFileTypes: true })).filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(from.length + 1)).filter((f) => !/^(games|update)[\\/]/i.test(f));
  const done = [];
  try {
    for (const f of files) {
      await mkdir(dirname(join(to, f)), { recursive: true });
      await copyFile(join(from, f), join(to, `${f}.new`));
    }
    for (const f of files) {
      const at = join(to, f);
      const had = await stat(at).then(() => true, () => false);
      if (had) await rename(at, `${at}.old`);
      done.push([at, had]);
      await rename(`${at}.new`, at);
    }
  } catch (e) {
    for (const [at, had] of done.reverse()) {
      await rm(at, { force: true }).catch(() => {});
      if (had) await rename(`${at}.old`, at).catch(() => {});
    }
    for (const f of files) await rm(join(to, `${f}.new`), { force: true }).catch(() => {});
    throw e;
  }
  for (const [at] of done) await rm(`${at}.old`, { force: true }).catch(() => {});
}

/** Podmiana z kilkoma próbami: antywirus potrafi chwilę trzymać świeże pliki. */
export async function swapPatiently(from, to, tries = 6) {
  for (let i = 1; ; i++) {
    try {
      return await swap(from, to);
    } catch (e) {
      if (i >= tries) throw e;
      await wait(1000);
    }
  }
}

/** Po aktualizacji: resztki znikają, gdy pomocnik się zamknie. */
export async function clean(home) {
  for (let i = 0; i < 10; i++) {
    try {
      return await rm(updateDir(home), { recursive: true, force: true });
    } catch {
      await wait(1000);
    }
  }
}
