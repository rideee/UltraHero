// Okno launchera: wersje, pobieranie, ustawienia komputera i start gry (docs/plan-launcher.md).
// SPDX-License-Identifier: GPL-3.0-or-later
import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mismatch } from '../../server/compat.mjs';
import { ENGINE } from './engine.mjs';
import { findPack, install, installed, newer, packBeside, sortReleases } from './packs.mjs';
import { besideDir, dataArgs, dataDir, gamesDir, ownDir } from './places.mjs';
import { SHOWN } from './play.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const version = app.isPackaged ? app.getVersion() : JSON.parse(readFileSync(join(here, '..', 'electron-builder.json'), 'utf8')).extraMetadata.version;
// Od tej chwili pobrane paczki .asar są dla launchera zwykłymi plikami.
process.noAsar = true;

const PAGE = 'https://github.com/rideee/UltraHero/releases';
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
const GAME = { songsDir: null, fullscreen: false, server: null, play: 'server', scene: 'profile' };
const ownFile = join(ownDir(), 'launcher.json');
const own = readJson(ownFile, { language: null, version: null });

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
  error: null,
  /** null, 'starting', 'running'. */
  game: null,
  server: null,
};
let offered = null;
let win = null;
let stop = null;
const push = () => win && !win.isDestroyed() && win.webContents.send('state', view());
const view = () => ({ ...state, config: readJson(gameFile, GAME) });

const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'UltraHero-Launcher' };
async function fetchJson(url) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { code: res.status === 403 || res.status === 429 ? 'limit' : 'network' });
  return res.json();
}

async function refresh() {
  state.games = (await installed(gamesDir())).filter((g) => g.engine <= ENGINE).map(({ version, compat }) => ({ version, compat }));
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
    state.launcher = launcher && newer(launcher.version, version) > 0 ? launcher : null;
  } catch (e) {
    state.checkError = e.code === 'limit' ? 'limit' : 'network';
  }
  state.checking = false;
  await refresh();
  push();
}

const cleanServer = (raw) => {
  try {
    const text = String(raw ?? '').trim();
    const u = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    return /^https?:$/.test(u.protocol) ? u.origin : null;
  } catch {
    return null;
  }
};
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
async function checkServer() {
  const { server } = readJson(gameFile, GAME);
  state.server = server ? { url: server, ok: null } : null;
  push();
  if (!server) return;
  const got = await askServer(server);
  if (state.server?.url !== server) return;
  const compat = state.games.find((g) => g.version === state.current)?.compat;
  state.server = { url: server, ok: got.ok, version: got.version ?? null, fits: got.ok && compat ? mismatch(got.compat, compat) === null : null };
  push();
}

function start(local) {
  if (state.game || state.progress !== null || !state.current) return;
  const pack = join(gamesDir(), `${state.current}.asar`);
  if (!existsSync(pack)) return void refresh().then(push);
  state.game = 'starting';
  state.error = null;
  push();
  const args = [...(app.isPackaged ? [] : [join(here, 'main.mjs')]), '--game', pack, ...dataArgs, ...(local ? ['--local'] : []), ...extra()];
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
    void checkServer();
  };
  child.on('error', over);
  child.on('exit', over);
}
/** Próby: port narzędzi dla uruchomionej gry. */
const extra = () => (FAKE && process.env.ULTRAHERO_GAME_ARGS ? process.env.ULTRAHERO_GAME_ARGS.split(' ') : []);

async function update() {
  if (!offered || state.progress !== null || state.game) return;
  const pack = offered;
  stop = new AbortController();
  state.progress = 0;
  state.error = null;
  push();
  let sent = 0;
  try {
    await install(pack, gamesDir(), (p) => {
      state.progress = p;
      if (Date.now() - sent < 100 && p < 1) return;
      sent = Date.now();
      push();
    }, stop.signal);
    own.version = null; // po aktualizacji GRAJ uruchamia najnowszą
    writeJson(ownFile, own);
  } catch (e) {
    if (!stop.signal.aborted) state.error = e.code === 'damaged' || e.code === 'space' ? e.code : 'network';
  }
  state.progress = null;
  await refresh();
  push();
  void checkServer();
}

const SETTABLE = {
  play: (v) => v === 'local' || v === 'server',
  scene: (v) => ['profile', '3d', 'still'].includes(v),
  fullscreen: (v) => typeof v === 'boolean',
};

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 960,
    height: 600,
    useContentSize: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    backgroundColor: '#070b1c',
    title: 'Ultra Hero Launcher',
    icon: join(here, '..', '..', 'electron', 'icon.png'),
    webPreferences: { preload: join(here, 'preload.cjs'), contextIsolation: true, sandbox: true },
  });

  ipcMain.handle('state', () => view());
  ipcMain.handle('check', () => Promise.all([check(), checkServer()]).then(() => {}));
  ipcMain.handle('play', (_e, local) => start(!!local));
  ipcMain.handle('update', () => update());
  ipcMain.handle('cancel', () => stop?.abort());
  ipcMain.handle('language', (_e, language) => {
    if (language !== 'pl' && language !== 'en') return;
    state.language = own.language = language;
    writeJson(ownFile, own);
    push();
  });
  ipcMain.handle('set', (_e, key, value) => {
    if (state.game || !SETTABLE[key]?.(value)) return;
    writeJson(gameFile, { ...readJson(gameFile, GAME), [key]: value });
    push();
  });
  ipcMain.handle('server', async (_e, raw) => {
    if (state.game) return { ok: false, error: 'game' };
    let server = null;
    if (String(raw ?? '').trim()) {
      server = cleanServer(raw);
      if (!server) return { ok: false, error: 'bad-url' };
      if (!(await askServer(server)).ok) return { ok: false, error: 'no-answer' };
    }
    writeJson(gameFile, { ...readJson(gameFile, GAME), server });
    await checkServer();
    push();
    return { ok: true };
  });
  ipcMain.handle('songs', async (_e, clear) => {
    if (state.game) return;
    let songsDir = null;
    if (!clear) {
      const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
      if (r.canceled || !r.filePaths[0]) return;
      songsDir = r.filePaths[0];
    }
    writeJson(gameFile, { ...readJson(gameFile, GAME), songsDir });
    push();
  });
  ipcMain.handle('version', (_e, wanted) => {
    if (state.game || !state.games.some((g) => g.version === wanted)) return;
    own.version = wanted === state.games[0].version ? null : wanted;
    writeJson(ownFile, own);
    void refresh().then(push).then(checkServer);
  });
  // Strona ma tylko te trzy odnośniki; adresów z okna launcher nie przyjmuje.
  ipcMain.handle('page', (_e, which) => {
    const url = which === 'launcher' ? state.launcher?.page : which === 'offer' ? state.offer?.page : null;
    void shell.openExternal(url?.startsWith(PAGE) ? url : PAGE);
  });
  ipcMain.on('quit', () => app.quit());

  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  void win.loadFile(join(here, '..', 'dist', 'index.html'));
  void refresh().then(push).then(() => Promise.all([check(), checkServer()]));
  app.on('second-instance', () => {
    if (state.game === 'running') return;
    win.show();
    if (win.isMinimized()) win.restore();
    win.focus();
  });
});
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => stop?.abort());
