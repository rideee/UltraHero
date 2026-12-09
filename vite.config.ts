import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  server: { port: 5173, strictPort: true },
  // Wersja gry z package.json (ekran „Informacje o projekcie”).
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
});
