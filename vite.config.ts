import { defineConfig } from 'vite';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Stamp the service worker's cache name with the build time, so installed copies update.
export default defineConfig({
  base: './',
  // Two pages: the action game at / and the VR story edition at /vr/ (NEW 2026-12-09).
  build: {
    rollupOptions: { input: { main: resolve(__dirname, 'index.html'), vr: resolve(__dirname, 'vr/index.html') } },
  },
  plugins: [{
    name: 'stamp-sw',
    apply: 'build',
    closeBundle() {
      const p = resolve(__dirname, 'dist/sw.js');
      if (existsSync(p)) writeFileSync(p, readFileSync(p, 'utf8').replace('__BUILD__', Date.now().toString(36)));
    },
  }],
});
