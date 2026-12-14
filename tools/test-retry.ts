import assert from 'node:assert/strict';
import { Session, DT } from '../src/sim/game/session.ts';
import { suggestion } from '../src/sim/game/guidance.ts';

function finish(seed: number, tier: 1 | 2, perfect = false) {
  const s = new Session();
  s.configure({ gear: 1, rival: 8, arena: 0, tier });
  s.seed = seed;
  s.start('singles', true);
  for (let i = 0; i < 5; i++) s.advance(0.5);
  if (perfect) s.perfect();
  s.advance(0.3);
  return s;
}
const opener = finish(13, 1, true);
let dodged = false,
  attempted = false;
for (let i = 0; i < 180; i++) {
  const q = suggestion(opener.world);
  if (!dodged && q?.id === 'evade') {
    opener.input('spin', true);
    dodged = true;
  }
  if (dodged && !attempted && q?.key === 'dash') {
    opener.input('dash', true);
    attempted = true;
  }
  opener.advance(DT);
}
assert.ok(dodged && attempted);
assert.equal(opener.career.reversals, 1);
assert.equal(opener.career.perfects, 1);
const control = finish(13, 1, true);
for (let i = 0; i < 180; i++) {
  if (i === 74) control.input('dash', true);
  control.advance(DT);
}
assert.equal(control.career.reversals, 0);
let offers = 0,
  rescues = 0;
for (let seed = 1; seed <= 20; seed++) {
  const s = finish(seed, 2, seed % 2 === 0);
  for (let i = 0; i < 12000 && s.screen !== 'results'; i++) s.advance(DT);
  assert.equal(s.screen, 'results');
  const chance = s.secondChance.offer(s);
  if (!chance) continue;
  offers++;
  const { world, replay, career, winner, reason } = s;
  const snapshot = JSON.stringify(career.book);
  const verify = () => {
    assert.equal(s.drill, undefined);
    assert.equal(s.world, world);
    assert.equal(s.replay, replay);
    assert.equal(s.career, career);
    assert.equal(JSON.stringify(s.career.book), snapshot);
    assert.equal(s.winner, winner);
    assert.equal(s.reason, reason);
    assert.equal(s.screen, 'results');
  };
  assert.ok(s.retryMoment());
  assert.notEqual(s.world, world);
  assert.ok(s.guided && s.practice);
  s.drill!.restore();
  verify();
  assert.ok(s.retryMoment());
  for (let i = 0; i < 2000 && s.drill; i++) s.advance(DT);
  verify();
  assert.ok(!s.drillWon && s.drillReport);
  if (chance.id === 'hook') {
    assert.ok(s.retryMoment());
    for (let i = 0; i < 2000 && s.drill; i++) {
      if (s.world.fighters[0].rim) s.input('surge', true);
      s.advance(DT);
    }
    verify();
    assert.equal(s.drillReport, 'Rim save!');
    assert.ok(s.drillWon);
    rescues++;
  }
  s.start('singles', true);
  assert.equal(s.drillReport, '');
  assert.equal(s.drillWon, false);
}
assert.ok(offers >= 10 && rescues > 0);
console.log(
  { offers, rescues },
  'Session retry restore, timeout, successful rescue and rematch passed.',
);
