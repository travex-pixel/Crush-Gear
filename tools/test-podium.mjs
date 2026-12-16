// QA of the packaged game at the dimensions of the supplied phone screens.
// Use real input and simulation. Step manually between frames on SwiftShader.
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const out = '.playwright-artifacts/podium';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 716 },
    hasTouch: true,
    offline: true,
  });
  const url = 'http://127.0.0.1:5199/champions.html?qa=journey';
  const errors = [];
  page.setDefaultTimeout(100000);
  page.on('pageerror', (e) => {
    errors.push(String(e));
    console.error(e);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('request', (r) => {
    if (r.url() !== url) errors.push(r.url());
  });
  await page.route(url, (r) =>
    r.fulfill({ path: 'dist/Crush-Gear-Showdown.html', contentType: 'text/html' }),
  );
  await page.goto(url);
  await page.waitForFunction(() => window.turbo);
  await page.evaluate(() => turbo.renderer.setAnimationLoop(null));
  const tap = (key) => page.tap('[data-do="' + key + '"]');
  async function shot(name) {
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94, animations: 'disabled' });
    console.log('captured', name);
  }
  async function draw(name, n = 0) {
    const calls = await page.evaluate((n) => {
      const t = turbo,
        s = t.session;
      for (let i = 0; i < n; i++) s.advance(1 / 60);
      // Let the plate and turntable settle without blocking on extra raster frames.
      const view = t.ui.exhibit;
      if (view) t.showroom.update(view, t.ui.hero, t.ui.opponent, s.settings, 0.83, false);
      t.frame(performance.now());
      return t.renderer.info.render.calls;
    }, n);
    assert.ok(calls > 0 && calls < 35, 'draws ' + calls);
    if (name) await shot(name);
  }
  async function resize(width, height) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      () =>
        turbo.renderer.domElement.width > turbo.renderer.domElement.height === innerWidth > innerHeight,
    );
  }
  async function fit(selector) {
    const fit = await page.locator(selector).evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        x: rect.x,
        y: rect.y,
        overflowX: el.scrollWidth - el.clientWidth,
        overflowY: el.scrollHeight - el.clientHeight,
      };
    });
    console.log(selector, fit);
    assert.ok(fit.overflowX < 3 && fit.overflowY < 3, selector + ' clips its content');
  }
  await tap('quick');
  await tap('roster');
  const cells = page.locator('.roster-grid button');
  assert.equal(await cells.count(), 27);
  assert.equal(await page.locator('.roster-grid canvas').count(), 0);
  assert.equal(
    await page
      .locator('.roster-grid .casting')
      .evaluateAll((nodes) => new Set(nodes.map((n) => getComputedStyle(n).backgroundPosition)).size),
    27,
  );
  // Verify the bitmap as well as the CSS. A stale 15-entry atlas still has
  // unique background positions on the new grid but stretches the wrong art.
  const castings = await page
    .locator('.roster-grid .casting')
    .first()
    .evaluate(async (el) => {
      const image = new Image();
      image.src = getComputedStyle(el).backgroundImage.slice(5, -2);
      await image.decode();
      const tile = document.createElement('canvas');
      tile.width = 256;
      tile.height = 168;
      const ctx = tile.getContext('2d');
      const unique = new Set();
      for (let i = 0; i < 27; i++) {
        ctx.clearRect(0, 0, 256, 168);
        ctx.drawImage(image, -(i % 5) * 256, -Math.floor(i / 5) * 168);
        unique.add(tile.toDataURL());
      }
      return [image.width, image.height, unique.size];
    });
  assert.deepEqual(castings, [1280, 1008, 27]);
  async function pages(prefix) {
    for (const i of [1, 2, 0]) {
      await page.tap('[data-shelf="' + i + '"]');
      const visible = page.locator('.roster-grid button:visible');
      assert.equal(await visible.count(), 9);
      assert.deepEqual(
        await visible.evaluateAll((buttons) => buttons.map((btn) => btn.dataset.do)),
        Array.from({ length: 9 }, (_, j) => 'pick:' + (i * 9 + j)),
      );
      const clipped = await visible.evaluateAll((buttons) =>
        buttons
          .filter((btn) => {
            const title = btn.querySelector('b');
            const rect = btn.getBoundingClientRect();
            return (
              title.scrollHeight - title.clientHeight > 2 ||
              title.scrollWidth - title.clientWidth > 2 ||
              rect.height < 56 ||
              rect.top < 0 ||
              rect.bottom > innerHeight
            );
          })
          .map((btn) => btn.dataset.do),
      );
      assert.deepEqual(clipped, []);
      await fit('#utility');
      if (i !== 0) await shot(prefix + '-' + (i + 1));
    }
  }
  await pages('picker');
  await page.focus('[data-shelf="0"]');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.isVisible('.roster-grid [data-do="pick:26"]'), true);
  await page.tap('.roster-grid [data-do="pick:26"]');
  assert.equal(await page.evaluate(() => turbo.session.settings.gear), 26);
  await tap('roster');
  assert.equal(await page.isVisible('.roster-grid [data-do="pick:26"]'), true);
  await page.tap('[data-shelf="0"]');
  await shot('picker');
  await fit('.roster-grid');
  await page.tap('.roster-grid [data-do="pick:6"]');
  await draw('mirage');
  assert.equal(await page.evaluate(() => turbo.session.settings.gear), 6);
  await tap('enter');
  await draw('versus');
  await tap('skip');
  await page.evaluate(() => {
    const s = turbo.session;
    for (let i = 0; i < 12000 && s.screen !== 'finish'; i++) s.advance(1 / 60);
    if (s.screen !== 'finish') throw Error(s.screen);
  });
  await draw('finish', 14);
  const name = await page.evaluate(() => turbo.session.winningGear.name);
  assert.ok((await page.textContent('#verdict')).includes(name));
  await page.evaluate(() => {
    const s = turbo.session;
    while (s.screen === 'finish' && s.remaining > 0.15) s.advance(1 / 60);
  });
  await draw('winner');
  for (let i = 0; i < 15; i++) {
    if (await page.evaluate(() => turbo.session.replay.playing)) break;
    await draw();
  }
  assert.equal(await page.evaluate(() => turbo.session.replay.playing), true);
  await draw('replay', 78);
  assert.ok((await page.textContent('#verdict')).includes(name));
  await page.tap('#skipReplay');
  await draw('podium');
  await fit('#intermissionBody');
  assert.ok((await page.textContent('.podium-name')).includes(name));
  await tap('again');
  assert.equal(await page.isVisible('#verdict'), false);
  assert.equal(await page.evaluate(() => turbo.session.winner), -1);
  await resize(844, 390);
  await page.evaluate(() => turbo.inspectFixture('defeat'));
  await draw('loss');
  assert.equal(await page.innerText('.result-copy h2').then((s) => s.toLowerCase()), 'you lose');
  await fit('#intermissionBody');
  await tap('watch');
  await draw('wide-replay', 72);
  await page.tap('#skipReplay');
  await page.tap('#intermission [data-do=garage]');
  await tap('tab:rival');
  await tap('roster');
  await pages('wide-picker');
  await shot('wide-picker');
  await fit('.roster-grid');
  await page.tap('.roster-grid [data-do="pick:5"]');
  assert.equal(await page.evaluate(() => turbo.session.settings.rival), 5);
  await resize(390, 844);
  await page.evaluate(() => turbo.inspectFixture('victory'));
  await draw('victory');
  await fit('#intermissionBody');
  assert.equal(await page.innerText('.result-copy h2').then((s) => s.toLowerCase()), 'you win');
  await page.evaluate(() => turbo.inspectFixture('crack'));
  await draw('critical');
  const label = page.locator('[data-command="signature"] small');
  assert.match(await label.innerText(), /self ko/i);
  await page.evaluate(() => {
    turbo.session.world.fighters[0].damage = 55;
  });
  await draw();
  assert.doesNotMatch(await label.innerText(), /self ko/i);
  await page.evaluate(() => {
    turbo.session.world.fighters[0].damage = 68;
  });
  await draw();
  await draw('cracked');
  assert.match(await label.innerText(), /wear risk/i);
  assert.deepEqual(errors, []);
  console.log(
    'Pick, intro, knockout, automatic replay, rematch, loss, victory and rival selection passed.',
  );
} finally {
  await browser.close();
}
