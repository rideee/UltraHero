// Ultra Hero: aplikacja na komputer (Electron). Uruchamia ten sam serwer co Docker (tryb local)
// na 127.0.0.1 i pokazuje grę we własnym oknie. Folder z utworami gracz wybiera w grze.
// SPDX-License-Identifier: GPL-3.0-or-later
import { app, BrowserWindow, dialog, ipcMain, shell, Menu } from 'electron';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../server/server.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
// Stały port: ustawienia i zapisane utwory przeglądarki są przypisane do adresu (z portem).
const PORTS = [47821, 47822, 47823, 47824, 0];

const configFile = () => join(app.getPath('userData'), 'config.json');
// server: adres serwera gry (np. domowego) albo null = serwer na tym komputerze (autor 2026-12-13).
let config = { songsDir: null, fullscreen: false, server: null };
function loadConfig() {
  try {
    config = { ...config, ...JSON.parse(readFileSync(configFile(), 'utf8')) };
    if (config.songsDir && !existsSync(config.songsDir)) config.songsDir = null;
  } catch {
    /* pierwsze uruchomienie */
  }
}
const saveConfig = () => writeFileSync(configFile(), JSON.stringify(config, null, 2));

async function start() {
  const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
  for (const port of PORTS) {
    try {
      return await startServer({ mode: 'local', songsDir: () => config.songsDir, distDir: join(root, 'dist'), port, host: '127.0.0.1', version, dataDir: join(app.getPath('userData'), 'data'), singerLookup: true });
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

/** Czy pod adresem jest serwer Ultra Hero (`/api/info`). */
async function checkServer(origin) {
  try {
    const res = await fetch(`${origin}/api/info`, { signal: AbortSignal.timeout(6000), cache: 'no-store' });
    const info = await res.json();
    return info?.app === 'ultrahero' ? null : 'not-ultrahero';
  } catch (e) {
    return String(e?.cause?.code ?? e?.name ?? e?.message ?? e);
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
const isGuitarLike = (d) => (d.kinds & GI_BUTTONS) !== 0 && (d.kinds & GI_GAMEPAD) === 0;

if (!app.requestSingleInstanceLock()) app.quit();

app.whenReady().then(async () => {
  loadConfig();
  Menu.setApplicationMenu(null);
  const server = await start();
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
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

  const localUrl = `http://127.0.0.1:${server.port}`;
  const localFrame = (e) => (e.senderFrame?.origin ?? '') === localUrl;

  // Serwer gry: zapisany adres albo ten komputer; niedostępny serwer = ten komputer i komunikat w grze.
  let serverDown = null;
  let target = localUrl;
  if (config.server) {
    const err = await checkServer(config.server);
    if (err) serverDown = { server: config.server, error: err };
    else target = config.server;
  }
  ipcMain.on('get-server', (e) => (e.returnValue = { server: config.server, current: new URL(e.sender.getURL() || localUrl).origin, local: localUrl, down: serverDown }));
  ipcMain.handle('set-server', async (_e, raw) => {
    if (raw === null || raw === '') {
      config.server = null;
      saveConfig();
      serverDown = null;
      void win.loadURL(`${localUrl}/`);
      return { ok: true };
    }
    const origin = cleanServerUrl(raw);
    if (!origin) return { ok: false, error: 'bad-url' };
    const err = await checkServer(origin);
    if (err) return { ok: false, error: err };
    config.server = origin;
    saveConfig();
    serverDown = null;
    void win.loadURL(`${origin}/`);
    return { ok: true };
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
    const r = await dialog.showOpenDialog(win, { title: 'Folder z utworami (np. Songs z Clone Hero)', properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    config.songsDir = r.filePaths[0];
    saveConfig();
    return config.songsDir;
  });
  ipcMain.handle('clear-folder', (e) => {
    if (!localFrame(e)) return;
    config.songsDir = null;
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
  ipcMain.on('quit', () => app.quit());
  // F11 pełny ekran, F5 odświeżenie, F12 narzędzia (do zgłaszania błędów).
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    } else if (input.key === 'F5') {
      // Odświeżenie gry (autor 2026-12-16), jak w przeglądarce.
      win.webContents.reload();
      e.preventDefault();
    } else if (input.key === 'F12') {
      win.webContents.toggleDevTools();
      e.preventDefault();
    }
  });
  // Okno zostaje przy grze: inne adresy otwieramy w zwykłej przeglądarce.
  win.webContents.on('will-navigate', (e, url) => {
    const origin = new URL(url).origin;
    if (origin === localUrl || origin === config.server) return;
    e.preventDefault();
    if (/^https?:/.test(url)) void shell.openExternal(url);
  });
  // Linki (np. do repozytorium) otwieramy w zwykłej przeglądarce.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  await win.loadURL(`${target}/`);
  app.on('second-instance', () => {
    if (win.isMinimized()) win.restore();
    win.focus();
  });
});

app.on('window-all-closed', () => app.quit());
