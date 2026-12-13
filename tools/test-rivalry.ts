// Exercise both sides of the unranked opening, live prompts, and two
// independent replays after enough events to overwrite the live ring.
import assert from 'node:assert/strict';
import { Session, DT } from '../src/sim/game/session.ts';
import { command } from '../src/sim/combatResolver.ts';
import { challengeRemaining, signatureCanDuel } from '../src/sim/combat/challenge.ts';
import { mechanics } from '../src/sim/combat/state.ts';
import { decisionRate } from '../src/sim/game/workshop.ts';
import { onBeat } from '../src/sim/combat/choreography.ts';

function launch(gear: number, special: boolean, seed = 187) {
  const s = new Session(seed);
  s.configure({ gear, rival: gear === 1 ? 8 : 1 });
  s.start('singles', true, special);
  while (s.screen === 'launch') s.advance(DT);
  return s;
}

const normal = launch(1, false);
const w = normal.world;
const [p, r] = w.fighters;
assert.equal(p.spirit, 20);
assert.equal(r.spirit, 20);
r.ai = false;
p.spirit = r.spirit = 100;
assert.ok(signatureCanDuel(p));
assert.ok(command(w, r, 'signature'));
assert.equal(challengeRemaining(w, p), 0.85);
assert.equal(decisionRate(w), 0.66);
p.damage = 82;
assert.equal(challengeRemaining(w, p), 0);
p.damage = 0;
p.battery = 22;
assert.equal(challengeRemaining(w, p), 0);
p.battery = 90;
for (let i = 0; i < 30; i++) normal.advance(DT);
assert.ok(Math.abs(challengeRemaining(w, p) - 0.35) < 1e-5);
normal.input('signature', true);
assert.ok(p.clash > 0);
assert.equal(challengeRemaining(w, p), 0);

for (const gear of [1, 8]) {
  const s = launch(gear, true);
  const f = s.world.fighters[0];
  assert.ok(s.showdown && f.clash && f.phase === 'APEX');
  assert.equal(f.battery, 78);
  assert.equal(f.damage, 18);
  s.input('surge', true);
  let timed = false;
  for (let i = 0; i < 500 && f.clash; i++) {
    if (!timed && onBeat(f)) {
      s.input('surge', false);
      s.input('surge', true);
      timed = true;
      assert.ok(mechanics(f).beatHit);
    }
    s.advance(DT);
  }
  assert.ok(timed && !f.clash);
  for (let i = 0; i < 10000 && s.screen !== 'results'; i++) s.advance(DT);
  assert.equal(s.screen, 'results');
  assert.equal(s.career.book.matches, 0);
  assert.equal(s.replay.label, 'Aerial showdown');
  for (let i = 0; i < 300; i++) s.world.events.emit('snap', 0);
  const result = JSON.stringify([s.world.fighters, s.wins, s.remaining, s.career.book]);
  for (let repeat = 0; repeat < 2; repeat++) {
    s.watch(true);
    const view = s.replay.view;
    const cursor = view.events.count;
    let flying = 0,
      frames = 0;
    while (s.replay.playing && frames++ < 600) {
      if (view.fighters[0].clash && view.fighters[0].phase === 'APEX') flying++;
      s.advance(DT);
    }
    assert.ok(flying >= 170 && !s.replay.playing);
    assert.ok(
      view.events.slots.some((e) => e.serial > cursor && e.type === 'clash-win' && e.value === 2),
    );
    assert.equal(JSON.stringify([s.world.fighters, s.wins, s.remaining, s.career.book]), result);
  }
  s.start('singles', true);
  assert.equal(s.showdown, false);
  assert.equal(s.replay.label, '');
}
const other = launch(2, true);
assert.ok(!other.showdown && !other.world.fighters[0].clash);
console.log(
  'Invitation timing, paid opening from both sides, career separation, event rollover, repeated best plays and rematch passed.',
);
