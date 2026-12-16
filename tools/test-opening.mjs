// Exercise the offline game. The third-party player is deliberately stubbed.
import { chromium } from 'playwright';
import { existsSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ?? (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--autoplay-policy=user-gesture-required',
  ],
});
const url = 'http://127.0.0.1:5199/game.html';
const game = readFileSync('dist/Crush-Gear-Showdown.html', 'utf8');
const master = readFileSync('public/assets/audio/opening.mp3');
const theme = ' src="data:audio/mpeg;base64,' + master.toString('base64') + '"';
assert.ok(game.includes(theme), 'Standalone should contain the original MP3');
for (const entry of ['index.html', 'play/index.html']) {
  const src = readFileSync(entry, 'utf8').match(/id="openingTrack" src="([^"]+)"/)?.[1];
  assert.ok(src);
  const file = new URL(src, new URL(entry, 'https://example.test/Crush-Gear/'));
  assert.equal(file.pathname, '/Crush-Gear/assets/audio/opening.mp3');
  assert.deepEqual(readFileSync('assets/audio/opening.mp3'), master);
}
const fallback = url + '?no-track';
const spotify = 'https://open.spotify.com/embed/track/7zSNoNgrE1KoF6bhdqrYAx';
// 60 s mono test signal so software-rendering slowness won't end playback mid-test.
const wave = Buffer.alloc(44 + 8000 * 60, 0);
wave.write('RIFF');
wave.writeUInt32LE(wave.length - 8, 4);
wave.write('WAVEfmt ', 8);
wave.writeUInt32LE(16, 16);
wave.writeUInt16LE(1, 20);
wave.writeUInt16LE(1, 22);
wave.writeUInt32LE(8000, 24);
wave.writeUInt32LE(8000, 28);
wave.writeUInt16LE(1, 32);
wave.writeUInt16LE(8, 34);
wave.write('data', 36);
wave.writeUInt32LE(wave.length - 44, 40);
for (let i = 44; i < wave.length; i++) wave[i] = 128 + 4 * Math.sin(i * 0.15);
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  page.setDefaultTimeout(90000);
  const errors = [];
  let requests = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', async (r) => {
    if (r.request().url() === url)
      return r.fulfill({ path: 'dist/Crush-Gear-Showdown.html', contentType: 'text/html' });
    if (r.request().url() === fallback)
      return r.fulfill({ body: game.replace(theme, ''), contentType: 'text/html' });
    if (r.request().url() === spotify) {
      requests++;
      return r.fulfill({ body: 'Spotify player stub', contentType: 'text/html' });
    }
    errors.push(r.request().url());
    return r.abort();
  });
  const ready = () => page.waitForFunction(() => document.body.dataset.page === 'title');
  const playing = () => page.waitForFunction(() => !openingTrack.paused && openingTrack.currentTime > 0);
  // Actual portable game with a browser that requires a gesture.
  await page.goto(url);
  await ready();
  await page.tap('#musicKey');
  await playing();
  assert.equal(requests, 0);
  assert.ok(
    await page.evaluate(
      () => openingTrack.loop && openingTrack.duration > 90 && openingTrack.duration < 93,
    ),
  );
  const start = await page.evaluate(() => openingTrack.currentTime);
  await page.tap('#quickBattle');
  await page.waitForFunction(
    (start) => document.body.dataset.page === 'garage' && openingTrack.currentTime > start,
    start,
  );
  assert.equal(await page.evaluate(() => openingTrack.paused), false);
  await page.tap('#musicKey');
  await page.setInputFiles('#musicInput', { name: 'signal.wav', mimeType: 'audio/wav', buffer: wave });
  await page.waitForFunction(() => openingTrack.src.startsWith('blob:') && !musicRemove.disabled);
  await playing();
  await page.tap('#musicRemove');
  await page.waitForFunction(() => openingTrack.src.startsWith('data:audio/mpeg'));
  await playing();
  await page.tap('[data-do="enter"]');
  await page.waitForFunction(() => openingTrack.paused && openingTrack.currentTime === 0);
  assert.equal(requests, 0);
  console.log('Bundled MP3, first tap, lobby continuity, override, restore and battle silence passed.');

  // Keep exercising the optional player path on a build without a recording.
  await page.goto(fallback);
  await ready();
  assert.equal(requests, 0);
  await page.tap('#musicKey');
  await page.waitForFunction(() => document.querySelector('#musicPlayer iframe'));
  await page.waitForLoadState();
  assert.equal(await page.locator('#musicPlayer iframe').getAttribute('src'), spotify);
  await page.frameLocator('#musicPlayer iframe').getByText('Spotify player stub').waitFor();
  const original = page.frame({ url: spotify });
  assert.ok(original);
  // Enter selection while the panel is open. The Spotify player must survive
  // menu changes without a new network request or a reset to the first bar.
  await page.tap('#quickBattle');
  await page.waitForFunction(() => document.body.dataset.page === 'garage');
  assert.ok(await page.isVisible('#musicKey'));
  assert.ok(await page.isHidden('#musicPanel'));
  assert.equal(page.frame({ url: spotify }), original);
  await page.tap('#musicKey');
  assert.equal(requests, 1);
  assert.ok(await page.isVisible('#musicStop'));
  await page.tap('#musicStop');
  assert.equal(await page.locator('#musicPlayer iframe').count(), 0);
  await page.tap('#musicKey');
  await page.setInputFiles('#musicInput', { name: 'signal.wav', mimeType: 'audio/wav', buffer: wave });
  await playing();
  await page.waitForFunction(() => !musicRemove.disabled && !musicRemove.hidden);
  assert.equal(await page.locator('#musicPlayer iframe').count(), 0);
  console.log('Title, opt-in Spotify iframe and local playback passed.');
  await page.reload();
  await ready();
  await page.waitForFunction(() => openingTrack.src.startsWith('blob:'));
  await page.tap('#musicKey');
  await playing();
  await page.tap('#musicKey');
  await page.tap('.cog');
  await page.tap('#utility [data-do="mute"]');
  await page.waitForFunction(() => openingTrack.paused);
  await page.tap('#utility [data-do="mute"]');
  await playing();
  await page.tap('#utility .close');
  console.log('Local reload, first gesture and master mute passed.');
  await page.setViewportSize({ width: 844, height: 390 });
  const time = await page.evaluate(() => openingTrack.currentTime);
  await page.tap('#quickBattle');
  await page.waitForFunction(() => document.body.dataset.page === 'garage');
  assert.ok(
    await page.evaluate(
      (start) => !openingTrack.paused && openingTrack.loop && openingTrack.currentTime > start,
      time,
    ),
  );
  await page.tap('[data-do="enter"]');
  await page.waitForSelector('#musicKey', { state: 'hidden' });
  await page.waitForFunction(() => openingTrack.paused && openingTrack.currentTime === 0);
  console.log('Opening stopped on match entry.');
  await page.reload();
  await ready();
  await page.waitForFunction(() => openingTrack.src.startsWith('blob:'));
  await page.tap('#musicKey');
  await page.tap('#musicRemove');
  await page.waitForFunction(() => !openingTrack.hasAttribute('src'));
  await page.tap('#musicKey');
  await page.reload();
  await ready();
  assert.equal(await page.locator('#openingTrack').getAttribute('src'), null);
  assert.deepEqual(errors, []);
  console.log('Removal passed. Spotify requests intercepted:', requests);
} finally {
  await browser.close();
}
