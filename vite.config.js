import { localGearBuilder } from './scripts/local-gearbuilder.mjs';
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  root: 'app',
  plugins: [localGearBuilder(process.env.GEARBUILDER_ROOT)],
  resolve: { alias: { '/src': resolve('src') } },
  publicDir: '../public',
  base: './',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    assetsDir: 'assets',
    rollupOptions: { input: { index: resolve('app/index.html'), legacy: resolve('app/legacy.html') } },
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
