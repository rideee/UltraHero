// Ultra Hero: aplikacja na komputer (Electron). Uruchamia ten sam serwer co Docker (tryb local)
// na 127.0.0.1 i pokazuje grę we własnym oknie. Folder z utworami gracz wybiera w grze.
// SPDX-License-Identifier: GPL-3.0-or-later
import { app, BrowserWindow, dialog, ipcMain, shell, Menu } from 'electron';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../server/server.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
// Stały port: ustawienia i zapisane utwory przeglądarki są przypisane do adresu (z portem).
const PORTS = [47821, 47822, 47823, 47824, 0];

const configFile = () => join(app.getPath('userData'), 'config.json');
let config = { songsDir: null, fullscreen: false };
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
      return await startServer({ mode: 'local', songsDir: () => config.songsDir, distDir: join(root, 'dist'), port, host: '127.0.0.1', version, dataDir: join(app.getPath('userData'), 'data') });
    } catch (e) {
      if (e.code !== 'EADDRINUSE') throw e;
    }
  }
}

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
    webPreferences: { preload: join(here, 'preload.cjs'), contextIsolation: true, sandbox: true },
  });

  ipcMain.handle('pick-folder', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Folder z utworami (np. Songs z Clone Hero)', properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    config.songsDir = r.filePaths[0];
    saveConfig();
    return config.songsDir;
  });
  ipcMain.handle('clear-folder', () => {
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

  // F11 pełny ekran, F12 narzędzia (do zgłaszania błędów).
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    } else if (input.key === 'F12') {
      win.webContents.toggleDevTools();
      e.preventDefault();
    }
  });
  // Linki (np. do repozytorium) otwieramy w zwykłej przeglądarce.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  await win.loadURL(`http://127.0.0.1:${server.port}/`);
  app.on('second-instance', () => {
    if (win.isMinimized()) win.restore();
    win.focus();
  });
});

app.on('window-all-closed', () => app.quit());
