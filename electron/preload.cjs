// Most między grą a aplikacją: wybór folderu z utworami i pełny ekran okna.
// SPDX-License-Identifier: GPL-3.0-or-later
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ultraHeroDesktop', {
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
  clearFolder: () => ipcRenderer.invoke('clear-folder'),
  getFullscreen: () => ipcRenderer.sendSync('get-fullscreen'),
  setFullscreen: (on) => ipcRenderer.invoke('set-fullscreen', !!on),
});

// Zmiana pełnego ekranu (też z F11): gra odświeża ustawienia.
ipcRenderer.on('fullscreen-changed', () => window.dispatchEvent(new Event('ultrahero-fullscreen')));
