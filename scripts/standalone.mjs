// Optional offline edition of the latest Pages build. Only the primary game
// is embedded. The separate Classic page still ships in the normal build.
import fs from 'node:fs';
import { buildSync } from 'esbuild';

const read = (file) => fs.readFileSync('dist/' + file, 'utf8');
const page = read('index.html');
const entry = page.match(/src="\.\/(assets\/index-[\w-]+\.js)"/)?.[1];
const styles = page.match(/href="\.\/(assets\/index-[\w-]+\.css)"/)?.[1];
if (!entry || !styles) throw new Error('Run npm run build before packaging.');
if (fs.existsSync('dist/assets/crush-gear') &&
    fs.readdirSync('dist/assets/crush-gear').some((f) => f.endsWith('.png')))
  throw new Error('The offline edition needs an image inliner for installed PNG artwork.');

const js = buildSync({
  entryPoints: ['dist/' + entry],
  bundle: true,
  format: 'esm',
  minify: true,
  write: false,
  legalComments: 'inline',
}).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = read(styles).replace(/url\(["']?(?:\.\/)?([^"')]+\.(?:woff2|webp))["']?\)/g, (_, file) =>
  'url("data:' + (file.endsWith('.webp') ? 'image/webp' : 'font/woff2') + ';base64,' +
    fs.readFileSync('dist/assets/' + file).toString('base64') + '")',
);
const html = page
  .replace('href="./assets/share/turbo-icon.png"', () =>
    'href="data:image/png;base64,' + fs.readFileSync('dist/assets/share/turbo-icon.png').toString('base64') + '"',
  )
  .replace('src="./assets/audio/opening.mp3"', () =>
    'src="data:audio/mpeg;base64,' + fs.readFileSync('dist/assets/audio/opening.mp3').toString('base64') + '"',
  )
  .replace(/<script>\s*\/\/ Preserve challenge links[\s\S]*?<\/script>/, '')
  .replace(/<script type="module".*?<\/script>/, () => '<script type="module">' + js + '</script>')
  .replace(/<link rel="modulepreload".*>/g, '')
  .replace(/<link rel="stylesheet".*>/, () => '<style>' + css + '</style>')
  .replace(/<a class="classic-link".*?<\/a>/, '')
  .replace('</head>', () => '<!--\n' + read('assets/NOTICE.txt') + '-->\n</head>');
if (/(?:href|src)="\.\/(?:assets|legacy)/.test(html))
  throw new Error('Unresolved file link in offline edition.');
fs.writeFileSync('dist/Crush-Gear-Showdown.html', html);
