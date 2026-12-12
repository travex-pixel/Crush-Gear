import { defineConfig } from 'vite';

export default defineConfig({
  root: 'app',
  publicDir: '../public',
  base: './',
  build: {
    outDir: '..',
    emptyOutDir: false,
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
