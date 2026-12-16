// Offline verification of the trophy challenge and a real motor block.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ??
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const out = '.playwright-artifacts/tactics';
mkdirSync(out, { recursive: true });
try {
  const url = 'http://127.0.0.1:5152/game.html?qa=journey';
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    offline: true,
  });
  const errors = [];
  p.setDefaultTimeout(90000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => {
    if (r.url() !== url) errors.push(r.url());
  });
  await p.route(url, (r) =>
    r.fulfill({ path: 'dist/Crush-Gear-Showdown.html', contentType: 'text/html' }),
  );
  await p.goto(url);
  await p.waitForFunction(() => window.turbo);
  await p.evaluate(() => turbo.renderer.setAnimationLoop(null));
  let ms = 0;
  async function capture(name) {
    await p.evaluate((t) => turbo.frame(t), (ms += 16));
    await p.screenshot({ path: out + '/' + name + '.jpg', quality: 93 });
  }
  await p.tap('#pilot');
  await capture('challenge');
  const hunt = p.locator('[data-do^="hunt:"]');
  const index = Number((await hunt.getAttribute('data-do')).split(':')[1]);
  await hunt.tap();
  await capture('versus');
  assert.deepEqual(
    await p.evaluate(() => [
      turbo.session.settings.rival,
      turbo.session.quick,
      turbo.session.screen,
    ]),
    [index, true, 'launch'],
  );
  await p.evaluate(() => turbo.inspectFixture('block'));
  await capture('block');
  const surge = p.locator('[data-command=surge]');
  assert.match(await surge.innerText(), /block/i);
  await surge.tap();
  await capture('braced');
  assert.equal(await p.locator('#points i.full').count(), 1);
  assert.equal(await p.locator('[data-command=dash]').getAttribute('aria-disabled'), 'true');
  await p.setViewportSize({ width: 844, height: 390 });
  await capture('landscape');
  const events = await p.evaluate(() => {
    const s = turbo.session,
      w = s.world;
    for (let i = 0; i < 145 && s.screen === 'fight'; i++) {
      s.advance(1 / 60);
      if (w.events.slots.some((e) => e.type === 'block' && e.value)) break;
    }
    return w.events.slots.filter((e) => e.type === 'block').map((e) => e.text);
  });
  console.log(events);
  assert.deepEqual(events, ['BRACED', 'BLOCK +1 TP']);
  await capture('parry');
  assert.deepEqual(errors, []);
  console.log('Offline challenge, block input, meter, rotation and actual contact passed.');
} finally {
  await browser.close();
}
