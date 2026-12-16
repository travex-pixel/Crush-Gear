import { localGearBuilder } from './scripts/local-gearbuilder.mjs';
import { defineConfig } from 'vite';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export default defineConfig({
  root: 'app',
  plugins: [
    localGearBuilder(process.env.GEARBUILDER_ROOT),
    {
      name: 'optional-opening-track',
      transformIndexHtml(html) {
        const file = 'assets/audio/opening.mp3';
        if (!existsSync(resolve('public', file))) return html;
        return html.replace('id="openingTrack"', `id="openingTrack" src="./${file}"`);
      },
    },
  ],
  resolve: { alias: { '/src': resolve('src') } },
  publicDir: '../public',
  base: './',
  build: {
    // The standalone rebundle folds dynamic imports back into its script.
    // Preload only the static graph so it never fetches external chunks.
    modulePreload: {
      resolveDependencies(_, deps, { hostType }) {
        return hostType === 'html' ? deps : deps.filter((file) => file.endsWith('.css'));
      },
    },
    outDir: '../dist',
    emptyOutDir: true,
    assetsDir: 'assets',
    rollupOptions: { input: { index: resolve('app/index.html'), legacy: resolve('app/legacy.html') } },
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
