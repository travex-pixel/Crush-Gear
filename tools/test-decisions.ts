import assert from 'node:assert/strict';
import { createWorld } from '../src/sim/game/world.ts';
import { command, resetCombat, canSidestep, surgeLabel } from '../src/sim/combatResolver.ts';
import { mechanics } from '../src/sim/combat/state.ts';
import { waitFor, recharge, TP_SECONDS } from '../src/sim/combat/tactics.ts';
import { signatureContact, startClash, updateClash } from '../src/sim/combat/signatures.ts';
import { suggestion } from '../src/sim/game/guidance.ts';
import { DT } from '../src/sim/game/session.ts';
import { gears } from '../src/sim/data/gears.ts';
import { circuitSpirits } from '../src/render/circuitSpirits.ts';

function pair() {
  const w = createWorld([1, 8]);
  resetCombat(w);
  w.time = 5;
  for (const f of w.fighters) {
    f.ai = false;
    f.rpm = 17000;
    f.x = f.id ? 2.4 : -2.4;
    f.z = 0;
  }
  return w;
}
{
  const w = pair(),
    [f, r] = w.fighters,
    m = mechanics(f);
  assert(command(w, f, 'spin'));
  assert.equal(m.tp, 2);
  const before = w.events.count;
  for (let i = 0; i < 60; i++) assert(!command(w, f, 'surge'));
  assert.equal(w.events.count, before);
  assert.equal(m.tp, 2);
  w.time += 0.5;
  assert(command(w, f, 'surge'));
  assert.equal(m.tp, 0);
  assert(f.opening > 0 && m.overrun > 0);
  assert.equal(f.spirit, 0);
  r.telegraph = 0.3;
  assert(!suggestion(w));
  assert(!canSidestep(w, f));
  assert(!command(w, f, 'spin'));
  for (let i = 0; i < Math.ceil((1 / DT) * TP_SECONDS) + 1; i++) {
    w.time += DT;
    recharge(f, DT);
  }
  assert.equal(waitFor(w, f, 'spin'), 0);
  assert.equal(suggestion(w)?.id, 'evade');
  assert(command(w, f, 'spin'));
  assert(m.tp < 1);
  assert(command(w, f, 'dash'), 'last-point evade earns an immediate free return');
  assert(m.returnRam > w.time && !m.overrun);
  assert(!command(w, f, 'dash'));
  resetCombat(w);
  assert.equal(mechanics(f).tp, 3);
}
{
  const w = pair(),
    [f, r] = w.fighters;
  mechanics(f).tp = 0;
  f.inverted = 2;
  assert(command(w, f, 'surge') && mechanics(f).recoveryDrive > 0);
  f.inverted = 0;
  f.rim = 0.3;
  assert(command(w, f, 'surge') && f.saveUsed);
  assert.equal(mechanics(f).tp, 0);
  f.spirit = 100;
  assert(command(w, f, 'signature'));
  r.spirit = 100;
  assert(command(w, r, 'signature'));
  const m = mechanics(f);
  assert(command(w, f, 'surge'));
  for (let i = 0; i < 30; i++) assert(!command(w, f, 'surge'));
  const score = m.clashScore;
  f.clash = r.clash = 1.6;
  assert(command(w, f, 'surge'));
  assert.equal(m.clashScore, score + 1.25);
  for (let i = 0; i < 30; i++) assert(!command(w, f, 'surge'));
  assert.equal(m.clashScore, score + 1.25);
}
for (const side of [0, 1]) {
  const w = pair(),
    [a, b] = w.fighters;
  startClash(w, a, b);
  const hold = w.fighters[side],
    mash = w.fighters[1 - side];
  mechanics(hold).tp = mechanics(mash).tp = 0;
  assert(command(w, hold, 'surge'));
  hold.surgeHeld = true;
  for (let i = 0; i < 60 && a.clash > 0; i++) {
    mash.surgeHeld = i % 3 === 0;
    if (mash.surgeHeld) assert.equal(command(w, mash, 'surge'), i === 0);
    updateClash(w, a, DT);
  }
  assert.equal(w.events.slots.find((e) => e.type === 'clash-win')?.actor, side);
}
function strike(answer: 'block' | 'dodge' | 'none' | 'miss') {
  const w = pair(),
    [f, r] = w.fighters;
  r.spirit = 100;
  assert(command(w, r, 'signature'));
  r.phase = 'APEX';
  r.phaseTime = 1;
  assert.equal(surgeLabel(f, w), 'BLOCK!');
  if (answer === 'dodge') {
    assert(!canSidestep(w, f));
    r.phaseTime = 0.35;
    assert(canSidestep(w, f));
    assert(command(w, f, 'spin'));
    assert(Math.abs(f.vz) > 10);
  } else if (answer !== 'none') {
    assert(command(w, f, 'surge'));
    assert.equal(mechanics(f).tp, 1);
    assert(!command(w, f, 'spin'));
  }
  r.phase = 'STRIKE';
  if (answer !== 'miss') {
    f.x = -1.27;
    r.x = 1.27;
  }
  r.vx = -12;
  assert.equal(signatureContact(w, r, f), answer !== 'miss');
  const parries = w.events.slots.filter((e) => e.type === 'block' && e.value === 1);
  assert.equal(parries.length, answer === 'block' ? 1 : 0);
  if (answer === 'block') {
    assert.equal(f.inverted, 0);
    assert.equal(mechanics(f).tp, 2);
  }
  if (answer === 'miss') assert.equal(mechanics(f).tp, 1);
  return f.damage;
}
const damage = strike('none'),
  chip = strike('block');
assert(chip > 0 && chip < damage / 2);
assert.equal(strike('miss'), 0);
strike('dodge');
assert.equal(new Set(gears.map((g) => g.id)).size, 27);
for (const g of gears.slice(15)) assert(circuitSpirits[g.spirit], g.name + ' art');
console.log(
  { damage, chip },
  'Commitment, pressure, TP, free saves, both lock winners, one beat, dodge, real block, miss and art passed.',
);
