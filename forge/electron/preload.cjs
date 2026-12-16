// Ultra Hero Chart Forge: most między oknem a procesem głównym.
// SPDX-License-Identifier: GPL-3.0-or-later
const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('forge', {
  config: () => ipcRenderer.invoke('config'),
  setConfig: (patch) => ipcRenderer.invoke('set-config', patch),
  pickFolder: (title) => ipcRenderer.invoke('pick-folder', title),
  openPath: (p) => ipcRenderer.invoke('open-path', p),
  scan: (root) => ipcRenderer.invoke('scan', root),
  forge: (opts) => ipcRenderer.invoke('forge', opts),
  onProgress: (fn) => ipcRenderer.on('progress', (_e, p) => fn(p)),
  pathForFile: (file) => webUtils.getPathForFile(file),
});
