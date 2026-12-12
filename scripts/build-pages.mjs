import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const rootDir = process.cwd();
const assetsDir = path.join(rootDir, 'assets');
const mediaDir = path.join(rootDir, 'media');
const playDir = path.join(rootDir, 'play');

// Clean previously hashed build artifacts so they don't accumulate on Pages.
if (fs.existsSync(assetsDir)) {
  fs.rmSync(assetsDir, { recursive: true, force: true });
}
if (fs.existsSync(mediaDir)) {
  fs.rmSync(mediaDir, { recursive: true, force: true });
}

execSync('npx vite build', { stdio: 'inherit', cwd: rootDir });

// Keep /play/ route synchronized with root index.html using parent-relative URLs.
const rootHtmlPath = path.join(rootDir, 'index.html');
const rootHtml = fs.readFileSync(rootHtmlPath, 'utf8');
const playHtml = rootHtml
  .replace(/(["'(])\.\/assets\//g, '$1../assets/')
  .replace(/(["'(])\.\/media\//g, '$1../media/');

fs.mkdirSync(playDir, { recursive: true });
fs.writeFileSync(path.join(playDir, 'index.html'), playHtml, 'utf8');
console.log('Synced root index.html and play/index.html for GitHub Pages.');
