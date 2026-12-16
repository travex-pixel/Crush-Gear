import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const rootDir = process.cwd();
const assetsDir = path.join(rootDir, 'assets');
const stagingDir = path.join(rootDir, 'dist');
const playDir = path.join(stagingDir, 'play');

// Only prune obsolete entry chunks after a successful build. Leave artist
// assets, subdirectories and concurrently supplied files untouched.
const previous = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
const result = await build();
const output = [result].flat().flatMap((bundle) => bundle.output);
const current = new Set(output.map((chunk) => chunk.fileName));

// Count the whole title dependency graph, including shared Three.js modules.
// Dynamic scenes, Classic and local model importers load on demand.
const chunks = new Map(output.filter((file) => file.type === 'chunk').map((c) => [c.fileName, c]));
const startup = new Set();
function include(file) {
  if (startup.has(file)) return;
  const chunk = chunks.get(file);
  if (!chunk) throw Error('Missing title dependency ' + file);
  startup.add(file);
  for (const dependency of chunk.imports) include(dependency);
}
const title = output.find((c) => c.isEntry && c.name === 'index');
if (!title) throw Error('Missing title script');
include(title.fileName);
let bytes = 0;
for (const file of startup) bytes += gzipSync(chunks.get(file).code).length;
console.log('Title JavaScript (' + startup.size + ' scripts, gzip): ' + bytes + ' bytes');
if (bytes >= 350_000) throw Error('Title JavaScript exceeds the 350 kB mobile budget.');
// Keep /play/ route synchronized with root index.html using parent-relative URLs.
const rootHtmlPath = path.join(stagingDir, 'index.html');
const rootHtml = fs.readFileSync(rootHtmlPath, 'utf8');
const playHtml = rootHtml
  .replace('href="./legacy.html"', 'href="../legacy.html"')
  .replace(/(["'(])\.\/assets\//g, '$1../assets/')
  .replace(/(["'(])\.\/media\//g, '$1../media/');

// Resolve scripts, fonts, styles and navigation as a static server would.
// Both entry points must address the very same files, even in a subfolder.
function targets(html, folder) {
  return [...html.matchAll(/(?:href|src)="(\.{1,2}\/[^"]+)"/g)].map(([, rel]) => {
    const file = path.resolve(folder, rel);
    if (!file.startsWith(stagingDir + path.sep) || !fs.existsSync(file)) {
      throw new Error('Missing staged Pages target ' + file);
    }
    return file;
  });
}
const files = targets(rootHtml, stagingDir);
if (!files.length || JSON.stringify(files) !== JSON.stringify(targets(playHtml, playDir))) {
  throw new Error('Pages routes disagree on application or asset URLs');
}

fs.mkdirSync(playDir, { recursive: true });
fs.writeFileSync(path.join(playDir, 'index.html'), playHtml, 'utf8');
// Keep the repository's existing static Pages layout alongside dist/.
for (const entry of ['index.html', 'legacy.html', 'play', 'assets', 'media']) {
  const source = path.join(stagingDir, entry);
  if (fs.existsSync(source)) fs.cpSync(source, path.join(rootDir, entry), { recursive: true });
}
for (const file of previous) {
  if (
    (/^(index|legacy|localBuilder|unpack|venueEffects|garageExtras|battleScene|fonts|zenith|three\.module)-[\w-]{8}\.(js|css)$/.test(file) ||
      /^machines-[\w-]{8}\.webp$/.test(file)) &&
    !current.has('assets/' + file)
  ) {
    fs.unlinkSync(path.join(assetsDir, file));
  }
}

console.log('Synced root index.html and play/index.html for GitHub Pages.');
