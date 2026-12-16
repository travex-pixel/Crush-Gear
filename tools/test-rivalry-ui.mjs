// Run after npm run build:standalone. Drive individual display frames on
// software WebGL while the original 60 Hz combat advances between samples.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { chromium } from 'playwright';
const path = 'dist/Crush-Gear-Showdown.html';
const out = '.playwright-artifacts';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ??
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({
    hasTouch: true,
    offline: true,
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(90000);
  const url = 'http://127.0.0.1:5174/Rivals.html?qa=journey';
  const errors = [];
  page.on('request', (r) => {
    if (r.url() !== url) errors.push(r.url());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.route(url, (r) => r.fulfill({ path, contentType: 'text/html' }));
  await page.goto(url);
  await page.waitForFunction(() => window.turbo);
  await page.evaluate(() => turbo.renderer.setAnimationLoop(null));
  const tap = (key) => page.tap('[data-do="' + key + '"]');
  async function draw(ticks, name) {
    const stats = await page.evaluate((n) => {
      const t = turbo,
        s = t.session;
      for (let i = 0; i < n; i++) s.advance(1 / 60);
      t.frame(performance.now());
      return [t.director.shot, t.renderer.info.render.calls, s.replay.playing];
    }, ticks);
    assert.ok(stats[1] > 0 && stats[1] < 35);
    if (name) {
      console.log(name, stats);
      await page.screenshot({ path: out + '/rivals-' + name + '.jpg', quality: 93 });
    }
    return stats;
  }
  await tap('quick');
  await tap('opening:duel');
  await draw(0, 'select');
  await tap('enter');
  await tap('skip');
  assert.equal((await draw(258, 'duel'))[0], 'SUPER_CLASH_AERIAL');
  await page.tap('[data-command=surge]');
  await draw(10, 'beat');
  assert.match(await page.innerText('#eventTicker'), /perfect timing/i);
  await page.evaluate(() => {
    const s = turbo.session;
    for (let i = 0; i < 10000 && s.screen !== 'results'; i++) s.advance(1 / 60);
  });
  await draw(0, 'result');
  assert.equal(await page.evaluate(() => turbo.session.career.book.matches), 0);
  assert.match(await page.innerText('[data-do=best]'), /aerial showdown/i);
  await page.setViewportSize({ width: 844, height: 390 });
  // This harness disables the render loop. Wait for resize to reset the
  // WebGL buffer before drawing the winning machine in landscape.
  await page.waitForFunction(() => {
    const view = turbo.renderer.domElement;
    return view.width > view.height && innerWidth === 844;
  });
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await draw(0, 'landscape');
  await tap('best');
  assert.equal((await draw(95, 'best'))[0], 'SUPER_CLASH_AERIAL');
  await tap('skip-replay');
  await tap('clip');
  assert.ok(await page.evaluate(() => turbo.ui.clip.recording));
  for (let i = 0; i < 16; i++) {
    const state = await draw(26);
    if (!state[2]) break;
    await page.waitForTimeout(50);
  }
  await page.waitForSelector('[data-do=download]');
  const [download] = await Promise.all([page.waitForEvent('download'), tap('download')]);
  const filename = out + '/' + download.suggestedFilename();
  await download.saveAs(filename);
  assert.ok(statSync(filename).size > 1000);
  console.log('Saved', filename, statSync(filename).size, 'bytes');
  await tap('again');
  assert.ok(await page.evaluate(() => turbo.session.showdown && !turbo.ui.clip.recording));
  // A previous ring-out must not leak into a live match or cover the invitation.
  await page.evaluate(() => {
    const ctx = document.querySelector('#fx').getContext('2d');
    const print = ctx.fillText.bind(ctx);
    ctx.fillText = (label, ...args) => {
      if (label === 'RING OUT!' && !turbo.session.world.fighters.some((gear) => gear.ko))
        throw Error('Stale ring-out on a live pair');
      return print(label, ...args);
    };
  });
  // Create the ordinary rival response with real inputs after a standard start.
  await page.evaluate(() => {
    const t = turbo,
      s = t.session;
    t.actions.start('singles', true, true);
    while (s.screen === 'launch') s.advance(1 / 60);
    for (let i = 0; i < 1100 && !s.world.fighters.some((f) => f.echo > 0); i++) s.advance(1 / 60);
  });
  await draw(14, 'echo');
  assert.ok(await page.evaluate(() => turbo.session.world.fighters.some((f) => f.echo > 0)));
  await page.evaluate(() => {
    const t = turbo,
      s = t.session;
    t.actions.start('singles', true, true);
    while (s.screen === 'launch') s.advance(1 / 60);
    const w = s.world;
    for (const f of w.fighters) {
      f.spirit = 100;
      f.ai = false;
    }
    w.fighters.reverse();
    s.input('signature', true);
    w.fighters.reverse();
  });
  await draw(29, 'challenge');
  // Check the composited ink too. A stale recording buffer can survive
  // even when no new RING OUT text call was issued by the renderer.
  const stale = await page.evaluate(() => {
    const c = document.querySelector('#fx');
    const ink = c.getContext('2d');
    const pixels = ink.getImageData(c.width * 0.4, c.height * 0.74, c.width * 0.15, c.height * 0.05);
    return pixels.data.filter((v, i) => i % 4 === 3 && v > 175).length;
  });
  assert.ok(stale < 40, 'Unexpected opaque ink across the challenge cue');
  await page.tap('[data-duel=answer]');
  assert.ok(await page.evaluate(() => turbo.session.world.fighters[0].clash > 0));
  assert.deepEqual(errors, []);
  console.log('Offline touch, live invitation, best play, recording and rematch passed.');
} finally {
  await browser.close();
}
