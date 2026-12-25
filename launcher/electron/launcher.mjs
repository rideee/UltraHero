// Okno launchera: wersje, pobieranie, ustawienia komputera i start gry (docs/plan-launcher.md).
// SPDX-License-Identifier: GPL-3.0-or-later
import { app, BrowserWindow, dialog, ipcMain, Menu, screen, shell } from 'electron';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mismatch } from '../../server/compat.mjs';
import { addFolder, foldersConfig, foldersOf } from '../../server/folders.mjs';
import { ENGINE } from './engine.mjs';
import { findPack, install, installed, launcherPack, newer, packBeside, remove, sortReleases } from './packs.mjs';
import { besideDir, dataArgs, dataDir, gamesDir, linkFile, ownDir, writable } from './places.mjs';
import { SHOWN } from './play.mjs';
import { clean, prepare, updateDir } from './selfupdate.mjs';
import { addressesOf, choose, MAX_SERVERS, nameOf, serversOf, withServers } from './servers.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const version = app.isPackaged ? app.getVersion() : JSON.parse(readFileSync(join(here, '..', 'electron-builder.json'), 'utf8')).extraMetadata.version;
// Od tej chwili pobrane paczki .asar są dla launchera zwykłymi plikami.
process.noAsar = true;

const REPO = 'https://github.com/rideee/UltraHero';
const PAGE = `${REPO}/releases`;
// Udawane wydania do prób: tylko z tego komputera.
const FAKE = /^http:\/\/127\.0\.0\.1:\d+\//.test(process.env.ULTRAHERO_RELEASES ?? '') ? process.env.ULTRAHERO_RELEASES : null;
const RELEASES = FAKE ?? 'https://api.github.com/repos/rideee/UltraHero/releases?per_page=50';

app.setPath('userData', ownDir());
if (!app.requestSingleInstanceLock()) app.exit(0);

const readJson = (file, fallback) => {
  try {
    return { ...fallback, ...JSON.parse(readFileSync(file, 'utf8')) };
  } catch {
    return { ...fallback };
  }
};
const writeJson = (file, data) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2));
};

// Ustawienia komputera leżą w pliku gry (electron/main.mjs), więc gra i launcher widzą to samo.
const gameFile = join(dataDir(), 'config.json');
const GAME = { songsDir: null, songsDirs: [], fullscreen: false, server: null, play: 'local', scene: 'profile' };
const ownFile = join(ownDir(), 'launcher.json');
const own = readJson(ownFile, { language: null, version: null, zoom: null, askedLinks: false, playLocal: false });
// Gra zapisywała dawne domyślne „Z serwera” razem z resztą ustawień, więc launcher przestawia je raz (autor 2026-12-23).
if (!own.playLocal) {
  if (existsSync(gameFile)) writeJson(gameFile, { ...readJson(gameFile, GAME), play: 'local' });
  own.playLocal = true;
  writeJson(ownFile, own);
}

const state = {
  version,
  language: own.language,
  games: [],
  /** Wersja, którą uruchomi GRAJ. */
  current: null,
  /** Nowsza wersja do pobrania: z sieci albo z folderu launchera. */
  offer: null,
  /** Nowsza gra, która wymaga nowego launchera. */
  blocked: null,
  launcher: null,
  checking: false,
  /** Dlaczego nie sprawdzono wydań: network, limit. */
  checkError: null,
  progress: null,
  /** Co się pobiera: 'game' albo 'launcher'. */
  task: null,
  error: process.argv.includes('--update-failed') ? 'swap' : null,
  /** null, 'starting', 'running'. */
  game: null,
  /** Odpowiedzi serwerów z listy: adres → { ok, version, fits }; ok null = jeszcze pyta. */
  servers: {},
  gamesDir: null,
  /** Skróty do tego launchera; `ask` = jeszcze nie pytał, czy je zrobić. */
  links: { desktop: false, menu: false, ask: false },
};
let offered = null;
let newLauncher = null;
let win = null;
let stop = null;
const push = () => win && !win.isDestroyed() && win.webContents.send('state', view());
const view = () => {
  const config = readJson(gameFile, GAME);
  return { ...state, config, servers: serversOf(config).map((s) => ({ ...s, ok: null, ...state.servers[s.url] })), hz: Math.round(screen.getPrimaryDisplay().displayFrequency) || 60, songs: foldersOf(config).map((dir) => ({ dir, missing: !existsSync(dir) })) };
};

const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'UltraHero-Launcher' };
async function fetchJson(url) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status === 403 || res.status === 429 ? 'limit' : 'network' });
  return res.json();
}

async function refresh() {
  state.games = (await installed(gamesDir())).filter((g) => g.engine <= ENGINE).map(({ version, compat, unpacked }) => ({ version, compat, size: unpacked }));
  state.gamesDir = gamesDir();
  state.current = state.games.find((g) => g.version === own.version)?.version ?? state.games[0]?.version ?? null;
  offer();
}
let online = null;
let beside = null;
function offer() {
  const best = [online, beside].filter(Boolean).sort((a, b) => newer(b.version, a.version) || (a.path ? -1 : 1))[0] ?? null;
  const have = state.games[0]?.version;
  offered = best && (!have || newer(best.version, have) > 0) ? best : null;
  state.offer = offered && { version: offered.version, size: offered.size, page: offered.page ?? null, beside: !!offered.path };
}

async function check() {
  if (state.checking) return;
  state.checking = true;
  state.checkError = null;
  push();
  try {
    beside = await packBeside(besideDir(), ENGINE);
    const { games, launcher } = sortReleases(await fetchJson(RELEASES));
    const found = await findPack(games, ENGINE, fetchJson);
    online = found.pack;
    state.blocked = found.blocked;
    const later = launcher && newer(launcher.version, version) > 0 ? launcher : null;
    // Sam się podmieni tylko w folderze, w którym może pisać; inaczej zostaje strona wydania.
    newLauncher = later && besideDir() && writable(besideDir()) ? await launcherPack(later, fetchJson).catch(() => null) : null;
    state.launcher = later && { version: later.version, page: later.page, size: newLauncher?.size ?? null };
  } catch (e) {
    state.checkError = e.code === 'limit' ? 'limit' : 'network';
  }
  state.checking = false;
  await refresh();
  push();
}

/** Skrót prowadzi do tego launchera (po przeniesieniu folderu stary się nie liczy). */
function linked(where) {
  try {
    return shell.readShortcutLink(linkFile(where)).target.toLowerCase() === process.execPath.toLowerCase();
  } catch {
    return false;
  }
}
function readLinks() {
  const can = process.platform === 'win32' && app.isPackaged;
  state.links = { desktop: can && linked('desktop'), menu: can && linked('menu'), ask: can && !own.askedLinks };
}
function setLink(where, on) {
  if (where !== 'desktop' && where !== 'menu') return;
  const file = linkFile(where);
  try {
    if (on) {
      mkdirSync(dirname(file), { recursive: true });
      shell.writeShortcutLink(file, existsSync(file) ? 'replace' : 'create', { target: process.execPath, cwd: dirname(process.execPath), icon: process.execPath, iconIndex: 0, description: 'Ultra Hero Launcher' });
    } else if (linked(where)) rmSync(file, { force: true });
  } catch {} // stan poniżej pokaże, że skrótu nie ma
  readLinks();
}

/** Czy serwer odpowiada i czy zainstalowana gra do niego pasuje. */
async function askServer(origin) {
  try {
    const res = await fetch(`${origin}/api/info`, { signal: AbortSignal.timeout(6000), cache: 'no-store' });
    const info = await res.json();
    return info?.app === 'ultrahero' ? { url: origin, ok: true, version: info.version ?? null, compat: info.compat ?? null } : { url: origin, ok: false };
  } catch {
    return { url: origin, ok: false };
  }
}
async function checkServers() {
  const list = serversOf(readJson(gameFile, GAME));
  state.servers = Object.fromEntries(list.map(({ url }) => [url, state.servers[url] ?? { ok: null }]));
  push();
  await Promise.all(list.map(async ({ url }) => {
    const got = await askServer(url);
    if (!state.servers[url]) return;
    const compat = state.games.find((g) => g.version === state.current)?.compat;
    state.servers[url] = { ok: got.ok, version: got.version ?? null, fits: got.ok && compat ? mismatch(got.compat, compat) === null : null };
    push();
  }));
}

/** `url` = serwer z listy, null = gra lokalna. */
function start(url) {
  if (state.game || state.progress !== null || !state.current) return;
  const pack = join(gamesDir(), `${state.current}.asar`);
  if (!existsSync(pack)) return void refresh().then(push);
  if (url) {
    const config = choose(readJson(gameFile, GAME), url);
    if (!config) return push();
    writeJson(gameFile, config);
  }
  state.game = 'starting';
  state.error = null;
  push();
  const args = [...(app.isPackaged ? [] : [join(here, 'main.mjs')]), '--game', pack, ...dataArgs, ...(url ? [] : ['--local']), ...extra()];
  const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'ignore'] });
  let shown = false;
  child.stdout.on('data', (d) => {
    if (shown || !String(d).includes(SHOWN)) return;
    shown = true;
    state.game = 'running';
    push();
    win.hide();
  });
  const over = () => {
    if (!state.game) return;
    state.game = null;
    // Bez okna gry: paczka nie ruszyła albo gra już działa w osobnym .exe.
    state.error = shown ? null : 'start';
    win.show();
    void refresh().then(push);
    void checkServers();
  };
  child.on('error', over);
  child.on('exit', over);
}
/** Próby: port narzędzi dla uruchomionej gry. */
const extra = () => (FAKE && process.env.ULTRAHERO_GAME_ARGS ? process.env.ULTRAHERO_GAME_ARGS.split(' ') : []);

/** Pobieranie z paskiem postępu: gry albo launchera. */
async function download(task, run) {
  stop = new AbortController();
  state.progress = 0;
  state.task = task;
  state.error = null;
  push();
  let sent = 0;
  try {
    await run((p) => {
      state.progress = p;
      if (Date.now() - sent < 100 && p < 1) return;
      sent = Date.now();
      push();
    }, stop.signal);
    return true;
  } catch (e) {
    if (!stop.signal.aborted) state.error = e.code === 'damaged' || e.code === 'space' ? e.code : 'network';
    return false;
  } finally {
    state.progress = state.task = null;
  }
}

async function update() {
  if (!offered || state.progress !== null || state.game) return;
  const pack = offered;
  if (await download('game', (progress, signal) => install(pack, gamesDir(), progress, signal))) {
    own.version = null; // po aktualizacji GRAJ uruchamia najnowszą
    writeJson(ownFile, own);
  }
  await refresh();
  push();
  void checkServers();
}

/** Nowy launcher podmienia ten i uruchamia się w tym samym folderze (selfupdate.mjs). */
async function updateLauncher() {
  if (!newLauncher || state.progress !== null || state.game) return;
  const pack = newLauncher;
  let exe = null;
  const ok = await download('launcher', async (progress, signal) => {
    exe = await prepare(pack, besideDir(), process.execPath, progress, signal);
  });
  if (!ok) return push();
  spawn(exe, ['--finish-update', process.execPath, String(process.pid), ...dataArgs], { detached: true, stdio: 'ignore' }).unref();
  app.exit(0);
}

/** Rozmiar, dla którego narysowano okno; reszta to powiększenie. */
const WIDTH = 960, HEIGHT = 600;
const SETTABLE = {
  scene: (v) => ['profile', '3d', 'still'].includes(v),
  fullscreen: (v) => typeof v === 'boolean',
};
/** Obraz na tym komputerze: `Display` w src/settings.ts, w pliku gry pod `display`. Gra uzupełnia to, czego tu brak. */
const DISPLAY = {
  quality: (v) => ['auto', 'high', 'medium', 'low', 'own'].includes(v),
  tested: (v) => ['', 'high', 'medium', 'low'].includes(v),
  crowd: (v) => ['full', 'half', 'front', 'none'].includes(v),
  dancers: (v) => typeof v === 'boolean',
  backShots: (v) => typeof v === 'boolean',
  stageLights: (v) => ['all', 'few'].includes(v),
  smoothing: (v) => [0, 2, 4].includes(v),
  sceneDetail: (v) => ['auto', 'full', 'medium', 'low'].includes(v),
  frameLimit: (v) => v === 0 || (Number.isInteger(v) && v >= 30 && v <= 1000),
  showFps: (v) => typeof v === 'boolean',
  fpsPlace: (v) => ['track', 'tl', 'top', 'tr', 'bl', 'bottom', 'br'].includes(v),
  models3D: (v) => typeof v === 'boolean',
};

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  if (besideDir() && (process.argv.includes('--updated') || existsSync(join(updateDir(besideDir()), 'new')))) void clean(besideDir());
  readLinks();
  // Okno i napisy rosną razem z ekranem (ok. 2/3 wysokości) albo z rozmiarem, który gracz sam ustawi.
  const area = screen.getPrimaryDisplay().workAreaSize;
  const most = Math.min((area.width - 40) / WIDTH, (area.height - 60) / HEIGHT);
  const zoom = Math.max(0.8, Math.min(most, own.zoom ?? Math.max(1, (area.height * 0.66) / HEIGHT)));
  win = new BrowserWindow({
    width: Math.round(WIDTH * zoom),
    height: Math.round(HEIGHT * zoom),
    minWidth: 780,
    minHeight: 500,
    useContentSize: true,
    maximizable: false,
    fullscreenable: false,
    backgroundColor: '#070b1c',
    title: 'Ultra Hero Launcher',
    icon: join(here, '..', '..', 'electron', 'icon.png'),
    webPreferences: { preload: join(here, 'preload.cjs'), contextIsolation: true, sandbox: true, zoomFactor: zoom },
  });
  const fit = () => {
    const [w, h] = win.getContentSize();
    const now = Math.min(w / WIDTH, h / HEIGHT);
    win.webContents.setZoomFactor(now);
    return now;
  };
  win.on('resize', fit);
  win.on('resized', () => {
    own.zoom = Math.round(fit() * 100) / 100;
    writeJson(ownFile, own);
  });
  win.webContents.on('did-finish-load', fit);

  ipcMain.handle('state', () => view());
  ipcMain.handle('check', () => Promise.all([check(), checkServers()]).then(() => {}));
  ipcMain.handle('play', (_e, url) => start(typeof url === 'string' ? url : null));
  ipcMain.handle('update', () => update());
  ipcMain.handle('update-launcher', () => updateLauncher());
  ipcMain.handle('cancel', () => stop?.abort());
  ipcMain.handle('language', (_e, language) => {
    if (language !== 'pl' && language !== 'en') return;
    state.language = own.language = language;
    writeJson(ownFile, own);
    push();
  });
  ipcMain.handle('set', (_e, values) => {
    if (state.game || !values || typeof values !== 'object') return;
    const now = readJson(gameFile, GAME);
    for (const [key, value] of Object.entries(values)) {
      if (Object.hasOwn(DISPLAY, key) && DISPLAY[key](value)) now.display = { ...now.display, [key]: value };
      else if (Object.hasOwn(SETTABLE, key) && SETTABLE[key](value)) now[key] = value;
    }
    writeJson(gameFile, now);
    push();
  });
  // Adres, który teraz nie odpowiada, też można zapisać: serwer testowy bywa wyłączony.
  ipcMain.handle('add-server', async (_e, raw, name) => {
    if (state.game) return { ok: false, error: 'game' };
    const list = addressesOf(raw);
    if (!list.length) return { ok: false, error: 'bad-url' };
    let url = list[0], answers = false;
    for (const origin of list) {
      if (!(await askServer(origin)).ok) continue;
      url = origin;
      answers = true;
      break;
    }
    if (state.game) return { ok: false, error: 'game' };
    const config = readJson(gameFile, GAME), servers = serversOf(config);
    if (servers.some((s) => s.url === url)) return { ok: false, error: 'known' };
    if (servers.length >= MAX_SERVERS) return { ok: false, error: 'full' };
    writeJson(gameFile, withServers(config, [...servers, { url, name: nameOf(name), play: 'local' }]));
    void checkServers();
    return { ok: true, answers };
  });
  /** Nazwa albo „skąd brać grę” jednego serwera; null usuwa go z listy. */
  ipcMain.handle('set-server', (_e, url, values) => {
    if (state.game) return;
    const config = readJson(gameFile, GAME), servers = serversOf(config);
    if (!servers.some((s) => s.url === url)) return;
    const change = (s) => ({ ...s, ...(typeof values?.name === 'string' ? { name: nameOf(values.name) } : {}), ...(['local', 'server'].includes(values?.play) ? { play: values.play } : {}) });
    writeJson(gameFile, withServers(config, values === null ? servers.filter((s) => s.url !== url) : servers.map((s) => (s.url === url ? change(s) : s))));
    if (values === null) delete state.servers[url];
    push();
  });
  /** Bez argumentu dodaje foldery z okna wyboru, z numerem usuwa jeden z listy. */
  ipcMain.handle('songs', async (_e, drop) => {
    if (state.game) return;
    let picked = [];
    if (!Number.isInteger(drop)) {
      const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'multiSelections'] });
      if (r.canceled) return;
      picked = r.filePaths;
    }
    const config = readJson(gameFile, GAME), dirs = foldersOf(config).filter((_d, i) => i !== drop);
    writeJson(gameFile, { ...config, ...foldersConfig(picked.reduce(addFolder, dirs)) });
    push();
  });
  ipcMain.handle('version', (_e, wanted) => {
    if (state.game || !state.games.some((g) => g.version === wanted)) return;
    own.version = wanted === state.games[0].version ? null : wanted;
    writeJson(ownFile, own);
    void refresh().then(push).then(checkServers);
  });
  ipcMain.handle('remove', async (_e, wanted) => {
    if (state.game || state.progress !== null || !state.games.some((g) => g.version === wanted)) return;
    await remove(gamesDir(), wanted).catch(() => {});
    if (own.version === wanted) {
      own.version = null;
      writeJson(ownFile, own);
    }
    await refresh();
    push();
    void checkServers();
  });
  ipcMain.handle('shortcut', (_e, where, on) => {
    if (process.platform !== 'win32' || !app.isPackaged) return;
    setLink(where, !!on);
    push();
  });
  ipcMain.handle('asked', () => {
    own.askedLinks = true;
    writeJson(ownFile, own);
    readLinks();
    push();
  });
  // Strona ma tylko te odnośniki; adresów z okna launcher nie przyjmuje.
  ipcMain.handle('page', (_e, which) => {
    const url = which === 'repo' ? REPO : which === 'forge' ? `${REPO}/releases?q=forge&expanded=true` : which === 'launcher' ? state.launcher?.page : which === 'offer' ? state.offer?.page : null;
    void shell.openExternal(url?.startsWith(REPO) ? url : PAGE);
  });
  ipcMain.on('quit', () => app.quit());

  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  void win.loadFile(join(here, '..', 'dist', 'index.html'));
  void refresh().then(push).then(() => Promise.all([check(), checkServers()]));
  app.on('second-instance', () => {
    if (state.game === 'running') return;
    win.show();
    if (win.isMinimized()) win.restore();
    win.focus();
  });
});
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => stop?.abort());
