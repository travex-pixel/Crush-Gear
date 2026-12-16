// Exercise the same picker as a user in an offline browser. No pack is
// shipped or written to disk. Set GEARBUILDER_ROOT to the approved folder.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { zipSync } from 'fflate';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const root = process.env.GEARBUILDER_ROOT;
assert(root && existsSync(resolve(root, 'game/models/BATTLE')), 'Set GEARBUILDER_ROOT first.');
const url = 'http://127.0.0.1:5152/Hackathon.html?qa=journey';
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    offline: true,
    reducedMotion: 'reduce',
  });
  const errors = [];
  p.setDefaultTimeout(90000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => {
    if (r.url() !== url) errors.push(r.url());
  });
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
    if (m.type() === 'warning' && m.text().includes('GearBuilder')) errors.push(m.text());
  });
  await p.route(url, (r) =>
    r.fulfill({ path: 'dist/Crush-Gear-Showdown.html', contentType: 'text/html' }),
  );
  const tap = (k) => p.tap('[data-do="' + k + '"]');
  async function boot() {
    await p.goto(url);
    await p.waitForFunction(() => window.turbo);
    await p.evaluate(() => {
      turbo.renderer.setAnimationLoop(null);
      turbo.frame(performance.now());
    });
  }
  const waitForRig = async (id, index = 1) => {
    await p.waitForFunction(
      ([expected, slot]) => {
        const t = turbo;
        t.showroom.update('home', slot, 8, t.session.settings, 1 / 60, true);
        return (t.showroom.models[0].root.userData.localModel ?? null) === expected;
      },
      [id, index],
      { timeout: 15000, polling: 100 },
    );
  };
  const choose = async (button, data) => {
    const [chooser] = await Promise.all([p.waitForEvent('filechooser'), tap(button)]);
    await chooser.setFiles(data);
    await p.waitForFunction(
      () => !document.querySelector('#modelMessage').textContent.includes('Checking'),
    );
    const status = await p.innerText('#modelMessage');
    console.log(button, status);
    return status;
  };
  await boot();
  await waitForRig(null);
  await tap('options');
  await tap('models');
  assert.match(
    await choose('choose-zip', {
      name: 'wrong.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from('oops'),
    }),
    /Could not verify/,
  );
  assert.match(await choose('choose-folder', resolve(root, 'game')), /23 machines ready on this device/);
  await waitForRig('phoenix');
  await boot();
  await waitForRig('phoenix');
  const extra = [
    'yuuya',
    'suzaku',
    'tentacle',
    'stag',
    'griffon',
    'zebra',
    'tiger',
    'aero',
    'shoukou',
    'breakburn',
    'kaiser',
    'blitz',
  ];
  for (const [i, id] of extra.entries()) await waitForRig(id, 15 + i);

  // Recreate an installed cache from the earlier release and prove that its
  // exact, verified parts remain usable alongside the newer built-in rigs.
  const sizes = await p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('crush-gear-parts', 1);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('parts', 'readwrite');
          const parts = tx.objectStore('parts');
          const read = parts.get('stock');
          const counts = [];
          read.onsuccess = () => {
            const pack = read.result;
            counts.push(pack.size);
            const old = new Set([
              1, 66, 46, 11, 73, 50, 15, 77, 52, 9, 71, 49, 39, 88, 59, 5, 67, 47, 37, 87, 58, 7, 70, 48,
              43, 91, 61, 13, 75, 51, 45, 93, 62, 63, 64,
            ]);
            for (const key of pack.keys()) if (!old.has(parseInt(key, 10))) pack.delete(key);
            counts.push(pack.size);
            parts.put(pack, 'stock');
          };
          tx.oncomplete = () => {
            db.close();
            resolve(counts);
          };
          tx.onabort = () => {
            db.close();
            reject(tx.error);
          };
        };
      }),
  );
  assert.deepEqual(sizes, [177, 105]);
  await boot();
  await waitForRig('phoenix');
  await waitForRig(null, 26);
  await tap('options');
  await tap('models');
  await tap('clear-models');
  await waitForRig(null);
  const data = {};
  for (const file of readdirSync(resolve(root, 'game'), { recursive: true })) {
    if (!/^(models|containers)\/BATTLE\/.*\.(tim|psm|glb)$/.test(file)) continue;
    data['folder/game/' + file] = readFileSync(resolve(root, 'game', file));
  }
  const zip = () => ({
    name: 'local.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(zipSync(data, { level: 1 })),
  });
  for (const body of ['011', '021']) {
    const key = 'folder/game/models/BATTLE/gear_' + body + '.glb';
    data[key][0] ^= 1;
    assert.match(await choose('choose-zip', zip()), /Could not verify/);
    data[key][0] ^= 1;
  }
  assert.match(await choose('choose-zip', zip()), /23 machines ready on this device/);
  await waitForRig('phoenix');
  await tap('close-models');
  await p.tap('#quickBattle');
  await p.tap('#enterMatch');
  const result = await p.evaluate(async () => {
    const t = turbo;
    t.ui.intro = 0;
    while (t.session.screen === 'launch') t.session.advance(1 / 60);
    t.session.input('dash', true);
    for (let i = 0; i < 27; i++) t.session.advance(1 / 60);
    t.frame(performance.now());
    await new Promise((r) => setTimeout(r, 50));
    t.frame(performance.now());
    return [t.modelIds, t.session.screen, t.renderer.info.render.calls];
  });
  console.log('Combat', result);
  assert.deepEqual(result[0], ['phoenix', 'gaiki']);
  assert.equal(result[1], 'fight');
  assert.ok(result[2] > 0 && result[2] < 35);
  assert.deepEqual(errors, []);
  console.log('Offline import, reload, removal, invalid pack rejection, launch and real combat passed.');
} finally {
  await browser.close();
}
