// Most między grą a aplikacją: tylko wybór folderu z utworami.
// SPDX-License-Identifier: GPL-3.0-or-later
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ultraHeroDesktop', {
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
  clearFolder: () => ipcRenderer.invoke('clear-folder'),
});
