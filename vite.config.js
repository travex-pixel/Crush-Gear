import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  root: 'app',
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
