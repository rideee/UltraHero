// Pośrednik aplikacji (0.5.64): gra wczytana z tego komputera pyta o /api/… pod własnym adresem, a pośrednik podaje
// pytanie serwerowi gry i oddaje odpowiedź bez zmian (też wycinki utworów, stały strumień /api/live i wysyłane pliki).
// SPDX-License-Identifier: GPL-3.0-or-later
import { request as plain, Agent } from 'node:http';
import { request as secure, Agent as SecureAgent } from 'node:https';

/** Nagłówki jednego połączenia i te, które zdradzałyby adres okna aplikacji. */
const OWN = new Set(['host', 'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade', 'origin', 'referer', 'cookie', 'set-cookie']);
const passed = (headers) => Object.fromEntries(Object.entries(headers).filter(([k]) => !OWN.has(k) && !k.startsWith('sec-')));
/** Tyle czekamy na początek odpowiedzi; strumień /api/live może potem milczeć dowolnie długo. */
const ANSWER_MS = 20000;
const agents = { 'http:': new Agent({ keepAlive: true }), 'https:': new SecureAgent({ keepAlive: true }) };

/** Pytania tylko z okna tej aplikacji: obca strona w przeglądarce nie skorzysta z pośrednika. */
export function ownWindow(req) {
  const { host, origin } = req.headers;
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host ?? '')) return false;
  return !origin || origin === `http://${host}`;
}

/** `cache`: pamięć utworów na dysku (`SongCache`), tylko w aplikacji. */
export async function relay(req, res, server, answerMs = ANSWER_MS, cache = null) {
  const fail = (status, error) => {
    if (res.headersSent) return res.destroy();
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ error }));
  };
  if (!ownWindow(req)) return fail(403, 'foreign');
  const key = cache?.key(req, server);
  if (key && (await cache.serve(key, res))) return;
  // Sam adres i ścieżka z pytania: `//inny.host/api` nie zmieni serwera.
  const at = new URL(server);
  const ask = (at.protocol === 'https:' ? secure : plain)({
    protocol: at.protocol, hostname: at.hostname.replace(/^\[|\]$/g, ''), port: at.port || undefined,
    method: req.method, path: req.url, headers: { ...passed(req.headers), host: at.host }, agent: agents[at.protocol],
  });
  let answered = false;
  const timer = setTimeout(() => ask.destroy(new Error('timeout')), answerMs);
  ask.on('response', (answer) => {
    answered = true;
    clearTimeout(timer);
    res.writeHead(answer.statusCode, passed(answer.headers));
    // Od razu, żeby strumień /api/live otworzył się przed pierwszym zdarzeniem.
    res.flushHeaders();
    answer.on('error', () => res.destroy());
    answer.on('aborted', () => res.destroy());
    if (key) cache.keep(key, answer);
    answer.pipe(res);
  });
  ask.on('error', () => (clearTimeout(timer), fail(502, 'server-down')));
  res.on('close', () => (clearTimeout(timer), ask.destroy()));
  // Wysyłanie dużego pliku może trwać: czas liczy się od końca wysyłania.
  req.on('data', () => answered || timer.refresh());
  req.on('error', () => ask.destroy());
  req.pipe(ask);
}
