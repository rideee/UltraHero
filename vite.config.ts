import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  server: {
    port: 5173,
    strictPort: true,
    // Profile i wspólne wyniki w trybie dev: serwer gry z `npm run dev:server` (bez niego gra działa jak bez serwera).
    proxy: { '/api': { target: `http://127.0.0.1:${process.env.UH_API_PORT || 8090}`, changeOrigin: true } },
  },
  // Wersja gry z package.json (ekran „Informacje o projekcie”).
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
});
