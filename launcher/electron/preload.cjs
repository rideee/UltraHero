// Most między oknem launchera a programem.
// SPDX-License-Identifier: GPL-3.0-or-later
const { contextBridge, ipcRenderer } = require('electron');

const call = (name) => (...args) => ipcRenderer.invoke(name, ...args);
contextBridge.exposeInMainWorld('launcher', {
  state: call('state'),
  onState: (cb) => ipcRenderer.on('state', (_e, s) => cb(s)),
  check: call('check'),
  play: call('play'),
  update: call('update'),
  updateLauncher: call('update-launcher'),
  cancel: call('cancel'),
  set: call('set'),
  addServer: call('add-server'),
  setServer: call('set-server'),
  songs: call('songs'),
  version: call('version'),
  remove: call('remove'),
  shortcut: call('shortcut'),
  asked: call('asked'),
  language: call('language'),
  page: call('page'),
  quit: () => ipcRenderer.send('quit'),
});
