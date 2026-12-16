// Most między grą a aplikacją: wybór folderu z utworami, pełny ekran okna, serwer gry
// i gitary Xbox One z GameInput (stan w JSON, gra robi z nich wirtualne pady).
// SPDX-License-Identifier: GPL-3.0-or-later
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ultraHeroDesktop', {
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
  clearFolder: () => ipcRenderer.invoke('clear-folder'),
  getFullscreen: () => ipcRenderer.sendSync('get-fullscreen'),
  setFullscreen: (on) => ipcRenderer.invoke('set-fullscreen', !!on),
  getServer: () => ipcRenderer.sendSync('get-server'),
  setServer: (url) => ipcRenderer.invoke('set-server', url),
  guitarsAvailable: () => ipcRenderer.sendSync('guitar-available'),
  quit: () => ipcRenderer.send('quit'),
  onGuitars: (cb) => {
    ipcRenderer.on('guitars', (_e, json) => cb(json));
  },
});

// Zmiana pełnego ekranu (też z F11): gra odświeża ustawienia.
ipcRenderer.on('fullscreen-changed', () => window.dispatchEvent(new Event('ultrahero-fullscreen')));
