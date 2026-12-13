// Stock Eagle and Phoenix visual regression. Uses the packaged offline game with no
// GearBuilder checkout, mock textures or external requests.
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const phoenix = process.argv.includes('--phoenix');
const id = phoenix ? 'phoenix' : 'eagle';
const dir = '.playwright-artifacts';
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({
    offline: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  });
  const url = `http://127.0.0.1:5174/${id}.html?qa=journey`;
  const faults = [];
  page.setDefaultTimeout(90000);
  page.on('request', (r) => {
    if (r.url() !== url) faults.push(r.url());
  });
  page.on('pageerror', (e) => faults.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') faults.push(m.text());
  });
  await page.route(url, (r) =>
    r.fulfill({ path: 'dist/Crush-Gear-Showdown.html', contentType: 'text/html' }),
  );
  await page.goto(url);
  await page.waitForFunction(() => window.turbo);
  await page.evaluate(async (gear) => {
    turbo.renderer.setAnimationLoop(null);
    await document.fonts.ready;
    // Start on the same machine as the player's returning title screen.
    turbo.ui.featured = false;
    turbo.actions.configure({ gear, rival: 8 });
    turbo.ui.stamp = '';
  }, Number(phoenix));
  async function frame(name) {
    const data = await page.evaluate(() => {
      const t = turbo;
      t.frame(performance.now());
      const gl = t.renderer.getContext();
      const pixel = new Uint8Array(4);
      gl.readPixels(
        Math.floor(gl.drawingBufferWidth * 0.5),
        Math.floor(gl.drawingBufferHeight * 0.5),
        1,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        pixel,
      );
      if (!pixel[0] && !pixel[1] && !pixel[2]) throw Error('Blank showroom after resize');
      const m = t.showroom.models[0];
      return [t.session.screen, t.renderer.info.render.calls, m.root.name, !!m.root.userData.localModel];
    });
    console.log(name, data);
    assert.ok(data[1] > 0 && data[1] < 35);
    assert.equal(data[2], phoenix ? 'Garuda Phoenix' : 'Garuda Eagle');
    assert.equal(data[3], false);
    await page.screenshot({ path: dir + '/' + id + '-' + name + '.jpg', quality: 95 });
  }
  await frame('home');
  const stock = await page.evaluate(() => {
    const m = turbo.showroom.models[0];
    return [
      m.front.geometry.boundingBox.max.z + m.template.frontAt[2],
      m.wheels.count,
      m.wheels.geometry.boundingBox.max.x,
      m.template.mounts.every((a) => a.r === a.y),
    ];
  });
  assert.ok(Math.abs(stock[0] - (phoenix ? 1.47 : 1.53)) < 0.001);
  assert.equal(stock[1], 4);
  assert.equal(stock[3], true);
  assert.ok(stock[2] > 0.3);
  if (phoenix) {
    assert.ok(stock[2] > 0.5);
    const stroke = await page.evaluate(() => {
      const t = turbo.showroom;
      const m = t.models[0];
      const sample = (split) => {
        m.explode = split;
        for (let i = 0; i < 16; i++) m.update(t.pose.fighters[0], 1 / 60);
        return [m.front.position.z - m.template.frontAt[2], m.rear.position.z];
      };
      const seated = sample(0),
        apart = sample(1);
      sample(0);
      return [seated, apart, m.rear.name];
    });
    assert.equal(stroke[2], 'REAR_WING_BLADE');
    assert.ok(stroke[1][0] - stroke[0][0] > 0.45);
    assert.ok(stroke[0][1] - stroke[1][1] > 0.45);
    assert.ok(Math.abs(stroke[0][0] + stroke[0][1]) < 1e-6);
  }
  await page.tap('#quickBattle');
  // A returning player must retain their machine through the picker.
  await frame('picker');
  await page.setViewportSize({ width: 844, height: 390 });
  // The regular render loop is stopped. Let the browser deliver its resize
  // event (which resets the WebGL backing store) before drawing the capture.
  await page.waitForFunction(() => {
    const view = turbo.renderer.domElement;
    return view.width > view.height && innerWidth === 844;
  });
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await frame('wide');
  await page.tap('#enterMatch');
  await page.evaluate(() => {
    const t = turbo;
    t.ui.intro = 0;
    while (t.session.screen === 'launch') t.session.advance(1 / 60);
    t.session.input('dash', true);
    for (let i = 0; i < 31; i++) t.session.advance(1 / 60);
    t.frame(performance.now());
  });
  assert.equal(await page.evaluate(() => turbo.session.world.fighters[0].gear.id), id);
  assert.equal(await page.evaluate(() => turbo.session.screen), 'fight');
  await page.screenshot({ path: dir + '/' + id + '-fight.jpg', quality: 95 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => turbo.renderer.domElement.height > turbo.renderer.domElement.width);
  const duel = await page.evaluate(() => {
    const t = turbo;
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 5; j++) t.session.advance(1 / 60);
      t.frame(performance.now());
    }
    return t.session.world.fighters.map((f) => f.gear.id);
  });
  assert.deepEqual(duel, [id, 'gaiki']);
  await page.screenshot({ path: dir + '/' + id + '-portrait.jpg', quality: 95 });
  assert.deepEqual(faults, []);
  console.log(id, 'title, picker, orientation, reach, wheel mounts and combat passed.');
} finally {
  await browser.close();
}
