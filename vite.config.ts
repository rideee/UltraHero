import { existsSync, readFileSync } from 'node:fs';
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

// Explicit local build only. A regular desktop or server build never bundles private models.
const quartet = existsSync(new URL('./local/quartet/lead.glb', import.meta.url));
const pack = quartet ? 'quartet' : 'stage';
const roles = quartet ? ['lead','rhythm','drums','singer','prs','bass'] : ['lead', 'rhythm', 'drums', 'marauder', 'flying', 'singer', 'dance', 'dance2', 'photo', 'fan', 'fan2', 'fan3'];
const localFile = (role: string) => new URL(`./local/${pack}/${role}.glb`, import.meta.url);
const available = roles.filter(role => existsSync(localFile(role)));
const stagePack: Plugin = {
  name: 'local-stage',
  apply: 'build',
  buildStart() {
    for (const role of ['lead','rhythm']) if (!available.includes(role)) this.error('Missing local stage model: '+role);
    const credits = new URL(`./local/${pack}/credits.md`, import.meta.url);
    if (existsSync(credits)) this.emitFile({ type:'asset', fileName:'stage/credits.md', source:readFileSync(credits) });
    for (const role of available) {
      const file = localFile(role);
      this.emitFile({ type: 'asset', fileName: `stage/${role}.glb`, source: readFileSync(file) });
    }
  },
};

export default defineConfig(({ mode }) => ({
  plugins: [pages, mode === 'stage' && stagePack],
  // Trzy strony: gra, /admin, /stats.
  build: { rollupOptions: { input: { main: 'index.html', admin: 'admin.html', stats: 'stats.html' } } },
  server: {
    port: 5173,
    strictPort: true,
    // Profile i wspólne wyniki w trybie dev: serwer gry z `npm run dev:server` (bez niego gra działa jak bez serwera).
    proxy: { '/api': { target: `http://127.0.0.1:${process.env.UH_API_PORT || 8090}`, changeOrigin: true } },
  },
  // Wersja gry z package.json (ekran „Informacje o projekcie”).
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    'import.meta.env.STAGE_ROLES': JSON.stringify(mode === 'stage' ? available : []),
  },
}));
