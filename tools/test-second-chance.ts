import assert from 'node:assert/strict';
import { Session, DT } from '../src/sim/game/session.ts';
import { suggestion } from '../src/sim/game/guidance.ts';
import { mechanics } from '../src/sim/combat/state.ts';

const counts: Record<string, number> = {};
let losses = 0,
  branches = 0,
  controls = 0,
  rescues = 0;
const duration = (i: number) => (i % 3 === 1 ? 1 / 35 : 1 / 96);
function act(s: Session, i: number) {
  if (i === 120) s.input('surge', true);
  if (i === 136) {
    s.paused = true;
    s.input('surge', false);
    s.paused = false;
  }
  if (i === 207) s.input('dash', true);
  if (i === 400) s.input('spin', true);
  if (i === 460) s.input('signature', true);
}
function finish(s: Session) {
  for (let i = 0; i < 12000 && (s.screen === 'fight' || s.screen === 'finish'); i++) s.advance(DT);
  assert.equal(s.screen, 'results');
}

for (let seed = 1; seed <= 100; seed++) {
  const s = new Session(seed);
  assert.ok(
    s.configure({ gear: 1, arena: (seed - 1) % 5, rival: 8, tier: 2, frame: 'light', motor: 'torque' }),
  );
  s.start('singles', true);
  while (s.screen === 'launch') {
    if (s.remaining < 0.22) {
      s.launch('bank');
      s.perfect();
    }
    s.advance(DT);
  }
  const ticks = new Map<number, number>();
  for (let i = 0; i < 12000 && s.screen === 'fight'; i++) {
    const tick = Math.round(s.world.time * 60);
    if (!ticks.has(tick)) ticks.set(tick, i);
    act(s, i);
    s.advance(duration(i));
  }
  finish(s);
  const tape = s.secondChance,
    cue = tape.offer(s);
  if (s.winner !== 1) {
    assert.equal(cue, undefined);
    assert.equal(tape.retry(s), undefined);
    continue;
  }
  losses++;
  if (!cue) continue; // Never invent a cue for a loss with no useful recent choice.
  assert.ok(cue.at <= s.world.time && s.world.time - cue.at <= 12);
  assert.ok(Math.abs(cue.at - cue.start - Math.min(1.4, cue.at)) < 0.018);
  counts[cue.id] = (counts[cue.id] ?? 0) + 1;
  const previous = JSON.stringify([
    s.world,
    s.settings,
    s.career,
    s.wins,
    s.seed,
    s.reason,
    s.winner,
    s.rookieWins,
  ]);
  const label = s.replay.label;
  const branch = tape.retry(s);
  assert.ok(branch);
  branches++;
  assert.equal(branch.screen, 'fight');
  assert.ok(branch.practice && branch.guided && branch.quick);
  assert.notEqual(s.world, branch.world);
  assert.notEqual(s.replay, branch.replay);
  assert.notEqual(s.settings, branch.settings);
  assert.deepEqual(s.settings, branch.settings);
  assert.equal(branch.world.fighters[1].tier, 2);
  assert.equal(branch.world.fighters[0].perfect, true);
  assert.ok(!branch.world.fighters[0].surgeHeld);
  assert.ok(Math.abs(branch.world.time - cue.start) < 1e-8);
  assert.equal(branch.secondChance.offer(branch), undefined);

  // Continue the exact cadence and commands to the recorded opportunity.
  // The motor state is private to each branch, so matching a displayed pose
  // alone would not reproduce this prompt or the subsequent legal response.
  const start = ticks.get(Math.round(cue.start * 60));
  assert.notEqual(start, undefined);
  let responded = false;
  for (let i = start!; i < start! + 1500 && branch.screen === 'fight'; i++) {
    act(branch, i);
    if (Math.abs(branch.world.time - cue.at) < 1e-8 && suggestion(branch.world)?.id === cue.id) {
      const p = branch.world.fighters[0];
      assert.notEqual(mechanics(p), mechanics(s.world.fighters[0]));
      branch.input(cue.key, true);
      responded = true;
      if (cue.id === 'hook') {
        assert.ok(p.saveUsed && !p.rim);
        rescues++;
      }
      if (cue.id === 'recover') assert.ok(p.surgeHeld && mechanics(p).recoveryDrive > 0);
      break;
    }
    branch.advance(duration(i));
  }
  assert.ok(responded, 'lost recorded prompt for seed ' + seed);
  controls++;
  if (branches <= 3) {
    finish(branch);
    assert.equal(branch.career.book.matches, 0);
    assert.equal(branch.rookieWins, 0);
    assert.equal(branch.secondChance.offer(branch), undefined);
    const second = tape.retry(s);
    assert.ok(second && Math.abs(second.world.time - cue.start) < 1e-8);
  }
  assert.equal(
    JSON.stringify([s.world, s.settings, s.career, s.wins, s.seed, s.reason, s.winner, s.rookieWins]),
    previous,
  );
  assert.equal(s.replay.label, label);
  s.watch();
  assert.ok(s.replay.playing);
  assert.equal(tape.retry(s), undefined);
  s.replay.stop();
  s.start('singles', true);
  assert.equal(tape.offer(s), undefined);
}
assert.ok(losses > 0 && branches > 0 && controls === branches && rescues > 0);
console.log({ seeds: 100, losses, branches, controls, rescues, counts });

// At the cap, fail closed and keep the real bout playable.
const overflow = new Session(17);
overflow.start('singles', true);
while (overflow.screen === 'launch') overflow.advance(DT);
for (let i = 0; i < 33000; i++) overflow.input('spin', true);
finish(overflow);
assert.equal(overflow.secondChance.offer(overflow), undefined);
console.log('Bounded tape, replay exclusion, repeated attempts and career isolation passed.');
