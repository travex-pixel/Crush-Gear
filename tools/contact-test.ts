import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { createWorld } from '../src/sim/game/world.ts';
import type { World, GearState } from '../src/sim/types.ts';
import { resetCombat, stepCombat, command, surgeLabel } from '../src/sim/combatResolver.ts';
import { drive, enterFlip, obstacles } from '../src/sim/physics/drive.ts';
import { bankHeight, bankNormal, rimDistance } from '../src/sim/physics/bowlSdf.ts';
import { mechanics } from '../src/sim/combat/state.ts';
import { beginSignature } from '../src/sim/combat/signatures.ts';
import { rollerAngle, bumperHeight, bumpers, speedStrips } from '../src/sim/data/hazards.ts';
import { gears } from '../src/sim/data/gears.ts';
const dt = 1 / 60;
const fresh = (a = 0, b = 2, deck = 0) => {
  const w = createWorld([a, b], deck, 233);
  resetCombat(w);
  w.fighters.forEach((f) => (f.ai = false));
  return w;
};
const heard = (w: World, key: string) => w.events.slots.some((e) => e.serial > 0 && e.type === key);
function step(w: World, ticks = 1) {
  for (let i = 0; i < ticks; i++) {
    w.time += dt;
    stepCombat(w, dt);
    if (w.slow > 0) {
      w.slow = Math.max(0, w.slow - dt / w.scale);
      if (w.slow === 0) w.scale = 1;
    }
  }
}
function oppose(w: World, offset = 0, speed = 7) {
  const [a, b] = w.fighters;
  Object.assign(a, { x: -1.29, z: offset, yaw: Math.PI / 2, vx: speed, vz: 0 });
  Object.assign(b, { x: 1.29, z: 0, yaw: -Math.PI / 2, vx: -speed, vz: 0 });
}
function assertNear(actual: number, expected: number, tolerance = 0.001) {
  assert(Math.abs(actual - expected) <= tolerance, 'expected ' + expected + ', got ' + actual);
}
export function runContactTests() {
  assertNear(bankHeight(0, 0), 0);
  assertNear(bankHeight(4, 9), 0.97);
  assertNear(rimDistance(-13, 0), 0);
  assertNear((Math.acos(bankNormal(4, 9).y) * 180) / Math.PI, 38, 0.25);
  const wheelBench = (wheel: GearState['wheel'], vt: GearState['vt']) => {
    const w = fresh(),
      f = w.fighters[0],
      m = mechanics(f);
    f.wheel = wheel;
    f.vt = vt;
    f.yaw = m.desiredYaw = 0;
    for (let i = 0; i < 170; i++) {
      f.x = f.z = 0;
      drive(w, f, dt);
    }
    return f;
  };
  const stock = wheelBench('NORMAL_BALANCED', 'BALANCED'),
    spike = wheelBench('HIGH_SPEED_SPIKE', 'BALANCED');
  assert(spike.vz > stock.vz * 1.15 && spike.grip < stock.grip);
  const dash = wheelBench('NORMAL_BALANCED', 'FRONT_DASH');
  assert(dash.vz >= stock.vz * 1.15);
  assert(stock.rpm >= 18500);
  assertNear(wheelBench('NORMAL_BALANCED', 'REAR_SPIN').spin / stock.spin, 2.9, 0.001);
  {
    const w = fresh(),
      [a, b] = w.fighters;
    a.battery = 0;
    step(w);
    assert.equal(a.rpm, 0);
    assert.equal(a.ko, 'stall');
    b.damage = 100;
    step(w);
    assert.equal(b.ko, 'destruction');
  }
  {
    const w = fresh(),
      [a, b] = w.fighters;
    oppose(w);
    command(w, b, 'dash');
    assert.equal(surgeLabel(a, w), 'COUNTER!');
    assert(command(w, a, 'surge'));
    assertNear(a.spirit, 25);
    assertNear(a.counter, 0.32);
    assert(!command(w, a, 'surge'));
    assert(heard(w, 'counter'));
  }
  {
    const w = fresh(),
      [a] = w.fighters;
    assert.equal(surgeLabel(a, w), 'SNAP CUT');
    assert(command(w, a, 'surge'));
    assertNear(a.snap, 0.45);
    assert(!command(w, a, 'surge'));
    assertNear(mechanics(a).snapCooldown, 1.8);
  }
  {
    const w = fresh(),
      [a, b] = w.fighters;
    oppose(w);
    step(w);
    assert(a.clash > 0 && b.clash > 0 && heard(w, 'clash'));
    a.surgeHeld = true;
    for (let i = 0; i < 55; i++) {
      if (i % 8 === 0) command(w, a, 'surge');
      step(w);
    }
    assert(w.events.slots.some((e) => e.type === 'clash-win' && e.actor === a.id));
  }
  {
    const w = fresh();
    oppose(w, 0.6, 3);
    const [a, b] = w.fighters;
    a.vt = 'FRONT_DASH';
    b.vt = 'REAR_SPIN';
    a.vz = 7;
    step(w, 4);
    assert(heard(w, 'grind'));
  }
  const ramTransfer = (vt: GearState['vt'], counter = 0) => {
    const w = fresh(),
      [a, b] = w.fighters;
    oppose(w, 0, 0);
    a.vt = vt;
    a.vx = 12;
    a.counter = counter;
    b.yaw = 0;
    b.vx = 0;
    b.x = 0.67;
    b.z = 0;
    step(w);
    return b.vx;
  };
  assert(ramTransfer('FRONT_DASH') >= ramTransfer('BALANCED') * 1.23);
  assert(ramTransfer('FRONT_DASH', 0.32) > ramTransfer('FRONT_DASH') * 1.25);
  {
    const w = fresh(8, 0),
      [wedge, victim] = w.fighters;
    Object.assign(wedge, { x: -1.6, z: 0, vx: 14, yaw: Math.PI / 2, vt: 'FRONT_DASH' });
    Object.assign(victim, { x: 0.4, z: 0, vx: 0, yaw: 0 });
    step(w);
    assert(victim.inverted > 0 && heard(w, 'flip'));
    assert.equal(surgeLabel(victim, w), 'RECOVER!');
    victim.x = 0;
    victim.z = 7.4;
    victim.vx = victim.vz = 0;
    victim.inverted = 4.2;
    command(w, victim, 'surge');
    step(w);
    assert.equal(victim.inverted, 0);
    assert(heard(w, 'recover'));
    Object.assign(victim, { x: 0, z: 0, airborne: 0, inverted: 0.012 });
    step(w);
    assert.equal(victim.ko, 'flip-out');
  }
  {
    const w = fresh(1, 0),
      [wing, plain] = w.fighters;
    Object.assign(wing, { x: 13.24, z: 0, vx: 5, vt: 'FRONT_DASH' });
    step(w);
    assert(wing.rim > 0 && w.scale === 0.35);
    assert.equal(surgeLabel(wing, w), 'RIM SAVE!');
    assert(command(w, wing, 'surge'));
    assert(wing.x < 13 && wing.saveUsed);
    wing.x = 13.6;
    step(w);
    assert.equal(wing.ko, 'ring-out');
    Object.assign(plain, { x: -13.5, z: 0, vt: 'REAR_SPIN' });
    step(w);
    assert.equal(plain.ko, 'ring-out');
  }
  {
    const w = fresh(0, 8),
      [a, b] = w.fighters;
    a.spirit = b.spirit = 100;
    assert(command(w, a, 'signature'));
    step(w, 15);
    assert(command(w, b, 'signature'));
    assert(heard(w, 'super-clash') && w.scale === 0.25);
    a.surgeHeld = true;
    for (let i = 0; i < 180 && !b.ko; i++) {
      if (i % 3 === 0) command(w, a, 'surge');
      step(w);
    }
    assert.equal(b.ko, 'ring-out');
    assert(Math.abs(b.x) > 4 || Math.abs(b.z) > 7);
    assert(heard(w, 'clash-win'));
  }
  {
    const w = fresh(13, 2),
      [mist, wind] = w.fighters;
    oppose(w, 0, 0);
    mist.spirit = wind.spirit = 100;
    command(w, mist, 'signature');
    step(w, 54);
    assert(mechanics(mist).hidden > 0);
    wind.x = mist.x + 2;
    wind.z = mist.z;
    assert(command(w, wind, 'signature'));
    assert.equal(mechanics(mist).hidden, 0);
    assert(heard(w, 'reveal'));
  }
  // Freeze only the opposing motor to make every move's complete phase order
  // and energy accounting observable, independent of rival avoidance.
  let moveCount = 0;
  for (const [i, gear] of gears.entries())
    for (const [move, name] of gear.moves.entries()) {
      const w = fresh(i, 2),
        [a, b] = w.fighters;
      oppose(w, 0, 0);
      a.moveIndex = move;
      a.spirit = 100;
      const initial = b.battery;
      assert(beginSignature(w, a));
      assert.equal(a.signature, name);
      assert(a.spirit === 0 && a.damage >= 15 && a.damage <= 22 && a.battery >= 72 && a.battery <= 82);
      // Hold the target on the flat deck while its attacker moves and telegraphs.
      for (let n = 0; n < 260 && a.phase && !a.ko; n++) {
        b.x = 1.29;
        b.z = 0;
        b.vx = b.vz = b.vy = 0;
        b.y = 0;
        b.stun = 0.4;
        step(w);
      }
      const phases = w.events.slots
        .filter((e) => e.serial && e.type === 'phase' && e.actor === a.id)
        .sort((l, r) => l.serial - r.serial)
        .map((e) => e.text);
      assert.deepEqual(phases, ['WINDUP', 'CALLOUT', 'APEX', 'STRIKE', 'HITSTOP', 'RECOVERY'], name);
      assert(b.battery <= initial);
      moveCount++;
    }
  {
    const w = fresh(0, 2, 3),
      f = w.fighters[0];
    assert(w.arena.block);
    f.x = f.z = 0.2;
    w.time = 1;
    obstacles(w, f);
    assert(f.vy > 0 && heard(w, 'ramp'));
    const roller = fresh(0, 2, 2),
      r = roller.fighters[0];
    r.x = 1.7 * Math.cos(rollerAngle(0));
    r.z = 1.7 * Math.sin(rollerAngle(0));
    r.vz = -5;
    obstacles(roller, r);
    assert(Math.abs(r.z) > 0.5);
    roller.time = 1;
    r.x = bumpers[0].x;
    r.z = bumpers[0].z;
    r.y = 0;
    r.vx = 0;
    assert(bumperHeight(1, 0) > 0.6);
    obstacles(roller, r);
    assert(Math.hypot(r.x - bumpers[0].x, r.z - bumpers[0].z) > 0.7);
    const worlds = fresh(0, 2, 4),
      driver = worlds.fighters[0];
    worlds.time = 1;
    Object.assign(driver, speedStrips[0]);
    obstacles(worlds, driver);
    assert(heard(worlds, 'boost'));
  }
  return {
    moveSequences: moveCount,
    contactScenarios: 'passed',
    stockSpeed: stock.vz,
    dashSpeed: dash.vz,
    spikeSpeed: spike.vz,
    spinRatio: wheelBench('NORMAL_BALANCED', 'REAR_SPIN').spin / stock.spin,
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(runContactTests());
