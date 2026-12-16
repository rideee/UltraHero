import { defineConfig } from 'vite';

// Okno Chart Forge (renderer Electrona), ładowane z pliku: względne ścieżki.
export default defineConfig({
  root: 'forge/app',
  base: './',
  build: { outDir: '../dist/app', emptyOutDir: true, target: 'chrome130' },
});
