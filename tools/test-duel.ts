// Run with Node 24. Optional --study repeats the 100-seed Phoenix/Gaiki
// benchmark across watch, random-input and tactical-input policies.
import assert from 'node:assert/strict';
import { Session, DT } from '../src/sim/game/session.ts';
import { createWorld } from '../src/sim/game/world.ts';
import { canSidestep, resetCombat, command, stepCombat } from '../src/sim/combatResolver.ts';
import { ECHO_SECONDS, mechanics } from '../src/sim/combat/state.ts';
import { onBeat, showdownProgress, signatureProgress } from '../src/sim/combat/choreography.ts';
import type { Command, World } from '../src/sim/types.ts';

function setup() {
  const w = createWorld([1, 8]);
  resetCombat(w);
  for (const f of w.fighters) {
    f.ai = false;
    f.spirit = 100;
    f.rpm = 17000;
  }
  return w;
}
function tick(w: World) {
  w.time += DT;
  stepCombat(w, DT);
  w.slow = Math.max(0, w.slow - DT / w.scale);
  if (!w.slow) w.scale = 1;
}
function duel(tap: number, drain = -1) {
  const w = setup();
  const [a, b] = w.fighters;
  if (drain >= 0) w.fighters[drain].battery = 26;
  assert.ok(command(w, a, 'signature'));
  assert.ok(command(w, b, 'signature'));
  assert.ok(a.x < -6.9 && b.x > 6.9, 'Starting a clash must preserve launch positions');
  let beat = false;
  for (let i = 0; i < 60 && a.clash > 0; i++) {
    if (tap >= 0 && !beat && onBeat(a)) {
      const pilot = w.fighters[tap];
      command(w, pilot, 'surge');
      const score = mechanics(pilot).clashScore;
      command(w, pilot, 'surge');
      assert.equal(mechanics(pilot).clashScore, score, 'Only the first beat earns a bonus');
      beat = true;
    }
    if (showdownProgress(a) >= 0.5) {
      assert.ok(a.y > 1.8 && b.y > 1.8);
      assert.ok(Math.abs(b.x - a.x - 2.89) < 0.01, 'trident and wedge meet at the tips');
    }
    tick(w);
  }
  assert.equal(showdownProgress(a), -1);
  assert.equal(showdownProgress(b), -1);
  assert.equal(w.events.slots.filter((e) => e.text === 'AERIAL LOCK').length, 1);
  const win = w.events.slots.find((e) => e.type === 'clash-win');
  assert.ok(win);
  if (tap < 0 && drain < 0) {
    // A marginal win from centre must not become a scripted knockout.
    for (let i = 0; i < 45; i++) tick(w);
    assert.ok(!a.ko && !b.ko);
  }
  return win.actor;
}
assert.equal(duel(0), 0);
assert.equal(duel(1), 1);
assert.equal(duel(-1, 1), 0);
assert.equal(duel(-1, 0), 1);
duel(-1);
for (const delay of [51, 52]) {
  const w = setup();
  const [a, b] = w.fighters;
  command(w, a, 'signature');
  for (let i = 0; i < delay; i++) tick(w);
  assert.ok(command(w, b, 'signature'));
  assert.equal(a.clash > 0, delay === 51, 'Only activations within 0.85s contest the clash');
}
{
  const w = setup();
  const [a, b] = w.fighters;
  a.x = -3;
  b.x = 3;
  command(w, b, 'signature');
  b.phase = 'APEX';
  b.phaseTime = 0.41;
  assert.equal(canSidestep(w, a), false);
  b.phaseTime = 0.39;
  assert.equal(canSidestep(w, a), true);
  command(w, a, 'spin');
  assert.equal(canSidestep(w, a), false);
  assert.ok(Math.abs(a.vz) > 10, 'Dodge changes the actual approach line');
}
// A prepared counter cannot summon a spirit until the actual collision.
for (const interrupt of [false, true]) {
  const w = setup();
  const [a, b] = w.fighters;
  a.x = -1.5;
  b.x = 1.5;
  b.vx = -10;
  assert.ok(command(w, b, 'dash'));
  assert.ok(command(w, a, 'surge'));
  assert.equal(a.echo, 0);
  tick(w);
  const echo = w.events.slots.find((e) => e.type === 'echo');
  assert.ok(echo);
  assert.deepEqual(
    [echo.actor, echo.target, echo.text, echo.value],
    [0, 1, 'COUNTER RAM', ECHO_SECONDS],
  );
  assert.equal(a.echo, ECHO_SECONDS);
  assert.equal(b.echo, 0);
  if (interrupt) {
    assert.ok(command(w, b, 'signature'));
    assert.equal(a.echo, 0);
  } else {
    a.x = -7;
    b.x = 7;
    a.vx = b.vx = 0;
    tick(w);
    assert.ok(a.echo > 0 && a.echo < ECHO_SECONDS);
    for (let i = 0; i < 50; i++) tick(w);
    assert.equal(a.echo, 0);
    assert.equal(w.events.slots.filter((e) => e.type === 'echo').length, 1);
  }
}
for (const attacker of [0, 1]) {
  const w = setup(),
    f = w.fighters[attacker],
    o = w.fighters[1 - attacker];
  f.x = -2.5;
  o.x = 2.5;
  f.yaw = Math.PI / 2;
  o.yaw = -Math.PI / 2;
  assert.ok(command(w, f, 'signature'));
  let last = 0;
  for (let i = 0; i < 280 && f.phase; i++) {
    const u = signatureProgress(f);
    assert.ok(u >= last && u <= 1);
    last = u;
    // Isolate the weapon trajectory from navigation. Keep the target on the
    // floor and on its mark while allowing actual momentum transfer.
    o.x = 2.5;
    o.z = 0;
    o.vx = o.vz = o.vy = o.y = 0;
    o.stun = 0.5;
    tick(w);
  }
  assert.equal(f.phase, '');
  assert.ok(
    w.events.slots.some((e) => e.type === 'impact' && e.text === f.gear.moves[0]),
    f.gear.name,
  );
  assert.ok(last > 0.98);
}
console.log('Both champions can win by timing and preparation. Contact, flight and cleanup passed.');

function study(mode: 'ai' | 'random' | 'tactical') {
  const keys: Command[] = ['dash', 'spin', 'surge', 'signature'];
  const duration: number[] = [],
    first: number[] = [],
    quiet: number[] = [],
    signature: number[] = [];
  const wins = [0, 0],
    endings: Record<string, number> = {};
  let echoes = 0,
    early = 0,
    supers = 0,
    contestedRounds = 0,
    casts = 0,
    frames = 0;
  for (let i = 0; i < 100; i++) {
    const s = new Session(2026 + i * 12463);
    s.configure({ gear: 1, rival: 8, arena: i % 5, tier: 1 + (i % 4) });
    s.start(mode === 'ai' ? 'spectator' : 'singles', true);
    while (s.screen === 'launch') s.advance(DT);
    const w = s.world,
      [a, b] = w.fighters;
    let seed = i * 5201 + 204,
      cursor = 0,
      last = 0,
      gap = 0,
      seen = false,
      contested = false,
      earlyEcho = false;
    for (let k = 0; k < 9000 && s.screen === 'fight'; k++) {
      frames++;
      if (mode !== 'ai' && k % 12 === 0) {
        s.input('surge', false);
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        const key: Command =
          mode === 'random'
            ? keys[seed >>> 30]
            : a.inverted || a.rim || a.clash
              ? 'surge'
              : b.telegraph && !b.phase && d < 5.6
                ? 'surge'
                : a.spirit === 100 && a.damage < 81 && d < 8
                  ? 'signature'
                  : b.phase === 'APEX' && b.phaseTime < 0.36
                    ? 'spin'
                    : b.opening > 0
                      ? 'dash'
                      : b.vt === 'FRONT_DASH' && d < 6 && !b.stun && !b.phase
                        ? 'spin'
                        : b.stun || b.phase === 'RECOVERY'
                          ? 'surge'
                          : 'dash';
        s.input(key, true);
      }
      s.advance(DT);
      while (cursor < w.events.count) {
        const e = w.events.slots[cursor++ & 255];
        if (
          e.type === 'impact' ||
          e.type === 'clash' ||
          e.type === 'clash-win' ||
          e.type === 'signature'
        ) {
          if (!last) first.push(w.time);
          gap = Math.max(gap, w.time - last);
          last = w.time;
        }
        if (e.type === 'echo') {
          echoes++;
          if (w.time < 5) earlyEcho = true;
        }
        if (e.type === 'super-clash') {
          supers++;
          contested = true;
        }
        if (e.type === 'signature') {
          if (!seen) signature.push(w.time);
          seen = true;
          casts++;
        }
      }
    }
    assert.equal(s.screen, 'finish');
    assert.ok(s.winner >= 0);
    if (contested) contestedRounds++;
    if (earlyEcho) early++;
    wins[s.winner]++;
    endings[s.reason] = (endings[s.reason] || 0) + 1;
    duration.push(w.time);
    quiet.push(Math.max(gap, w.time - last));
  }
  const pct = (items: number[], p = 0.5) =>
    +items.sort((a, b) => a - b)[Math.floor(p * items.length)].toFixed(2);
  const mean = duration.reduce((a, b) => a + b, 0) / duration.length;
  console.log(mode, {
    wins,
    endings,
    mean: +mean.toFixed(2),
    wallMean: +((frames * DT) / 100).toFixed(2),
    median: pct(duration),
    first: pct(first),
    firstSignature: pct(signature),
    p95Quiet: pct(quiet, 0.95),
    casts,
    supers,
    contestedRounds,
    echoes,
    earlyEchoRounds: early,
  });
  if (mode === 'ai') {
    assert.ok(mean > 30 && mean < 60 && wins.every((n) => n >= 30));
    assert.ok(supers > 5 && casts > 150);
    assert.ok(contestedRounds >= 30 && echoes >= 300 && echoes <= 650 && early >= 50);
  }
  return wins[0];
}
if (process.argv.includes('--study')) {
  study('ai');
  const random = study('random'),
    tactical = study('tactical');
  assert.ok(tactical > random + 12);
}
