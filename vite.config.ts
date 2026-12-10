import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/** W trybie dev /admin i /stats prowadzą do swoich stron, jak na serwerze gry (autor 2026-12-10). */
const pages: Plugin = {
  name: 'ultrahero-pages',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const m = /^\/(admin|stats)\/?(\?.*)?$/.exec(req.url ?? '');
      if (m) req.url = `/${m[1]}.html${m[2] ?? ''}`;
      next();
    });
  },
};

export default defineConfig({
  plugins: [pages],
  // Trzy strony: gra, /admin, /stats.
  build: { rollupOptions: { input: { main: 'index.html', admin: 'admin.html', stats: 'stats.html' } } },
  server: {
    port: 5173,
    strictPort: true,
    // Profile i wspólne wyniki w trybie dev: serwer gry z `npm run dev:server` (bez niego gra działa jak bez serwera).
    proxy: { '/api': { target: `http://127.0.0.1:${process.env.UH_API_PORT || 8090}`, changeOrigin: true } },
  },
  // Wersja gry z package.json (ekran „Informacje o projekcie”).
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
});
