// Lista serwerów w pliku gry (autor 2026-12-25). Gra zna tylko jeden serwer (`server`, `play`), więc launcher wpisuje
// tam wybrany tuż przed startem, a całą listę trzyma obok, w `servers`. Działa to też ze starszymi wersjami gry.
// SPDX-License-Identifier: GPL-3.0-or-later
export const MAX_SERVERS = 8;
export const MAX_NAME = 24;

const originOf = (raw) => {
  try {
    const u = new URL(raw);
    return /^https?:$/.test(u.protocol) ? u.origin : null;
  } catch {
    return null;
  }
};
/** Adres w sieci domowej albo na tym komputerze: tam zwykle nie ma HTTPS. */
const HOME = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|[^.:/]+(:|\/|$))/i;

/** Adresy do sprawdzenia, od najbardziej prawdopodobnego; pusta lista = to nie jest adres. */
export function addressesOf(raw) {
  const text = String(raw ?? '').trim();
  if (!text || /\s/.test(text)) return [];
  const list = /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? [text] : (HOME.test(text) ? ['http', 'https'] : ['https', 'http']).map((p) => `${p}://${text}`);
  return list.map(originOf).filter(Boolean);
}

export const nameOf = (raw) => String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
const playOf = (v) => (v === 'server' ? 'server' : 'local');

/** Serwery z pliku gry. Bieżący serwer mógł zmienić się w grze, więc jego adres i sposób grania są ważniejsze niż lista. */
export function serversOf(config) {
  const out = [];
  for (const s of Array.isArray(config.servers) ? config.servers : []) {
    const url = originOf(s?.url);
    if (url && !out.some((o) => o.url === url)) out.push({ url, name: nameOf(s.name), play: playOf(s.play) });
  }
  const current = originOf(config.server);
  if (current) {
    const known = out.find((s) => s.url === current);
    if (known) known.play = playOf(config.play);
    else out.push({ url: current, name: '', play: playOf(config.play) });
  }
  return out;
}

/** Plik gry z nową listą. Bieżący serwer, którego na niej nie ma, znika. */
export function withServers(config, servers) {
  const current = servers.find((s) => s.url === originOf(config.server));
  return { ...config, servers, server: current?.url ?? null, play: current?.play ?? 'local' };
}

/** Plik gry tuż przed startem: ten serwer staje się bieżącym. Null = nie ma go na liście. */
export function choose(config, url) {
  const servers = serversOf(config);
  return servers.some((s) => s.url === url) ? withServers({ ...config, server: url }, servers) : null;
}
