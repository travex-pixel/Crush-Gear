// Exercise the normal online startup path. Unlike QA fixtures this path must
// paint the title before any arena, importer or garage code is available.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const port = 4408;
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], {
  stdio: 'ignore',
});
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH ??
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  page.setDefaultTimeout(90000);
  const errors = [];
  const files = new Set();
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.on('request', (r) => {
    const path = new URL(r.url()).pathname.slice(1);
    if (path.startsWith('assets/')) files.add(path);
  });
  const loaded = (stem) => [...files].some((file) => file.startsWith('assets/' + stem + '-'));
  await page.goto('http://127.0.0.1:' + port + '/play/');
  await page.waitForSelector('body[data-page=title]');
  const scripts = [...files].filter((file) => file.endsWith('.js'));
  const size = scripts.reduce((sum, file) => sum + gzipSync(readFileSync(file)).length, 0);
  console.log('Title scripts', scripts, size, 'gzip bytes');
  assert.ok(size > 0 && size < 350_000);
  for (const stem of ['legacy', 'garageExtras', 'battleScene', 'machines', 'localBuilder', 'unpack'])
    assert.ok(!loaded(stem), 'unexpected title dependency ' + stem);
  await page.tap('#pilot');
  await page.waitForSelector('[data-do^="hunt:"]');
  assert.ok(loaded('garageExtras'));
  await page.keyboard.press('Escape');
  await page.tap('#openGarage');
  await page.tap('[data-do="tab:parts"]');
  await page.tap('[data-do="tune-drive"]');
  await page.tap('[data-op="done"]');
  await page.tap('#enterMatch');
  await page.waitForSelector('#launchPrompt:not([hidden])');
  await page.waitForSelector('body[data-page=fight]');
  assert.ok(loaded('machines') && loaded('battleScene'));
  assert.ok(!loaded('legacy') && !loaded('localBuilder') && !loaded('unpack'));
  assert.deepEqual(errors, []);
  console.log('Title, Trophy Room, garage, drive tuning, launch and fight passed on /play/.');
} finally {
  server.kill();
  await browser?.close();
}
