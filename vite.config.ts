import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

const commit = (process.env.GITHUB_SHA ?? 'lokal').slice(0, 7);

// base './' sorgt dafür, dass das Spiel unter jedem Unterpfad läuft
// (GitHub Pages: /BooBastion/, später Electron: file://).
export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(`${pkg.version}+${commit}`),
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // Three.js als eigene Datei: ändert sich selten und bleibt im Browser-Cache.
        manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined),
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
