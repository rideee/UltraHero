import { defineConfig } from 'vite';

// Rdzeń Chart Forge dla Electrona (Node): jeden plik ESM, moduły node:* zostają zewnętrzne.
export default defineConfig({
  build: {
    ssr: 'forge/core/index.ts',
    outDir: 'forge/dist',
    emptyOutDir: false,
    target: 'node22',
    rollupOptions: { output: { entryFileNames: 'core.mjs', format: 'es' } },
  },
  ssr: { noExternal: true },
});
