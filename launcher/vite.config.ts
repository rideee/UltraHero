import { defineConfig } from 'vite';

// Okno launchera, ładowane z pliku: względne ścieżki.
export default defineConfig({
  root: 'launcher/app',
  base: './',
  build: { outDir: '../dist', emptyOutDir: true, target: 'chrome140', assetsInlineLimit: 0 },
});
