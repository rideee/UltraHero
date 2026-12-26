// Ultra Hero: aplikacja na komputer (Electron). Uruchamia ten sam serwer co Docker (tryb local)
// na 127.0.0.1 i pokazuje grę we własnym oknie. Folder z utworami gracz wybiera w grze.
// SPDX-License-Identifier: GPL-3.0-or-later
import { DISCORD_APP, DiscordStatus } from './discord.mjs';
import { app, BrowserWindow, dialog, ipcMain, screen, shell, Menu } from 'electron';
import { savedBounds } from './window.mjs';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { constants, setPriority } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SongCache } from '../server/songCache.mjs';
import { startServer } from '../server/server.mjs';
import { compat, mismatch } from '../server/compat.mjs';
import { addFolder, foldersConfig, foldersOf } from '../server/folders.mjs';
import { bring, emptyState, keep } from './storage.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
// Stały port: ustawienia i zapisane utwory przeglądarki są przypisane do adresu (z portem).
const PORTS = [47821, 47822, 47823, 47824, 0];
// Druga strona tej samej gry: pliki z aplikacji, a /api/… z ustawionego serwera (0.5.64). Osobny port = osobna pamięć.
const RELAY_PORTS = [47831, 47832, 47833, 47834, 0];

const configFile = () => join(app.getPath('userData'), 'config.json');
// server: adres serwera gry (np. domowego) albo null = serwer na tym komputerze (autor 2026-12-13).
// play: skąd brać grę przy ustawionym serwerze: 'local' (gra z tego komputera, domyślnie od 0.5.67) albo 'server' (cała strona z serwera).
// scene: scena na tym komputerze: 'profile' (tło z profilu gracza), '3d' albo 'still' (statyczny obraz, 0.5.66).
// display: obraz na tym komputerze (0.5.71, `Display` w src/settings.ts); brak = gra jeszcze go nie zapisała.
// Ten sam plik czyta i zapisuje launcher (launcher/electron/launcher.mjs), zanim uruchomi grę.
let config = { songsDir: null, songsDirs: [], fullscreen: false, server: null, play: 'local', scene: 'profile' };
// Launcher: GRAJ LOKALNIE. To jedno uruchomienie bez serwera, zapisany adres zostaje.
let alone = process.argv.includes('--local');
const serverNow = () => (alone ? null : config.server);
/** Odłączony dysk nie kasuje wyboru: folder wróci do gry razem z nim. */
const songFolders = () => {
  const dirs = foldersOf(config);
  return dirs.some((d) => existsSync(d)) ? dirs : null;
};
function loadConfig() {
  try {
    config = { ...config, ...JSON.parse(readFileSync(configFile(), 'utf8')) };
  } catch {
    /* pierwsze uruchomienie */
  }
}
const saveConfig = () => writeFileSync(configFile(), JSON.stringify(config, null, 2));

// Ustawienia i zalogowane profile dla obu adresów gry z serwera (electron/storage.mjs).
const storageFile = () => join(app.getPath('userData'), 'storage.json');
let stored = emptyState();
function loadStored() {
  try {
    const s = JSON.parse(readFileSync(storageFile(), 'utf8'));
    if (s && typeof s.servers === 'object' && s.servers) stored = { ...emptyState(), ...s };
  } catch {
    /* jeszcze nic */
  }
}
const saveStored = () => {
  try {
    writeFileSync(storageFile(), JSON.stringify(stored));
  } catch (e) {
    console.warn('Nie zapisano pamięci gry:', e?.message ?? e);
  }
};

const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
async function start(ports, options) {
  for (const port of ports) {
    try {
      return await startServer({ distDir: join(root, 'dist'), port, host: '127.0.0.1', version, ...options });
    } catch (e) {
      if (e.code !== 'EADDRINUSE') throw e;
    }
  }
}

/** Adres serwera: tylko http(s), bez ścieżki; null = zły. */
function cleanServerUrl(raw) {
  try {
    const text = String(raw ?? '').trim();
    const u = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.origin : null;
  } catch {
    return null;
  }
}

/** Pyta serwer Ultra Hero (`/api/info`): { info } albo { error }. */
async function askServer(origin) {
  try {
    const res = await fetch(`${origin}/api/info`, { signal: AbortSignal.timeout(6000), cache: 'no-store' });
    const info = await res.json();
    return info?.app === 'ultrahero' ? { info } : { error: 'not-ultrahero' };
  } catch (e) {
    return { error: String(e?.cause?.code ?? e?.name ?? e?.message ?? e) };
  }
}

// Gitary Xbox One (Rock Band 4, Guitar Hero Live) przez GameInput: tylko proces z aktywnym oknem dostaje
// ich dane, więc czyta je główny proces aplikacji (moduł natywny) i podaje grze (autor 2026-12-13).
function loadGameInput() {
  if (process.platform !== 'win32') return null;
  try {
    const file = join(root, 'native', 'gameinput', 'build', 'gameinput.node').replace('app.asar', 'app.asar.unpacked');
    const mod = createRequire(import.meta.url)(file);
    return mod.status().ok ? mod : null;
  } catch (e) {
    console.warn('GameInput niedostępny:', e?.message ?? e);
    return null;
  }
}

/** Kontrolery do przekazania grze: mają przyciski, a nie są zwykłymi padami, klawiaturą ani myszą. */
const GI_BUTTONS = 0x4;
const GI_GAMEPAD = 0x40000;
/** Gitary Xbox One znane grze (`src/input/knownGuitars.ts`): przechodzą zawsze. */
const GI_GUITARS = new Set(['0738:4161', '0e6f:0170', '0e6f:0248', '3651:4161', '3958:4161']);
const hex4 = (n) => n.toString(16).padStart(4, '0');
const isGuitarLike = (d) => GI_GUITARS.has(`${hex4(d.vid)}:${hex4(d.pid)}`) || ((d.kinds & GI_BUTTONS) !== 0 && (d.kinds & GI_GAMEPAD) === 0);
/** Gitary PS4 i PS5: gra czyta je przez WebHID, w aplikacji bez pytania. */
const HID_GUITARS = new Set(['0738:8261', '0e6f:0173', '0e6f:024a', '3651:1500', '3651:5500', '0e6f:0249', '3651:1600', '3651:5600']);

// Laptop z dwiema kartami: gra ma iść na mocniejszej, bo Windows sam wybiera oszczędną (0.5.70).
app.commandLine.appendSwitch('force_high_performance_gpu');
// Gra sprząta pamięć sama, pod kurtyną przed utworem (0.5.73): inaczej silnik robi to w pierwszych sekundach grania.
app.commandLine.appendSwitch('js-flags', '--expose-gc');
// Okno bez fokusa oddawało pamięć w trakcie utworu (10 ms przerwy).
app.commandLine.appendSwitch('disable-renderer-backgrounding');
// Zapis zgubionych klatek (0.6.10) rozpoznaje sprzątanie pamięci po spadku jej zajętości; bez tego liczba jest zaokrąglona.
app.commandLine.appendSwitch('enable-precise-memory-info');

if (!app.requestSingleInstanceLock()) app.quit();

app.whenReady().then(async () => {
  loadConfig();
  loadStored();
  Menu.setApplicationMenu(null);
  const server = await start(PORTS, { mode: 'local', songsDir: songFolders, dataDir: join(app.getPath('userData'), 'data'), singerLookup: true });
  const relay = await start(RELAY_PORTS, { mode: 'home', songsDir: () => null, relayTo: serverNow, relayCache: new SongCache(join(app.getPath('userData'), 'songs-cache')) });
  // Okno tam, gdzie gracz je zostawił (0.6.8), o ile ten monitor jest podłączony.
  const place = savedBounds(config.window, screen.getAllDisplays().map((d) => d.workArea));
  const win = new BrowserWindow({
    ...(place ?? { width: 1280, height: 720 }),
    minWidth: 640,
    minHeight: 360,
    backgroundColor: '#0a0818',
    title: 'Ultra Hero',
    icon: join(here, 'icon.png'),
    autoHideMenuBar: true,
    fullscreen: !!config.fullscreen,
    // Bez dławienia w tle (autor 2026-12-16): po powrocie do okna gra nie „budzi się” dziwnie.
    webPreferences: { preload: join(here, 'preload.cjs'), contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  // Drugi raz po utworzeniu: przy monitorach o różnym skalowaniu rozmiar z konstruktora bywa przeliczony źle.
  if (place && !config.fullscreen) win.setBounds(place);
  if (config.window?.maximized && !config.fullscreen) win.maximize();
  let placeTimer = null;
  const rememberPlace = () => {
    if (win.isDestroyed() || win.isMinimized()) return;
    // Pełny ekran nie zmienia zapisanego miejsca zwykłego okna.
    config.window = { ...win.getNormalBounds(), maximized: win.isFullScreen() ? !!config.window?.maximized : win.isMaximized() };
    saveConfig();
  };
  for (const ev of ['resize', 'move', 'maximize', 'unmaximize']) win.on(ev, () => {
    clearTimeout(placeTimer);
    placeTimer = setTimeout(rememberPlace, 400);
  });
  win.on('close', () => {
    clearTimeout(placeTimer);
    rememberPlace();
  });

  // Pierwszeństwo przed programami w tle, gdy gra jest na wierzchu (0.6.11): karta ma zapas, ale klatka, która
  // choć raz czeka na procesor, nie zdąży na swoje odświeżenie monitora.
  const goFirst = (on) => {
    for (const { pid, type } of app.getAppMetrics()) {
      if (type !== 'Browser' && type !== 'GPU' && type !== 'Tab') continue;
      try {
        setPriority(pid, on ? constants.priority.PRIORITY_ABOVE_NORMAL : constants.priority.PRIORITY_NORMAL);
      } catch {
        // Proces właśnie się skończył albo system nie pozwala: gra działa jak dotąd.
      }
    }
  };
  win.on('focus', () => goFirst(true));
  win.on('blur', () => goFirst(false));
  win.webContents.on('did-finish-load', () => goFirst(win.isFocused()));

  win.webContents.session.setDevicePermissionHandler((d) => d.deviceType === 'hid' && HID_GUITARS.has(`${hex4(d.device.vendorId)}:${hex4(d.device.productId)}`));

  const localUrl = `http://127.0.0.1:${server.port}`;
  const localFrame = (e) => (e.senderFrame?.origin ?? '') === localUrl;

  const relayUrl = `http://127.0.0.1:${relay.port}`;

  // Serwer gry: zapisany adres albo ten komputer; niedostępny serwer = ten komputer i komunikat w grze.
  let serverDown = null;
  // Dlaczego gra przyszła z serwera mimo wyboru „z tego komputera” (`mismatch`) i czy serwer ma nowszą grę.
  let refused = null;
  let serverVersion = null;
  /** Adres, z którego wczytać grę, według wyboru gracza i zgodności z serwerem. */
  async function choose() {
    serverDown = refused = serverVersion = null;
    if (!serverNow()) return localUrl;
    const { info, error } = await askServer(config.server);
    if (error) {
      serverDown = { server: config.server, error };
      return localUrl;
    }
    serverVersion = info.version ?? null;
    if (config.play !== 'local') return config.server;
    refused = mismatch(info.compat, compat());
    return refused ? config.server : relayUrl;
  }
  /** Strona w oknie i serwer, dla którego ją wczytano: jej pamięć należy do niego także po zmianie serwera. */
  let shown = null;
  /** Najnowsza pamięć strony przed jej zamknięciem: nowa strona może ruszyć, zanim stara odda swoją. */
  async function flush() {
    if (!shown || new URL(win.webContents.getURL() || localUrl).origin !== shown.page) return;
    const data = await win.webContents.executeJavaScript('Object.fromEntries(Object.entries(localStorage))').catch(() => null);
    if (data) (stored = keep(stored, shown.server, shown.page, data)), saveStored();
  }
  const open = async () => {
    await flush();
    await win.loadURL(`${await choose()}/`);
  };
  const origins = () => [localUrl, relayUrl, serverNow()];

  ipcMain.on('get-server', (e) => {
    const current = new URL(e.sender.getURL() || localUrl).origin;
    e.returnValue = { server: serverNow(), current, local: localUrl, down: serverDown, play: config.play, own: current === relayUrl, refused, version, serverVersion };
  });
  ipcMain.handle('set-server', async (_e, raw) => {
    if (raw === null || raw === '') config.server = null;
    else {
      const origin = cleanServerUrl(raw);
      if (!origin) return { ok: false, error: 'bad-url' };
      const { error } = await askServer(origin);
      if (error) return { ok: false, error };
      config.server = origin;
    }
    alone = false;
    saveConfig();
    void open();
    return { ok: true };
  });
  ipcMain.handle('set-play', async (_e, play) => {
    if (play !== 'local' && play !== 'server') return;
    config.play = play;
    saveConfig();
    if (serverNow()) void open();
  });
  ipcMain.on('get-scene', (e) => (e.returnValue = config.scene));
  ipcMain.handle('set-scene', (_e, scene) => {
    if (!['profile', '3d', 'still'].includes(scene)) return;
    config.scene = scene;
    saveConfig();
  });
  // Strona może być z serwera, więc do pliku trafiają tylko znane nazwy i proste wartości; resztę sprawdza gra.
  const DISPLAY = {
    quality: 'string', tested: 'string', crowd: 'string', dancers: 'boolean', backShots: 'boolean', stageLights: 'string', smoothing: 'number',
    sceneDetail: 'string', frameLimit: 'number', showFps: 'boolean', fpsPlace: 'string', models3D: 'boolean', curve: 'number', halfScene: 'boolean', sceneRate: 'number',
  };
  ipcMain.on('get-display', (e) => (e.returnValue = config.display ?? null));
  ipcMain.handle('set-display', (_e, display) => {
    config.display = Object.fromEntries(
      Object.entries(DISPLAY).filter(([key, type]) => typeof display?.[key] === type && String(display[key]).length < 20).map(([key]) => [key, display[key]]),
    );
    saveConfig();
  });

  // Pamięć gry: strona oddaje ją co chwilę i przy zamykaniu, a przed startem dostaje nowszą z drugiego adresu.
  // Gra z tego komputera bez serwera (localUrl) ma swoją, nikomu jej nie oddaje.
  ipcMain.on('take-storage', (e) => {
    const page = e.senderFrame?.origin;
    shown = serverNow() && (page === config.server || page === relayUrl) ? { page, server: config.server } : null;
    e.returnValue = shown && bring(stored, shown.server, page);
  });
  ipcMain.on('keep-storage', (e, data) => {
    if (shown && e.senderFrame?.origin === shown.page) {
      stored = keep(stored, shown.server, shown.page, data);
      saveStored();
    }
    e.returnValue = true;
  });

  // Gitary z GameInput: stan co ~4 ms, do gry tylko zmiany.
  const gameInput = loadGameInput();
  let lastGuitars = '';
  ipcMain.on('guitar-available', (e) => (e.returnValue = !!gameInput));
  if (gameInput) {
    setInterval(() => {
      let list;
      try {
        list = gameInput.poll().filter(isGuitarLike);
      } catch {
        return;
      }
      const json = JSON.stringify(list.map(({ ts, ...rest }) => rest));
      if (json === lastGuitars) return;
      lastGuitars = json;
      if (!win.isDestroyed()) win.webContents.send('guitars', json);
    }, 4);
    win.webContents.on('did-finish-load', () => {
      if (lastGuitars) win.webContents.send('guitars', lastGuitars);
    });
  }

  ipcMain.handle('pick-folder', async (e) => {
    if (!localFrame(e)) return null;
    const r = await dialog.showOpenDialog(win, { title: 'Folder z utworami (np. Songs z Clone Hero)', properties: ['openDirectory', 'multiSelections'] });
    if (r.canceled || !r.filePaths[0]) return null;
    Object.assign(config, foldersConfig(r.filePaths.reduce(addFolder, foldersOf(config))));
    saveConfig();
    return config.songsDir;
  });
  ipcMain.handle('clear-folder', (e) => {
    if (!localFrame(e)) return;
    Object.assign(config, foldersConfig([]));
    saveConfig();
  });

  // Pełny ekran: przełącznik w ustawieniach gry i F11; stan zapamiętany na następne uruchomienie.
  ipcMain.on('get-fullscreen', (e) => (e.returnValue = win.isFullScreen()));
  ipcMain.handle('set-fullscreen', (_e, on) => win.setFullScreen(!!on));
  const fullscreenChanged = () => {
    config.fullscreen = win.isFullScreen();
    saveConfig();
    win.webContents.send('fullscreen-changed');
  };
  win.on('enter-full-screen', fullscreenChanged);
  win.on('leave-full-screen', fullscreenChanged);

  // Menu WYJDŹ Z GRY.
  const discord = new DiscordStatus();
  ipcMain.on('discord-available', (e) => (e.returnValue = !!DISCORD_APP));
  ipcMain.on('playing', (_e, song) => discord.set(song && typeof song === 'object' ? song : null));
  ipcMain.on('quit', () => app.quit());
  // F11 pełny ekran, F5 odświeżenie, F12 narzędzia (do zgłaszania błędów).
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    } else if (input.key === 'F5') {
      // Odświeżenie gry (autor 2026-12-16), jak w przeglądarce; przy okazji sprawdza, czy serwer dalej pasuje.
      void open();
      e.preventDefault();
    } else if (input.key === 'F12') {
      win.webContents.toggleDevTools();
      e.preventDefault();
    }
  });
  // Okno zostaje przy grze: inne adresy otwieramy w zwykłej przeglądarce.
  win.webContents.on('will-navigate', (e, url) => {
    const origin = new URL(url).origin;
    if (origins().includes(origin)) return;
    e.preventDefault();
    if (/^https?:/.test(url)) void shell.openExternal(url);
  });
  // Linki (np. do repozytorium) otwieramy w zwykłej przeglądarce.
  win.webContents.setWindowOpenHandler(({ url }) => {
    // Strona gracza i panel należą do serwera gry, a nie do pośrednika w aplikacji.
    const out = serverNow() && url.startsWith(`${relayUrl}/`) ? config.server + url.slice(relayUrl.length) : url;
    if (/^https?:/.test(out)) void shell.openExternal(out);
    return { action: 'deny' };
  });
  await open();
  app.on('second-instance', () => {
    if (win.isMinimized()) win.restore();
    win.focus();
  });
});

app.on('window-all-closed', () => app.quit());
