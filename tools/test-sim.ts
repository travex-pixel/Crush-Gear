import './test-career.ts';
import { runContactTests } from './contact-test.ts';
// Uses only Node built-ins and the same simulation modules as the game.
import assert from 'node:assert/strict';
import { Session, DT } from '../src/sim/game/session.ts';
import { gears } from '../src/sim/data/gears.ts';
import { arenas } from '../src/sim/data/arenas.ts';
import { validBuild } from '../src/sim/game/tournament.ts';
import { rimDistance, bankNormal, bankHeight } from '../src/sim/physics/bowlSdf.ts';

const tally: Record<string, number> = {};
const reasons: Record<string, number> = {};
const machines = new Set<string>(),
  venues = new Set<string>();
const signatures = new Set<string>();
const fields = Object.keys(new Session().world.fighters[0]);
function advance(s: Session) {
  s.advance(DT);
  for (const f of s.world.fighters) {
    for (const field of fields) {
      const v = f[field as keyof typeof f];
      if (typeof v === 'number' && !Number.isFinite(v))
        assert.fail(`seed ${s.seed}: invalid ${field} at tick ${s.world.time / DT}`);
    }
    assert.ok(
      f.damage >= 0 &&
        f.damage <= 100 &&
        f.battery >= 0 &&
        f.battery <= 100 &&
        f.spirit >= 0 &&
        f.spirit <= 100,
    );
    if (!f.ko && !f.rim) assert.ok(rimDistance(f.x, f.z) > -2, 'active fighter escaped ring');
  }
}
function runRound(i: number, record: boolean) {
  const s = new Session(i * 5201 + 204);
  s.configure({
    gear: i % gears.length,
    rival: (i + 1 + Math.floor(i / gears.length)) % gears.length,
    arena: i % arenas.length,
    tier: 1 + (i % 4),
  });
  s.start('spectator');
  const w = s.world;
  assert.ok(w.fighters.every((f) => f.ai));
  venues.add(w.arena.id);
  for (const f of w.fighters) machines.add(f.gear.id);
  let cursor = 0,
    checksum = 17;
  for (let k = 0; k < 7800 && s.screen !== 'finish'; k++) {
    advance(s);
    while (cursor < w.events.count) {
      const event = w.events.slots[cursor++ & 255];
      assert.equal(event.serial, cursor);
      assert.ok(Number.isFinite(event.value + event.x + event.z));
      if (record) tally[event.type] = (tally[event.type] || 0) + 1;
      if (event.type === 'signature') signatures.add(event.text);
      checksum =
        (Math.imul(checksum, 31) + event.actor + Math.round(event.x * 100) + event.type.charCodeAt(0)) |
        0;
    }
  }
  assert.equal(s.screen, 'finish');
  if (record) reasons[s.reason] = (reasons[s.reason] || 0) + 1;
  return { seconds: w.time, winner: s.winner, reason: s.reason, checksum, count: cursor };
}
const start = performance.now();
const first = Array.from({ length: 100 }, (_, i) => runRound(i, true));
for (let i = 0; i < first.length; i++)
  assert.deepEqual(runRound(i, false), first[i], `seed ${i} diverged`);
assert.equal(venues.size, 5);
assert.equal(machines.size, 15);
const mean = first.reduce((sum, x) => sum + x.seconds, 0) / first.length;
assert.ok(mean > 8 && mean < 60, 'check pacing');
assert.ok(tally.signature > 50 && tally.clash > 10 && tally.recover > 0);
assert.ok((reasons.Draw ?? 0) < 5);
console.log('100 seeded AI rounds + 100 identical reruns', {
  mean: mean.toFixed(2),
  reasons,
  tally,
  uniqueSignatures: signatures.size,
  ms: Math.round(performance.now() - start),
});

function until(s: Session, to: string, limit = 1000) {
  for (let n = 0; n < limit && s.screen !== to; n++) advance(s);
  assert.equal(s.screen, to);
}
for (const mode of ['royale', 'team'] as const) {
  const s = new Session(436);
  s.start(mode);
  const lineups = new Set();
  for (let i = 0; i < 30000 && s.screen !== 'results'; i++) {
    if (s.screen === 'launch') {
      for (const f of s.world.fighters) f.ai = true;
      lineups.add(s.world.fighters.map((f) => f.gear.id).join('/'));
    }
    advance(s);
  }
  assert.equal(s.screen, 'results');
  assert.equal(lineups.size, mode === 'team' ? 3 : 1);
  assert.equal(s.world.fighters.length, mode === 'team' ? 2 : 4);
  assert.ok(s.winner >= 0);
  console.log(mode, Array.from(lineups), s.reason);
}
const s = new Session(95);
s.start('singles');
s.advance(0.1);
assert.ok(Math.abs(s.remaining - 2.7) < 1e-6);
s.launch('tornado');
while (s.remaining > 0.3) s.advance(DT);
s.perfect();
until(s, 'fight');
const owner = s.world.fighters[0];
assert.equal(owner.spirit, 40);
s.advance(1);
assert.equal(s.world.time, 2 * DT);
assert.ok(owner.rpm > 21000);
s.input('surge', true);
assert.equal(owner.snap, 0.45);
s.input('surge', false);
s.paused = true;
s.advance(1);
assert.equal(s.world.time, 2 * DT);
s.paused = false;
owner.damage = 100;
until(s, 'pit');
s.pit('patch');
s.pit('wheel');
s.pit('vt');
assert.ok(s.patched);
until(s, 'launch');
assert.equal(s.world.fighters[0].damage, 10);
assert.equal(s.world.fighters[0].wheel, 'HIGH_SPEED_SPIKE');
assert.equal(s.world.fighters[0].vt, 'FRONT_DASH');
assert.equal(s.world.round, 2);
assert.ok(!validBuild({ ...s.settings, gear: 50 }));
assert.ok(!validBuild({ ...s.settings, gear: 2, launch: 'tornado' }));
s.start('singles');
for (let r = 1; r <= 3; r++) {
  until(s, 'fight');
  s.world.time = 90 - DT;
  for (const f of s.world.fighters) f.damage = 0;
  until(s, 'pit');
  assert.equal(s.winner, -1);
  s.pit('go');
}
assert.equal(s.world.round, 4);
assert.equal(s.world.fighters[0].damage, 85);
until(s, 'fight');
s.world.fighters[1].damage = 100;
until(s, 'results');
assert.equal(s.winner, 0);
for (let tier = 1; tier <= 4; tier++) {
  s.start('tournament');
  assert.equal(s.world.fighters[1].tier, tier);
  for (let r = 1; r <= 2; r++) {
    until(s, 'fight');
    s.world.fighters[1].damage = 100;
    until(s, r === 1 ? 'pit' : 'results');
    if (r === 1) s.pit('go');
  }
  assert.equal(s.ladder.points, tier * 10);
}
assert.ok(s.ladder.champion);
assert.equal(bankHeight(0, 6.5), 0);
assert.equal(bankHeight(4, 9), 0.97);
assert.equal(rimDistance(13, 0), 0);
assert.ok(Math.abs((Math.acos(bankNormal(0, 9).y) * 180) / Math.PI - 38) < 0.5);
console.log('Launch, pit carryover, clock, sudden death, ladder and capsule checks passed.');
console.log(runContactTests());
const match = new Session(1789);
match.start('spectator');
until(match, 'pit', 9000);
const live = match.world;
const result = JSON.stringify([live.fighters, match.wins, match.remaining]);
match.watch();
assert.ok(match.replay.playing);
const clip = match.replay.view;
assert.ok(clip.time < live.time);
for (let i = 0; i < 500 && match.replay.playing; i++) match.advance(DT);
assert.ok(!match.replay.playing);
assert.equal(JSON.stringify([live.fighters, match.wins, match.remaining]), result);
assert.ok(clip.events.slots.some((e) => e.serial && e.type === 'ko'));
assert.deepEqual(
  clip.fighters.map((f) => f.ko),
  live.fighters.map((f) => f.ko),
);
console.log('Highlight reproduced the finish without changing live score, poses or pit countdown.');
