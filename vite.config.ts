import { createHash } from 'node:crypto';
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
const pack = 'meshy';
const groups = [['drummer','kit'], ['guitarist','explorer'], ['singer','singer2','mic']];
// Animated models made without licensed clips live in the repository and replace the private ones.
const localFile = (role: string) => {
  const own = new URL(`./assets/band/live/${role}.glb`, import.meta.url);
  return existsSync(own) ? own : new URL(`./local/${pack}/${role}.glb`, import.meta.url);
};
const roles = ['rockstar','instrument'];
for (const group of groups) if (group.some(role => existsSync(localFile(role)))) roles.push(...group);
const available = roles.filter(role => existsSync(localFile(role)));
// The server caches /assets/ immutably. Change only the URL of a replaced model.
const stagePack = (files: Record<string,string>): Plugin => ({
  name: 'local-stage',
  apply: 'build',
  buildStart() {
    for (const role of roles) if (!available.includes(role)) this.error('Missing local stage model: '+role);
    const credits = new URL(`./local/${pack}/credits.md`, import.meta.url);
    if (existsSync(credits)) this.emitFile({ type:'asset', fileName:'stage/credits.md', source:readFileSync(credits) });
    for (const role of available) {
      const file = localFile(role);
      this.emitFile({ type: 'asset', fileName: files[role], source: readFileSync(file) });
    }
  },
});

export default defineConfig(({ mode }) => {
  const stageFiles: Record<string,string> = {};
  if (mode === 'stage') for (const role of available) {
    const id = createHash('sha256').update(readFileSync(localFile(role))).digest('hex').slice(0,20);
    stageFiles[role] = `assets/stage/${role}-${id}.glb`;
  }
  return {
    plugins: [pages, mode === 'stage' && stagePack(stageFiles)],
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
      'import.meta.env.STAGE_FILES': JSON.stringify(stageFiles),
      'import.meta.env.STAGE_ROLES': JSON.stringify(mode === 'stage' ? available : []),
    },
  };
});
