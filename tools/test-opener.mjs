// Input goes through real touch controls. The fixed clock lets a software GPU
// capture short windows without accidentally stepping past them while drawing.
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const out = '.playwright-artifacts';
mkdirSync(out, { recursive: true });
try {
  const p = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const url = 'http://127.0.0.1:5199/start?qa';
  await p.route(url, (r) =>
    r.fulfill({ path: 'dist/Crush-Gear-Showdown.html', contentType: 'text/html' }),
  );
  await p.goto(url);
  await p.waitForFunction(() => window.turbo);
  await p.evaluate(() => {
    turbo.renderer.setAnimationLoop(null);
    turbo.frame(0);
  });
  let time = 0;
  const draw = async (n) => {
    const status = await p.evaluate(
      (t) => {
        const s = turbo.session;
        const view = turbo.ui.exhibit;
        if (view) turbo.showroom.update(view, turbo.ui.hero, turbo.ui.opponent, s.settings, 0.83, false);
        turbo.frame(t);
        return [
          s.screen,
          s.world.time,
          s.drill?.cue.id,
          document.getElementById('eventTicker').innerText,
        ];
      },
      (time += 16),
    );
    console.log(n, status);
    if (n)
      await p.screenshot({ path: out + '/opening-' + n + '.jpg', quality: 92, animations: 'disabled' });
  };
  await draw('home');
  await p.tap('#quickBattle');
  await draw('pick');
  await p.evaluate(() => {
    turbo.session.seed = 13;
  });
  await p.tap('#enterMatch');
  await draw('vs');
  await p.tap('#versus [data-do=skip]');
  await draw('setup');
  const line = p.locator('.launch-inputs button[data-do]').first();
  assert.ok(!(await line.isVisible()));
  await p.tap('#routesKey');
  assert.ok(await line.isVisible());
  await p.tap('#routesKey');
  await p.evaluate(() => {
    const s = turbo.session;
    while (s.remaining > 0.24) s.advance(1 / 60);
  });
  await draw('launch');
  await p.tap('#releaseGear');
  assert.ok(await p.evaluate(() => turbo.session.world.fighters[0].perfect));
  await draw('perfect');
  await p.evaluate(() => {
    const s = turbo.session;
    while (s.screen === 'launch') s.advance(1 / 60);
    for (let i = 0; i < 42; i++) s.advance(1 / 60);
  });
  await draw('spin');
  await p.tap('[data-command=spin]');
  await p.evaluate(() => {
    for (let i = 0; i < 32; i++) turbo.session.advance(1 / 60);
  });
  await draw('dash');
  await p.tap('[data-command=dash]');
  await p.evaluate(() => {
    const s = turbo.session;
    for (let i = 0; i < 90 && !s.career.reversals; i++) s.advance(1 / 60);
  });
  await draw('return');
  assert.equal(await p.evaluate(() => turbo.session.career.reversals), 1);
  const original = await p.evaluate(() => {
    const { session: s, actions: a } = turbo;
    a.configure({ tier: 2, gear: 1, rival: 8, arena: 0 });
    s.seed = 9; // Club rim loss after suspension tuning.
    a.start('singles', true, true);
    for (let i = 0; i < 11000 && s.screen !== 'results'; i++) s.advance(1 / 60);
    return { cue: s.secondChance.offer(s)?.id, book: JSON.stringify(s.career.book), winner: s.winner };
  });
  assert.equal(original.cue, 'hook');
  await draw('loss');
  await p.tap('[data-do=retry-moment]');
  await draw('retry');
  assert.ok(await p.evaluate(() => !!turbo.session.drill));
  await p.setViewportSize({ width: 844, height: 390 });
  await p.evaluate(() => {
    const s = turbo.session;
    for (let i = 0; i < 300 && s.drill && !s.world.fighters[0].rim; i++) s.advance(1 / 60);
  });
  await draw('rim');
  for (const box of await p
    .locator('[data-command]')
    .evaluateAll((buttons) => buttons.map((el) => el.getBoundingClientRect().toJSON())))
    assert.ok(
      box.width >= 60 &&
        box.height >= 60 &&
        box.x >= 0 &&
        box.right <= 844 &&
        box.top >= 0 &&
        box.bottom <= 390,
      JSON.stringify(box),
    );
  await p.tap('[data-command=surge]');
  await p.evaluate(() => {
    const s = turbo.session;
    for (let i = 0; i < 400 && s.drill; i++) s.advance(1 / 60);
  });
  await p.setViewportSize({ width: 390, height: 844 });
  await draw('cleared');
  assert.equal(await p.evaluate(() => turbo.ui.hero), 1);
  assert.match(await p.innerText('.result-copy'), /Original match · Gaiki won/i);
  assert.deepEqual(
    await p.evaluate(() => {
      const s = turbo.session;
      return [s.screen, !!s.drill, s.drillWon, JSON.stringify(s.career.book), s.winner];
    }),
    ['results', false, true, original.book, original.winner],
  );
  await p.tap('[data-do=again]');
  await draw('rematch');
  assert.equal(await p.evaluate(() => turbo.session.screen), 'launch');
  assert.deepEqual(errors, []);
  console.log(
    'Guided opener, perfect timing, physical return, second chance, orientation and rematch passed.',
  );
} finally {
  await browser.close();
}
