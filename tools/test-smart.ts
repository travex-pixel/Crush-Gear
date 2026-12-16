// Same seed sequence as test-duel. The guide reads only live prompts and never
// uses hidden rival state. Report timing in simulation seconds, excluding intros.
import assert from 'node:assert/strict';
import { Session, DT } from '../src/sim/game/session.ts';
import { decisionRate, assemble } from '../src/sim/game/workshop.ts';
import { suggestion } from '../src/sim/game/guidance.ts';
import { gears } from '../src/sim/data/gears.ts';
import { defaults, validBuild } from '../src/sim/game/tournament.ts';
import type { Command } from '../src/sim/types.ts';

const stock = gears[1],
  power = assemble(stock, { motor: 'torque', frame: 'heavy' }),
  speed = assemble(stock, { motor: 'sprint', frame: 'light' });
assert.ok(power.mass > stock.mass && power.power > stock.power && power.turn < stock.turn);
assert.ok(speed.speed > stock.speed && speed.turn > stock.turn && speed.power < stock.power);
assert.equal(assemble(stock, defaults), stock);
const { motor, frame, decal, ...old } = defaults;
assert.ok(validBuild(old) && !validBuild({ ...old, motor: 'boost' as typeof motor }));
const keys: Command[] = ['dash', 'spin', 'surge', 'signature'];
function study(policy: string, n: number, lesson?: 1 | 2, tier = 1) {
  let wins = 0,
    ties = 0,
    locks = 0,
    hits = 0,
    repeats = 0,
    casts = 0,
    contacts = 0,
    seconds = 0,
    maxGap = 0;
  const first: number[] = [];
  for (let i = 0; i < n; i++) {
    const s = new Session(2026 + i * 12463);
    const watch = policy === 'watch',
      gear = watch ? i % gears.length : 1;
    const rival = watch
      ? (gear + 1 + (Math.floor(i / gears.length) % (gears.length - 1))) % gears.length
      : 8;
    s.configure({
      gear,
      rival,
      tier: watch ? 1 + (i % 4) : tier,
      arena: watch ? (i + Math.floor(i / gears.length)) % 5 : 0,
    });
    s.start(watch ? 'spectator' : 'singles', true, false, false, lesson);
    while (s.screen === 'launch') s.advance(DT);
    const w = s.world,
      [p, b] = w.fighters;
    let cursor = 0,
      last = -1,
      seed = i * 5201 + 204,
      prompt = '',
      delay = 0;
    for (let k = 0; s.screen === 'fight' && k < 10000; k++) {
      if (policy === 'dash' && k % 60 === 0) s.input('dash', true);
      if (policy === 'random' && k % 12 === 0) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        s.input('surge', false);
        s.input(keys[seed >>> 30], true);
      }
      if (policy === 'guided' || policy === 'timed') {
        const q = suggestion(w);
        if ((q?.id ?? '') !== prompt) {
          s.input('surge', false);
          prompt = q?.id ?? '';
          delay = policy === 'guided' ? 0.45 : 0.18;
        }
        delay -= DT / decisionRate(w, true);
        if (q && delay <= 0) {
          s.input(q.key, true);
          delay = Infinity;
        }
      }
      s.advance(DT);
      while (cursor < w.events.count) {
        const e = w.events.slots[cursor++ & 255];
        if (e.type === 'signature') casts++;
        if ((e.type !== 'impact' && e.type !== 'clash') || e.target < 0) continue;
        if (last < 0) {
          first.push(w.time);
          if (e.type === 'clash') locks++;
        } else if (w.time - last < 0.75) repeats++;
        maxGap = Math.max(maxGap, w.time - Math.max(last, 0));
        if (e.targetPart) contacts++;
        hits++;
        last = w.time;
      }
      assert.ok(Number.isFinite(p.x + p.z + p.damage + b.x + b.z + b.damage));
    }
    assert.equal(s.screen, 'finish');
    seconds += w.time;
    if (s.winner === 0) wins++;
    if (s.winner === -1) ties++;
  }
  first.sort((a, b) => a - b);
  console.log({
    policy,
    tier: policy === 'watch' ? 'mixed' : tier,
    lesson,
    n,
    wins,
    ties,
    firstLocks: locks,
    firstMedian: +first[first.length >> 1].toFixed(2),
    hits,
    repeats,
    contacts,
    casts,
    mean: +(seconds / n).toFixed(2),
    maxGap: +maxGap.toFixed(2),
  });
  return { wins, locks, hits, repeats, maxGap, mean: seconds / n, casts };
}
const rookie = study('idle', 100);
const clubIdle = study('idle', 100, undefined, 2);
const clubGuided = study('guided', 100, undefined, 2);
study('dash', 100);
const random = study('random', 100);
const guided = study('guided', 100);
study('timed', 100);
study('watch', 400);
assert.ok(
  rookie.locks < 40 && rookie.repeats < rookie.hits * 0.3,
  'Repeated collisions and launch locks',
);
assert.ok(rookie.wins >= 20 && rookie.wins <= 65, 'Pilot can compete without autopilot dominating');
assert.ok(guided.wins >= 55 && guided.wins >= random.wins + 10, 'Following prompts should beat mashing');

assert.ok(clubGuided.wins >= clubIdle.wins + 10, 'Deliberate commands should matter at Club');
for (const lesson of [1, 2, undefined] as const) {
  const handsOff = lesson ? study('idle', 100, lesson) : rookie;
  const played = lesson ? study('guided', 100, lesson) : guided;
  assert.ok(played.mean >= 35 && played.mean <= 45, 'Rookie exchanges should last 35–45 s');
  assert.ok(played.maxGap <= 6 + 1e-8, 'Direct contact gap exceeded 6 s');
  assert.ok(handsOff.wins <= 25 && played.wins >= 70, 'A new player should benefit from timing');
  if (lesson) assert.equal(played.casts + handsOff.casts, 0, 'Lesson cast a locked Signature');
}
