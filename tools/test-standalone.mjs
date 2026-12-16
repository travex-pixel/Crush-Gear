// Serve just the HTML response to an offline browser. Any other request
// (e.g. to a font or shared chunk) is a packaging defect.
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const path = 'dist/Crush-Gear-Showdown.html';
assert.ok(existsSync(path), 'Run npm run build:standalone first');
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({
    hasTouch: true,
    offline: true,
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(90000);
  const url = 'http://127.0.0.1:5174/Crush-Gear-Showdown.html';
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.url() !== url) errors.push(r.url());
  });
  await page.route(url, (route) => route.fulfill({ path, contentType: 'text/html' }));
  await page.goto(url);
  assert.equal(await page.evaluate(() => 'turbo' in window), false);
  await page.tap('#quickBattle');
  await page.waitForSelector('#enterMatch');
  const choice = await page.locator('body').innerText();
  assert.match(choice, /garuda phoenix/i);
  assert.match(choice, /gaiki/i);
  await page.tap('#enterMatch');
  await page.waitForSelector('#launchPrompt:not([hidden])');
  await page.keyboard.press('Space');
  await page.waitForSelector('#tactics button', { timeout: 240000 });
  assert.equal(await page.locator('#tactics button:visible').count(), 4);
  assert.deepEqual(errors, []);
  console.log('Offline touch start, Phoenix vs Gaiki and battle deck passed without QA hooks.');
} finally {
  await browser.close();
}
