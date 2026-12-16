// Three real Rookie rounds in one new save. Accelerate the simulation only
// between captures. No edits to fighter state, outcome or lesson counters.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';

const out = '.playwright-artifacts/lessons';
mkdirSync(out, {recursive: true});
const server = spawn('python3', ['-m','http.server','5343','--directory','dist','--bind','127.0.0.1'], {stdio:'ignore'});
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ hasTouch: true, viewport: {width: 390, height: 844} });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await page.goto('http://127.0.0.1:5343/?qa');
  await page.waitForFunction(() => window.turbo);
  await page.evaluate(() => turbo.renderer.setAnimationLoop(null));
  let time = 0;
  const shot = async (name) => {
    const state = await page.evaluate(t => {
      const { ui, showroom, session } = turbo;
      if (ui.exhibit) showroom.update(ui.exhibit,ui.hero,ui.opponent,session.settings,0.8,false);
      turbo.frame(t);
      return [document.body.dataset.page,session.world.time,document.querySelector('#eventTicker').innerText];
    }, time += 16);
    console.log(name,...state);
    await page.screenshot({path:out+'/'+name+'.jpg',quality:92,animations:'disabled'});
  };
  const buttons = async (count) => {
    const rows = await page.locator('[data-command]:visible').evaluateAll(buttons =>
      buttons.map(button => button.getBoundingClientRect().toJSON()));
    assert.equal(rows.length,count);
    assert.ok(rows.every(b => b.width >= 60 && b.height >= 60 && b.x >= 0 && b.right <= 390 && b.bottom <= 844));
    assert.match(await page.innerText('#clock'),/^\d\d:\d\d$/);
    assert.doesNotMatch(await page.innerText('#leftGear'),/RPM|BAL/i);
  };
  await shot('01-title');
  await page.tap('#quickBattle');
  await shot('02-pick');
  await page.evaluate(() => { turbo.session.seed = 12; });
  await page.tap('#enterMatch');
  await shot('03-rival');
  await page.tap('#versus [data-do="skip"]');
  for (let n=1;n<=3;n++) {
    if (n>1) await page.tap('[data-do="again"]');
    await shot(n+'-launch');
    await page.evaluate(() => {
      const s=turbo.session;
      while (s.screen==='launch' && s.remaining > 0.23) s.advance(1/60);
    });
    await shot(n+'-gold');
    if (await page.isVisible('#releaseGear')) await page.tap('#releaseGear');
    await page.evaluate(() => {
      const s=turbo.session;
      while (s.screen==='launch') s.advance(1/60);
      for (let i=0; i<32;i++) s.advance(1/60);
      turbo.ui.update(1);
    });
    await shot(n+'-fight');
    await buttons(n===3?4:2);
    if (n===1) {
      await page.keyboard.press('e');
      assert.equal(await page.evaluate(() => turbo.session.world.fighters[0].snap),0);
      await page.tap('[data-command=spin]');
    }
    if (n===2) {
      await page.evaluate(() => {
        const s=turbo.session;
        for(let i=0; i<12000 && !s.world.surgeReady && s.screen==='fight';i++) s.advance(1/60);
        turbo.ui.update(1);
      });
      await shot('2-lock');
      await buttons(3);
      await page.tap('[data-command=surge]');
    }
    if (n===3) {
      await page.evaluate(() => {
        const s=turbo.session, f=s.world.fighters[0];
        for(let i=0;i<12000 && s.screen==='fight' && (f.spirit<100 || f.clash || f.rim || f.stun || f.inverted || f.airborne); i++) s.advance(1/60);
        turbo.ui.update(1);
      });
      await shot('3-charge');
      await page.tap('[data-command=signature]');
      assert.ok(await page.evaluate(() => !!turbo.session.world.fighters[0].phase));
    }
    await page.evaluate(() => {
      const s=turbo.session;
      for(let i=0;i<15000 && s.screen==='fight';i++) s.advance(1/60);
    });
    await shot(n+'-ko');
    await page.evaluate(() => {
      const s=turbo.session;
      for(let i=0;i<300 && s.screen==='finish';i++) s.advance(1/60);
      s.watch();
    });
    await shot(n+'-replay');
    await page.tap('#skipReplay');
    await shot(n+'-result');
    assert.equal(await page.evaluate(() => turbo.session.career.book.matches),n);
  }
  assert.deepEqual(errors,[]);
  console.log('Three Rookie rounds passed');
} finally {
  await browser?.close();
  server.kill();
}
