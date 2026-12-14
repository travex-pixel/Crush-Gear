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
      process.env.CHROMIUM_PATH ??
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 960, height: 560 } });
  page.setDefaultNavigationTimeout(90000);
  const errors = [],
    badHTTP = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('requestfailed', (r) =>
    console.log('Request failed', r.url().slice(0, 160), r.failure()),
  );
  page.on('response', (r) => {
    if (r.status() >= 400) badHTTP.push(r.status() + ' ' + r.url());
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
      console.log(name, stats.geometries, 'resident geometries,', stats.calls, 'calls');
      await page.screenshot({ path: out + '/pass2-' + name + '.jpg', quality: 88 });
    }
  }
  const tap = (selector) => page.locator(selector).tap({ timeout: 15000 });
  const scene = async (name) => {
    assert.equal(await page.locator('body').getAttribute('data-page'), name);
  };
  const skipVersus = async () => {
    await scene('versus');
    assert.equal(await page.locator('#versus span b').count(), 2);
    await tap('#versus [data-do=skip]');
    await scene('launch');
    assert.ok(await page.locator('#launchPrompt').isVisible());
  };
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
  await scene('garage');
  await tap('#paddock [data-do=next]');
  assert.equal(await page.evaluate(() => turbo.session.settings.gear), 1);
  await draw('garage');
  await tap('#paddock [data-do=preview]');
  await scene('preview');
  await draw('preview');
  assert.ok(await page.evaluate(() => turbo.ui.preview));
  await tap('#stopDemo');
  await scene('garage');
  assert.ok(await page.evaluate(() => !turbo.ui.preview && turbo.session.settings.gear === 1));
  await tap('[data-do="tab:rival"]');
  await tap('#paddock [data-do=next]');
  assert.equal(await page.evaluate(() => turbo.session.settings.rival), 9);
  await tap('#paddock [data-do=prev]');
  await tap('[data-do="tab:venue"]');
  // Inspect all five ring selections, returning to the original venue.
  for (const i of [1, 2, 3, 4, 0]) {
    await tap('#paddock [data-do=next]');
    assert.equal(await page.evaluate(() => turbo.session.settings.arena), i);
    if (i === 1) await draw('ring');
  }
  await tap('[data-do="tab:tune"]');
  await tap('[data-do="setwheel:WIDE_GRIP"]');
  assert.equal(await page.evaluate(() => turbo.session.settings.wheel), 'WIDE_GRIP');
  await tap('[data-do="setwheel:NORMAL_BALANCED"]');
  assert.ok(
    await page.evaluate(() => {
      const a = turbo.actions,
        code = a.exportCode();
      a.configure({ gear: 7 });
      return !a.importCode('invalid') && a.importCode(code) && turbo.session.settings.gear === 1;
    }),
  );
  await tap('#enterMatch');
  // Let the machines enter the frame before capturing the versus composition.
  for (let i = 0; i < 6; i++) await draw();
  await draw('versus');
  await skipVersus();
  assert.ok(await page.evaluate(() => !turbo.session.quick));
  await draw('launch');
  await tap('[data-do=line-tornado]');
  assert.equal(await page.evaluate(() => turbo.session.world.fighters[0].launch), 'tornado');
  await tap('[data-do=line-center]');
  await page.evaluate(() => {
    const s = turbo.session;
    while (s.remaining > 0.29) s.advance(1 / 60);
  });
  await page.keyboard.press('Space');
  assert.ok(await page.evaluate(() => turbo.session.world.fighters[0].perfect));
  assert.ok(
    await page.locator('#launchPrompt canvas[data-art="badge-perfect-launch"]').isVisible(),
  );
  assert.match(await page.locator('#setupCall').textContent(), /perfect launch/i);
  await until('fight');
  await draw('opening');
  assert.equal(await page.evaluate(() => turbo.audio.ctx?.state), 'running');
  // The renderer is paused. Advance the real simulation through recharge
  // and commitment before exercising another command on the same rig.
  async function ready(key) {
    const enabled = await page.evaluate((key) => {
      const button = document.querySelector('[data-command=' + key + ']');
      for (let i = 0; i < 720; i++) {
        turbo.ui.update(0.1);
        if (turbo.session.screen !== 'fight') return false;
        if (
          button.getAttribute('aria-disabled') === 'false' &&
          (key !== 'surge' || button.querySelector('small').textContent === 'Snap cut')
        )
          return true;
        turbo.session.advance(1 / 60);
      }
      return false;
    }, key);
    assert.ok(enabled, key + ' must become usable again');
  }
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
    const blocked = await page.locator('#tactics button').evaluateAll((buttons) => {
      const other = [
        ...buttons,
        ...document.querySelectorAll('.fight-tools button, .fight-bug, #points'),
      ];
      return buttons
        .filter((button) => {
          const a = button.getBoundingClientRect();
          return other.some((element) => {
            const b = element.getBoundingClientRect();
            return (
              element !== button &&
              b.width > 0 &&
              b.height > 0 &&
              b.left < a.right &&
              b.right > a.left &&
              b.top < a.bottom &&
              b.bottom > a.top
            );
          });
        })
        .map((button) => button.dataset.command);
    });
    assert.deepEqual(
      blocked,
      [],
      'Overlapping controls at ' + width + '×' + height + ': ' + blocked,
    );
    await ready('spin');
    await tap('[data-command=spin]');
    assert.equal(await page.evaluate(() => turbo.session.world.fighters[0].vt), 'REAR_SPIN');
    await draw();
    assert.ok(await page.locator('#points').isVisible());
    assert.equal(await page.locator('[data-command=dash]').getAttribute('aria-disabled'), 'true');
    await ready('dash');
    await tap('[data-command=dash]');
    assert.equal(await page.evaluate(() => turbo.session.world.fighters[0].vt), 'FRONT_DASH');
    await draw(width === 390 ? 'portrait' : 'landscape');
  }
  await tap('#pauseBtn');
  assert.ok(await page.evaluate(() => turbo.session.paused));
  await page.evaluate(() => turbo.ui.update(0));
  await scene('paused');
  await tap('[data-do=resume]');
  await scene('fight');
  await page.keyboard.press('m');
  assert.ok(await page.evaluate(() => turbo.actions.muted));
  await page.keyboard.press('m');
  await page.keyboard.press('c');
  assert.equal(await page.evaluate(() => turbo.actions.director), 'LITE');
  await ready('surge');
  await page.keyboard.press('Space');
  assert.ok(await page.evaluate(() => turbo.session.world.fighters[0].snap > 0));
  await page.evaluate(() => {
    turbo.session.world.fighters[0].spirit = 100;
  });
  await page.keyboard.press('r');
  assert.equal(await page.evaluate(() => turbo.session.world.fighters[0].phase), 'WINDUP');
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
  assert.equal(await page.evaluate(() => turbo.session.settings.wheel), 'HIGH_SPEED_SPIKE');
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
  assert.match(await page.locator('.rating b').textContent(), /^[SABC]$/);
  assert.equal(await page.evaluate(() => turbo.session.career.book.matches), 1);
  await tap('[data-do=again]');
  await scene('launch');
  assert.ok(
    await page.evaluate(() => {
      const s = turbo.session;
      return s.world.round === 1 && s.wins.every((w) => !w) && !s.quick && !turbo.ui.intro;
    }),
  );
  await draw('rematch');
  assert.equal(shots.rematch.geometries, shots.launch.geometries);
  await page.evaluate(() => {
    turbo.actions.configure({ arena: 2 });
    turbo.actions.start('royale', false, true);
  });
  await until('fight');
  await draw('royale');
  assert.equal(await page.evaluate(() => turbo.session.world.fighters.length), 4);
  await page.evaluate(() => {
    turbo.actions.home();
    turbo.ui.update(0);
  });
  await tap('#watchBattle');
  await tap('[data-do="tab:venue"]');
  await tap('#paddock [data-do="pick:4"]');
  await tap('[data-do="tab:rules"]');
  await tap('[data-do="speed:2"]');
  await tap('#enterMatch');
  await skipVersus();
  for (let i = 0; i < 3; i++) {
    if (i > 0) await page.evaluate(() => turbo.actions.start('spectator', false, true));
    await until('fight');
    await page.setViewportSize(i === 0 ? { width: 390, height: 844 } : { width: 844, height: 390 });
    await draw();
    assert.ok(
      await page.evaluate(() => {
        const s = turbo.session;
        return (
          s.world.arena.id === 'world' &&
          s.settings.speed === 2 &&
          s.world.fighters.every((f) => f.ai)
        );
      }),
    );
    assert.ok(await page.locator('#tactics').isHidden());
    await tap('#telemetryBtn');
    await draw('spectator' + i);
    assert.ok(await page.locator('.fight-bug .fight-readings').first().isVisible());
    assert.ok(
      await page.evaluate(() => {
        const f = turbo.session.world.fighters[0];
        const cells = [
          ...document.querySelector('.fight-bug .fight-readings').querySelectorAll('b'),
        ].map((b) => b.textContent);
        return cells[1] === f.voltage.toFixed(2) + ' V' && cells[2] === Math.round(f.rpm) + ' RPM';
      }),
    );
  }
  assert.equal(shots.spectator1.geometries, shots.spectator2.geometries);
  const scripts = () => page.locator('script[src]').evaluateAll((els) => els.map((el) => el.src));
  const built = await scripts();
  await page.goto(base + '/?qa');
  await page.waitForFunction(() => window.turbo);
  await page.evaluate(() => turbo.renderer.setAnimationLoop(null));
  assert.deepEqual(await scripts(), built);
  await tap('#quickBattle');
  await scene('garage');
  assert.equal(await page.evaluate(() => turbo.ui.exhibit), 'choose');
  assert.equal(await page.evaluate(() => turbo.session.settings.gear), 1);
  await draw('picker');
  await tap('#enterMatch');
  await skipVersus();
  assert.ok(await page.evaluate(() => turbo.session.quick));
  assert.equal(await page.evaluate(() => turbo.session.world.arena.id), 'tobita');
  await until('results');
  await draw('quick-results');
  assert.equal(await page.evaluate(() => turbo.session.world.round), 1);
  await tap('[data-do=again]');
  await scene('launch');
  assert.ok(await page.evaluate(() => turbo.session.quick && !turbo.ui.intro));
  await until('results');
  await draw();
  await tap('#intermission [data-do=home]');
  await tap('#tournament');
  await scene('ladder');
  assert.equal(await page.locator('#ladder .stages li').count(), 4);
  await tap('[data-do=enter-tour]');
  await skipVersus();
  assert.equal(await page.evaluate(() => turbo.session.settings.mode), 'tournament');
  await draw('cup-launch');
  console.log('Errors:', errors.length, 'BadHTTP:', badHTTP.length);
  assert.deepEqual(badHTTP, []);
  assert.deepEqual(errors, []);
  console.log(shots);
} finally {
  await browser?.close();
  server.kill();
}
