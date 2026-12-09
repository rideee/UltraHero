// Ultra Hero: serwer gry. Ten sam kod chodzi w Dockerze (serwer domowy) i w aplikacji Electron (lokalnie).
// Podaje zbudowaną grę (dist/) i utwory z folderu na dysku. Tylko moduły wbudowane Node, bez zależności.
// SPDX-License-Identifier: GPL-3.0-or-later
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readdir, stat, readFile } from 'node:fs/promises';
import { basename, extname, join, resolve, sep } from 'node:path';

/** Pliki, które mogą należeć do utworu (jak `walkFolder` w grze). */
const RELEVANT = /^(notes\.(mid|chart)|song\.ini|album\.(png|jpe?g)|.+\.(ogg|opus|mp3|wav|sng|zip))$/i;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mid': 'audio/midi',
  '.zip': 'application/zip',
};

/** Ścieżka względna wewnątrz `root`, albo null, gdy próbuje z niego wyjść. */
export function safeJoin(root, rel) {
  const base = resolve(root);
  const full = resolve(base, rel.replace(/\\/g, '/').replace(/^\/+/, ''));
  return full === base || full.startsWith(base + sep) ? full : null;
}

/** Rekurencyjna lista plików utworów: ścieżki względne z ukośnikami, rozmiar, czas zmiany (ms). */
export async function listSongFiles(root) {
  const out = [];
  const walk = async (dir, prefix) => {
    let items;
    try {
      items = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    await Promise.all(
      items.map(async (it) => {
        const path = prefix ? `${prefix}/${it.name}` : it.name;
        if (it.isDirectory()) return walk(join(dir, it.name), path);
        if (!RELEVANT.test(it.name)) return;
        try {
          const s = await stat(join(dir, it.name));
          if (s.isFile()) out.push({ path, size: s.size, mtime: Math.round(s.mtimeMs) });
        } catch {
          /* plik zniknął w trakcie */
        }
      }),
    );
  };
  await walk(resolve(root), '');
  out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  return out;
}

function sendJson(res, status, body) {
  const data = Buffer.from(JSON.stringify(body));
  res.writeHead(status, { 'Content-Type': MIME['.json'], 'Content-Length': data.length, 'Cache-Control': 'no-store' });
  res.end(data);
}

/** Plik z obsługą nagłówka Range (gra czyta z .sng tylko wycinki). */
async function sendFile(req, res, file, cache) {
  let s;
  try {
    s = await stat(file);
    if (!s.isFile()) throw new Error('nie plik');
  } catch {
    return sendJson(res, 404, { error: 'not found' });
  }
  const headers = {
    'Content-Type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Last-Modified': s.mtime.toUTCString(),
    'Cache-Control': cache,
  };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (m && (m[1] || m[2])) {
    let start = m[1] ? Number(m[1]) : Math.max(0, s.size - Number(m[2]));
    let end = m[1] && m[2] ? Math.min(Number(m[2]), s.size - 1) : s.size - 1;
    if (start > end || start >= s.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${s.size}` });
      return res.end();
    }
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${s.size}`, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') return res.end();
    return createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...headers, 'Content-Length': s.size });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}

/**
 * Uruchamia serwer.
 * @param {object} opts
 * @param {'home'|'local'} opts.mode  home = serwer domowy (Docker), local = aplikacja na jednym komputerze
 * @param {() => string|null} opts.songsDir  folder z utworami (funkcja: w aplikacji gracz go zmienia)
 * @param {string} opts.distDir  zbudowana gra (dist/)
 * @param {number} [opts.port]  0 = dowolny wolny
 * @param {string} [opts.host]
 * @param {string} [opts.version]
 * @param {string} [opts.songsName]  nazwa folderu pokazywana w grze (domyślnie nazwa katalogu)
 */
export function startServer(opts) {
  const { mode, songsDir, distDir, port = 8080, host = '0.0.0.0', version = '0.0.0', songsName } = opts;
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://x');
      const path = decodeURIComponent(url.pathname);
      if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { error: 'method' });

      if (path === '/api/info') {
        const dir = songsDir();
        return sendJson(res, 200, { app: 'ultrahero', version, mode, folder: dir ? songsName || basename(resolve(dir)) || dir : null });
      }
      if (path === '/api/songs') {
        const dir = songsDir();
        return sendJson(res, 200, { files: dir ? await listSongFiles(dir) : [] });
      }
      if (path === '/api/songs/file') {
        const dir = songsDir();
        const rel = url.searchParams.get('p') ?? '';
        const file = dir && rel ? safeJoin(dir, rel) : null;
        if (!file || !RELEVANT.test(basename(file))) return sendJson(res, 404, { error: 'not found' });
        return sendFile(req, res, file, 'no-cache');
      }
      if (path.startsWith('/api/')) return sendJson(res, 404, { error: 'unknown api' });

      // Gra: pliki z dist/, a każdy inny adres to index.html.
      const file = safeJoin(distDir, path === '/' ? 'index.html' : path);
      const s = file ? await stat(file).catch(() => null) : null;
      if (file && s?.isFile()) {
        return sendFile(req, res, file, path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
      }
      const index = await readFile(join(distDir, 'index.html'));
      res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : index);
    } catch (e) {
      if (!res.headersSent) sendJson(res, 500, { error: String(e?.message ?? e) });
      else res.destroy();
    }
  });
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, host, () => {
      server.off('error', fail);
      ok({ server, port: server.address().port, close: () => new Promise((r) => server.close(() => r())) });
    });
  });
}
