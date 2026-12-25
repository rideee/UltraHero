// Most między grą a aplikacją: wybór folderu z utworami, pełny ekran okna, serwer gry
// i gitary Xbox One z GameInput (stan w JSON, gra robi z nich wirtualne pady).
// SPDX-License-Identifier: GPL-3.0-or-later
const { contextBridge, ipcRenderer } = require('electron');

// Pamięć gry przenoszona między adresem serwera a grą z tego komputera (electron/storage.mjs): przed startem strony.
const GAME_KEYS = /^ultrahero\./;
const SERVER_ONLY = /^ultrahero\.(session|sessions|mainProfile)$/;
function wholeStorage() {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (GAME_KEYS.test(key)) out[key] = localStorage.getItem(key);
  }
  return out;
}
try {
  const news = ipcRenderer.sendSync('take-storage');
  if (news) {
    for (const key of Object.keys(wholeStorage())) if (news.drop === 'all' || SERVER_ONLY.test(key)) localStorage.removeItem(key);
    for (const [key, value] of Object.entries(news.data)) localStorage.setItem(key, value);
  }
  let sent = '';
  const keep = () => {
    const data = wholeStorage(), text = JSON.stringify(data);
    if (text === sent) return;
    sent = text;
    ipcRenderer.sendSync('keep-storage', data);
  };
  keep();
  setInterval(keep, 15000);
  window.addEventListener('pagehide', keep);
} catch (e) {
  console.warn('Ultra Hero: pamięć gry nieprzeniesiona', e);
}

contextBridge.exposeInMainWorld('ultraHeroDesktop', {
  pickFolder: () => ipcRenderer.invoke('pick-folder'),
  clearFolder: () => ipcRenderer.invoke('clear-folder'),
  getFullscreen: () => ipcRenderer.sendSync('get-fullscreen'),
  setFullscreen: (on) => ipcRenderer.invoke('set-fullscreen', !!on),
  getServer: () => ipcRenderer.sendSync('get-server'),
  setServer: (url) => ipcRenderer.invoke('set-server', url),
  setPlay: (from) => ipcRenderer.invoke('set-play', from),
  getScene: () => ipcRenderer.sendSync('get-scene'),
  setScene: (scene) => ipcRenderer.invoke('set-scene', scene),
  getDisplay: () => ipcRenderer.sendSync('get-display'),
  setDisplay: (display) => ipcRenderer.invoke('set-display', display),
  guitarsAvailable: () => ipcRenderer.sendSync('guitar-available'),
  quit: () => ipcRenderer.send('quit'),
  discordAvailable: () => ipcRenderer.sendSync('discord-available'),
  setPlaying: (song) => ipcRenderer.send('playing', song),
  onGuitars: (cb) => {
    ipcRenderer.on('guitars', (_e, json) => cb(json));
  },
});

// Zmiana pełnego ekranu (też z F11): gra odświeża ustawienia.
ipcRenderer.on('fullscreen-changed', () => window.dispatchEvent(new Event('ultrahero-fullscreen')));
