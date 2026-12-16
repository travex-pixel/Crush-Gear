// Play the packaged game offline. Only the animation clock is driven manually.
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const path = 'dist/Crush-Gear-Showdown.html';
const out = '.playwright-artifacts';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const url = 'http://127.0.0.1:5199/rookie.html?qa=journey';
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    offline: true,
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.url() !== url) errors.push(r.url());
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.route(url, (r) => r.fulfill({ path, contentType: 'text/html' }));
  await page.goto(url);
  await page.waitForFunction(() => window.turbo);
  await page.evaluate(() => turbo.renderer.setAnimationLoop(null));
  const tap = (key) => page.tap('[data-do="' + key + '"]');
  async function draw(name) {
    await page.waitForFunction(
      () =>
        turbo.renderer.domElement.width > turbo.renderer.domElement.height === innerWidth > innerHeight,
    );
    const status = await page.evaluate(() => {
      const t = turbo;
      t.frame(performance.now());
      const i = t.renderer.info;
      return [t.session.screen, i.render.calls, i.memory.geometries, i.memory.textures];
    });
    assert.ok(status[1] > 0 && status[1] < 35);
    if (name) {
      console.log(name, status);
      await page.screenshot({ path: out + '/rookie-' + name + '.jpg', quality: 94 });
    }
    return status;
  }
  await tap('quick');
  await tap('enter');
  await tap('skip');
  await draw('launch');
  assert.ok(await page.locator('#rookieBrief').isVisible());
  await page.tap('#skipGuide');
  assert.equal(await page.evaluate(() => turbo.session.guided), false);
  await page.evaluate(() => {
    turbo.actions.home();
    turbo.ui.update(0);
  });
  await tap('garage');
  await tap('tab:parts');
  await tap('tune-drive');
  await page.tap('[data-option=motor][value=torque]');
  await page.tap('[data-option=frame][value=heavy]');
  await page.tap('[data-option=decal][value=bolt]');
  await draw('bench');
  assert.equal(await page.evaluate(() => turbo.session.settings.motor), 'torque');
  await page.setViewportSize({ width: 844, height: 390 });
  await draw('tune-wide');
  await page.tap('[data-op=try]');
  await draw();
  assert.ok(
    await page.evaluate(
      () => turbo.session.guided && turbo.session.practice && turbo.session.world.fighters[0].tier === 1,
    ),
  );
  await page.evaluate(() => {
    const s = turbo.session;
    while (s.screen === 'launch') s.advance(1 / 60);
    for (let i = 0; i < 1100 && s.screen === 'fight'; i++) {
      s.advance(1 / 60);
      if (i % 5) continue;
      turbo.ui.update(5 / 60);
      if (document.querySelector('#tactics .suggested')) return;
    }
    throw new Error('Expected first recommended action');
  });
  await draw('prompt-wide');
  assert.equal(await page.locator('#tactics .suggested').count(), 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await draw('prompt');
  await page.tap('#tactics .suggested');
  assert.ok(
    await page.evaluate(() =>
      [...document.querySelectorAll('#tactics button')].every(
        (b) => b.offsetWidth >= 60 && b.offsetHeight >= 60,
      ),
    ),
  );
  await page.evaluate(() => {
    const s = turbo.session;
    for (let i = 0; i < 12000 && s.screen !== 'results'; i++) s.advance(1 / 60);
  });
  await draw('practice');
  assert.equal(await page.evaluate(() => turbo.session.career.book.matches), 0);
  await tap('again');
  assert.ok(await page.evaluate(() => turbo.session.practice && turbo.session.screen === 'launch'));
  await page.evaluate(() => turbo.inspectFixture('lock'));
  await draw('lock');
  await page.evaluate(() => turbo.inspectFixture('sword'));
  await draw('sword');
  await page.evaluate(() => turbo.inspectFixture('dragon'));
  await draw('dragon');
  assert.deepEqual(errors, []);
  console.log('Guidance, bench, practice, rematch, effects and offline loading passed.');
} finally {
  await browser.close();
}
