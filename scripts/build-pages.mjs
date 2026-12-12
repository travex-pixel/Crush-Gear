import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';

const rootDir = process.cwd();
const assetsDir = path.join(rootDir, 'assets');
const stagingDir = path.join(rootDir, 'dist');
const playDir = path.join(stagingDir, 'play');

// Only prune obsolete entry chunks after a successful build. Leave artist
// assets, subdirectories and concurrently supplied files untouched.
const previous = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
const result = await build();
const current = new Set(
  [result].flat().flatMap((bundle) => bundle.output.map((chunk) => chunk.fileName)),
);
// Keep /play/ route synchronized with root index.html using parent-relative URLs.
const rootHtmlPath = path.join(stagingDir, 'index.html');
const rootHtml = fs.readFileSync(rootHtmlPath, 'utf8');
const playHtml = rootHtml
  .replace('href="./legacy.html"', 'href="../legacy.html"')
  .replace(/(["'(])\.\/assets\//g, '$1../assets/')
  .replace(/(["'(])\.\/media\//g, '$1../media/');

fs.mkdirSync(playDir, { recursive: true });
fs.writeFileSync(path.join(playDir, 'index.html'), playHtml, 'utf8');
// Keep the repository's existing static Pages layout alongside dist/.
for (const entry of ['index.html', 'legacy.html', 'play', 'assets', 'media']) {
  const source = path.join(stagingDir, entry);
  if (fs.existsSync(source)) fs.cpSync(source, path.join(rootDir, entry), { recursive: true });
}
for (const file of previous) {
  if (
    /^(index|legacy|fonts|three\.module)-[\w-]{8}\.(js|css)$/.test(file) &&
    !current.has('assets/' + file)
  ) {
    fs.unlinkSync(path.join(assetsDir, file));
  }
}

console.log('Synced root index.html and play/index.html for GitHub Pages.');
