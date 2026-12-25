// Ultra Hero Chart Forge: osobna aplikacja (Electron) do poprawiania plików utworów (poziomy, trudność, długość)
// do chartów w bibliotece (foldery z notes.mid / notes.chart i pliki .sng). Autor 2026-12-16.
// SPDX-License-Identifier: GPL-3.0-or-later
import { app, BrowserWindow, dialog, ipcMain, shell, Menu } from 'electron';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixSong, forgeSong, isInside, metaValues, scanLibrary } from '../dist/core.mjs';

const here = dirname(fileURLToPath(import.meta.url));
// Własny numer wersji narzędzia (extraMetadata w forge/electron-builder.json); w trybie dev z tego pliku.
const VERSION = app.isPackaged ? app.getVersion() : JSON.parse(readFileSync(join(here, '..', 'electron-builder.json'), 'utf8')).extraMetadata.version;
const configFile = () => join(app.getPath('userData'), 'config.json');
let config = { root: null, outDir: null, mode: 'copy', backup: true };
try {
  config = { ...config, ...JSON.parse(readFileSync(configFile(), 'utf8')) };
} catch {
  /* pierwsze uruchomienie */
}
const saveConfig = () => writeFileSync(configFile(), JSON.stringify(config, null, 2));

/** Wynik ostatniego skanu (rel → utwór) dla generowania. */
let lastScan = { root: null, items: new Map() };
let busy = false;

function createWindow() {
  const win = new BrowserWindow({
    width: 1240,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#070b1c',
    title: 'Ultra Hero Chart Forge',
    icon: join(here, 'icon.png'),
    webPreferences: { preload: join(here, 'preload.cjs'), contextIsolation: true, nodeIntegration: false },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(join(here, '..', 'dist', 'app', 'index.html'));
  win.webContents.on('before-input-event', (_e, input) => {
    if (input.type === 'keyDown' && input.key === 'F12') win.webContents.toggleDevTools();
  });
  // Linki zewnętrzne (GitHub) w przeglądarce.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
}

ipcMain.handle('config', () => ({ ...config, version: VERSION }));
ipcMain.handle('set-config', (_e, patch) => {
  config = { ...config, ...patch };
  saveConfig();
});
ipcMain.handle('pick-folder', async (e, title) => {
  const r = await dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender), { title, properties: ['openDirectory', 'createDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle('open-path', (_e, p) => shell.openPath(p));

ipcMain.handle('scan', async (e, root) => {
  if (busy) throw new Error('busy');
  busy = true;
  try {
    const { items, zips } = await scanLibrary(root, (done, total) => e.sender.send('progress', { phase: 'scan', done, total }));
    lastScan = { root, items: new Map(items.map((i) => [i.rel, i])) };
    return { items, zips };
  } finally {
    busy = false;
  }
});

ipcMain.handle('forge', async (e, { root, jobs, mode, outDir, backup }) => {
  if (busy) throw new Error('busy');
  if (root !== lastScan.root) throw new Error('rescan');
  if (mode === 'copy') {
    if (!outDir) throw new Error('noOutDir');
    if (isInside(root, outDir) || isInside(outDir, root)) throw new Error('outInsideRoot');
  }
  busy = true;
  try {
    const results = [];
    let done = 0;
    for (const { rel, values } of jobs) {
      const item = lastScan.items.get(rel);
      if (!item) continue;
      const opt = { root, mode, outDir, backup };
      const r = await (values ? fixSong(item, metaValues(values), opt) : forgeSong(item, opt));
      results.push(r);
      e.sender.send('progress', { phase: 'forge', done: ++done, total: jobs.length, result: r });
    }
    return results;
  } finally {
    busy = false;
  }
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
