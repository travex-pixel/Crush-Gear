// Serve the staged Pages tree to a browser without JavaScript. No requests
// leave this test, including requests for the absolute social image URLs.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';

const base = 'https://travex-pixel.github.io/Crush-Gear/';
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
});
try {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 612, height: 248 },
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (!url.href.startsWith(base)) return route.abort();
    const path = url.pathname.slice(new URL(base).pathname.length);
    return route.fulfill({ path: 'dist/' + path + (!path || path.endsWith('/') ? 'index.html' : '') });
  });
  let image, icon;
  for (const path of ['', 'play/', 'legacy.html']) {
    const res = await page.goto(base + path + '?v=preview');
    assert.equal(res.status(), 200);
    const head = (await res.text()).split('<script')[0];
    assert.ok(head.indexOf('property="og:image"') >= 0 && head.indexOf('property="og:image"') < 4096);
    const meta = (name) =>
      page.locator(`head meta:is([property="${name}"], [name="${name}"])`).getAttribute('content');
    const canonical = base + (path === 'legacy.html' ? path : '');
    assert.equal(await meta('og:url'), canonical);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), canonical);
    assert.match(await meta('og:title'), /^Crush Gear Turbo/);
    assert.equal(await meta('og:description'), await meta('description'));
    assert.ok((await meta('og:description')).length > 30);
    assert.equal(await meta('og:image:type'), 'image/jpeg');
    assert.equal(await meta('og:image:width'), '1200');
    assert.equal(await meta('og:image:height'), '630');
    assert.equal(await meta('twitter:card'), 'summary_large_image');
    image ??= await meta('og:image');
    icon ??= await page.locator('link[rel=apple-touch-icon]').evaluate((el) => el.href);
    assert.equal(await meta('og:image'), image);
    assert.equal(await meta('og:image:secure_url'), image);
    assert.equal(await meta('twitter:image'), image);
    assert.ok(await meta('og:image:alt'));
    assert.equal(await page.locator('link[rel=apple-touch-icon]').evaluate((el) => el.href), icon);
    console.log('Static preview tags passed', path || '/');
  }
  for (const [url, w, h] of [
    [image, 1200, 630],
    [icon, 180, 180],
  ]) {
    assert.ok(url.startsWith(base));
    const file = url.slice(base.length);
    assert.deepEqual(readFileSync(file), readFileSync('dist/' + file));
    assert.ok(statSync(file).size < 250000);
    const res = await page.goto(url);
    assert.equal(res.status(), 200);
    assert.equal(res.headers()['content-type'], url === image ? 'image/jpeg' : 'image/png');
    assert.deepEqual(
      await page.locator('img').evaluate((img) => [img.naturalWidth, img.naturalHeight]),
      [w, h],
    );
    console.log('Decoded', file, w, h, statSync(file).size, 'bytes');
  }
  await page.goto('about:blank');
  await page.setContent(`<style>body{display:flex;gap:16px;margin:19px;background:#171d26}
    img{object-fit:cover;border-radius:12px}aside{display:grid;gap:12px}</style>
    <img src="${image}" width="400" height="210">
    <aside><img src="${image}" width="128" height="128">
    <img src="${image}" width="68" height="68"></aside>`);
  mkdirSync('.playwright-artifacts', { recursive: true });
  await page.screenshot({ path: '.playwright-artifacts/social-crops.png' });
} finally {
  await browser.close();
}
