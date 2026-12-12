// Production smoke check. Build first. Render representative frames while
// fast-forwarding the actual Session between checkpoints on software WebGL.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const port = 4176,
  base = 'http://127.0.0.1:' + port;
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], {
  stdio: 'ignore',
});
const out = '.playwright-artifacts';
mkdirSync(out, { recursive: true });
let browser;
try {
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 960, height: 560 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const shots = {};
  async function draw(name) {
    const stats = await page.evaluate(() => {
      const { session, frame, renderer, director } = window.turbo;
      frame(performance.now());
      return {
        screen: session.screen,
        shot: director.shot,
        calls: renderer.info.render.calls,
        geometries: renderer.info.memory.geometries,
      };
    });
    assert.ok(stats.calls > 0 && stats.calls < 35, JSON.stringify(stats));
    if (name) {
      shots[name] = stats;
      await page.screenshot({ path: out + '/pass2-' + name + '.jpg', quality: 88 });
    }
  }
  const tap = (selector) => page.locator(selector).tap({ timeout: 7000 });
  const until = async (screen) =>
    page.evaluate((screen) => {
      const s = turbo.session;
      for (let i = 0; i < 9000 && s.screen !== screen; i++) s.advance(1 / 60);
      if (s.screen !== screen) throw Error('wanted ' + screen + ' got ' + s.screen);
    }, screen);
  await page.goto(base + '/play/?qa');
  await page.waitForFunction(() => window.turbo);
  const perf = await page.evaluate(async () => {
    const t = window.turbo;
    const start = performance.now();
    for (let i = 0; i < 12; i++) await new Promise(requestAnimationFrame);
    t.renderer.setAnimationLoop(null);
    return { readyMs: Math.round(start), meanRafMs: Math.round((performance.now() - start) / 12) };
  });
  console.log('Software WebGL, 960×560, title', perf);
  await draw('title');
  await tap('#openGarage');
  await page.locator('[name=gear]').selectOption('1');
  await draw('garage');
  assert.ok(
    await page.evaluate(() => {
      const a = turbo.actions,
        code = a.exportCode();
      a.configure({ gear: 7 });
      return !a.importCode('invalid') && a.importCode(code) && turbo.session.settings.gear === 1;
    }),
  );
  await tap('#enterMatch');
  await draw('launch');
  await page.evaluate(() => {
    const s = turbo.session;
    while (s.remaining > 0.29) s.advance(1 / 60);
  });
  await page.keyboard.press('Space');
  assert.ok(await page.evaluate(() => turbo.session.world.fighters[0].perfect));
  await until('fight');
  await draw('opening');
  assert.equal(await page.evaluate(() => turbo.audio.ctx?.state), 'running');
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(120);
    await draw();
    const sizes = await page.locator('#tactics button').evaluateAll((bs) =>
      bs.map((b) => {
        const r = b.getBoundingClientRect();
        return [r.width, r.height, r.left, r.top, r.right, r.bottom];
      }),
    );
    assert.equal(sizes.length, 4);
    assert.ok(
      sizes.every(
        ([w, h, x, y, r, b]) => w >= 64 && h >= 64 && x >= 0 && y >= 0 && r <= width && b <= height,
      ),
      JSON.stringify(sizes),
    );
    await tap('[data-command=spin]');
    assert.equal(await page.evaluate(() => turbo.session.world.fighters[0].vt), 'REAR_SPIN');
    await tap('[data-command=dash]');
    assert.equal(await page.evaluate(() => turbo.session.world.fighters[0].vt), 'FRONT_DASH');
    await draw(width === 390 ? 'portrait' : 'landscape');
  }
  await tap('#pauseBtn');
  assert.ok(await page.evaluate(() => turbo.session.paused));
  await tap('[data-do=resume]');
  await page.keyboard.press('m');
  assert.ok(await page.evaluate(() => turbo.actions.muted));
  await page.keyboard.press('m');
  await page.keyboard.press('c');
  assert.equal(await page.evaluate(() => turbo.actions.director), 'LITE');
  await page.keyboard.press('Space');
  assert.ok(await page.evaluate(() => turbo.session.world.fighters[0].snap > 0));
  await page.evaluate(() => {
    turbo.session.world.fighters[0].spirit = 100;
  });
  await page.keyboard.press('r');
  await page.evaluate(() => {
    for (let i = 0; i < 18; i++) turbo.session.advance(1 / 60);
  });
  for (let i = 0; i < 5; i++) await draw();
  await draw('signature');
  const battle = await page.evaluate(async () => {
    const start = performance.now();
    let calls = 0;
    for (let i = 0; i < 18; i++) {
      await new Promise(requestAnimationFrame);
      turbo.frame(performance.now());
      calls = Math.max(calls, turbo.renderer.info.render.calls);
    }
    return { meanRafMs: Math.round((performance.now() - start) / 18), calls };
  });
  console.log('844×390, signature through strike', battle);
  assert.ok(battle.calls < 35);
  await page.keyboard.press('c');
  await page.keyboard.press('c');
  await draw();
  await until('finish');
  await draw('ko');
  await until('pit');
  await draw('pit');
  await tap('[data-do=watch]');
  await draw('replay');
  assert.ok(await page.evaluate(() => turbo.session.replay.playing));
  await tap('#skipReplay');
  assert.ok(await page.evaluate(() => !turbo.session.replay.playing));
  await draw();
  await tap('[data-do=wheel]');
  await tap('[data-do=go]');
  await until('fight');
  await draw();
  await until('finish');
  await page.evaluate(() => {
    const s = turbo.session;
    for (let i = 0; i < 18000 && s.screen !== 'results'; i++) s.advance(1 / 60);
    if (s.screen !== 'results') throw Error(s.screen);
  });
  await draw('results');
  await tap('[data-do=again]');
  await draw('rematch');
  assert.equal(shots.rematch.geometries, shots.launch.geometries);
  await page.evaluate(() => {
    turbo.actions.configure({ arena: 2 });
    turbo.actions.start('royale');
  });
  await until('fight');
  await draw('royale');
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      turbo.actions.configure({ arena: 4, speed: 2 });
      turbo.actions.start('spectator');
    });
    await until('fight');
    await draw('spectator' + i);
  }
  assert.equal(shots.spectator1.geometries, shots.spectator2.geometries);
  await page.goto(base + '/?qa');
  await page.waitForFunction(() => window.turbo);
  await tap('#quickBattle');
  assert.equal(await page.evaluate(() => turbo.session.world.arena.id), 'tobita');
  assert.deepEqual(errors, []);
  console.log(shots);
} finally {
  await browser?.close();
  server.kill();
}
