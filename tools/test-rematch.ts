import assert from 'node:assert/strict';
import { Session } from '../src/sim/game/session.ts';

for (const timing of ['early', 'gold', 'auto']) {
  const s = new Session(190);
  s.start('singles',true);
  s.quickRestart();
  for (let frame = 0; frame < 48; frame++) {
    if ((timing === 'early' && frame === 2) || (timing === 'gold' && frame === 37)) s.perfect();
    s.advance(1 / 60);
  }
  assert.equal(s.screen, 'fight');
  assert.equal(s.world.fighters[0].perfect, timing === 'gold');
  s.start('singles',true);
  assert.equal(s.remaining, 2.8);
  assert.equal(s.shortLaunch, false);
}
console.log('Rematch reaches control in 800 ms, only gold earns the bonus.');
