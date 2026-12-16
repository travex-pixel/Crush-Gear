import assert from 'node:assert/strict';
import { resetCombat, stepCombat, command } from '../src/sim/combatResolver.ts';
import { takeHit } from '../src/sim/combat/wear.ts';
import { gears } from '../src/sim/data/gears.ts';
import { EventBus } from '../src/sim/events.ts';
import { createWorld } from '../src/sim/game/world.ts';
import { customGear, canSwap } from '../src/sim/game/workshop.ts';
import { componentContact, contactProfile, contactYaw, support } from '../src/sim/physics/contact.ts';

const fresh = () => {
  const w = createWorld([1, 8], 0, 42);
  resetCombat(w);
  for (const f of w.fighters) f.ai = false;
  return w;
};
const tick = (w: ReturnType<typeof fresh>) => {
  w.time += 1 / 60;
  stepCombat(w, 1 / 60);
};
const near = (a: number, b: number) => assert(Math.abs(a - b) < 1e-6, 'Expected ' + b + ', got ' + a);
let variants = 0;
{
  const [f] = fresh().fighters;
  for (const stock of gears) {
    for (const gear of canSwap(stock) ? [stock, customGear(stock, true)] : [stock]) {
      for (const wheel of ['NORMAL_BALANCED', 'HIGH_SPEED_SPIKE', 'WIDE_GRIP'] as const) {
        f.gear = gear;
        f.wheel = wheel;
        const p = contactProfile(f);
        assert.equal(p, contactProfile(f));
        assert(p.parts.length <= 24);
        near(Math.max(...p.weapon.parts.map((q) => q.z + q.r)), support(f, 1));
        assert.equal(p.parts.filter((q) => q.kind === 'wheel').length, 4);
        assert.equal(
          p.parts.some((q) => q.kind === 'rear'),
          !!gear.rear,
          gear.name,
        );
        variants++;
      }
    }
  }
}

{
  // The Octo Whip forks around a straight, centered blade. The outer tips
  // should only catch it when the blade enters one of their actual lanes.
  const octo = gears.findIndex((g) => g.id === 'tentacle');
  const [a, b] = createWorld([octo, 0]).fighters;
  Object.assign(a, { x: 0, z: 0, yaw: 0 });
  Object.assign(b, { x: 0, z: 2.94, yaw: Math.PI });
  assert.equal(componentContact(a, b), null);
  const tip = contactProfile(a).weapon.parts.find((p) => p.x > 0 && p.z + p.r > 1.51);
  assert(tip, 'Octo Whip lost its outer tip');
  b.x = tip.x;
  assert.equal(componentContact(a, b)?.aPart, 'front');

  // Rotate the outermost tips onto a common axis. They can meet beyond
  // the old 3.18-unit rejection radius, even when neither rig is moving.
  b.gear = a.gear;
  a.yaw = -Math.atan2(tip.x, tip.z);
  b.yaw = Math.PI + a.yaw;
  b.x = 0;
  b.z = 2 * (Math.hypot(tip.x, tip.z) + tip.r) + 0.005;
  assert.equal(componentContact(a, b), null);
  b.z -= 0.01;
  const touched = componentContact(a, b);
  assert(touched && touched.aPart === 'front' && touched.bPart === 'front');
  near(touched.depth, 0.005);
}

{
  const [a, b] = fresh().fighters;
  Object.assign(a, { x: 0, z: 4, yaw: 0 });
  Object.assign(b, { x: 0, z: 0, yaw: Math.PI });
  const start = { x: 0, z: -4, yaw: 0 };
  assert.equal(componentContact(a, b), null);
  // Travel farther than both hulls in a single step. Both endpoints are clear.
  const c = componentContact(a, b, 0, start);
  assert(c);
  near(c.time, (4 - support(a, 1) - support(b, 1)) / 8);
  near(c.nz, 1);
  near(c.nx, 0);
  near(c.z, -support(b, 1));
  assert.equal(c.aPart, 'front');
  assert.equal(c.bPart, 'front');
  a.z = -2.1;
  b.x = 0.335;
  b.yaw = Math.PI / 2;
  const side = componentContact(a, b);
  assert(side);
  assert.equal(side.bPart, 'wheel');
  near(side.nz, 1);
  assert.equal(c.bPart, 'front', 'static query overwrote live sweep');
  a.x = 3;
  a.z = 4;
  assert.equal(componentContact(a, b, 0, { ...start, x: 3 }), null);
  a.x = 0;
  a.z = -2.1;
  a.spinYaw = Math.PI;
  near(contactYaw(a), Math.PI);
  assert.equal(componentContact(a, b), null);
  a.z = -1.95;
  assert.equal(componentContact(a, b)?.aPart, 'rear');
  a.x = b.x;
  a.z = b.z;
  a.yaw = b.yaw;
  a.spinYaw = 0;
  const overlap = componentContact(a, b);
  assert(overlap && overlap.depth > 0);
  near(Math.hypot(overlap.nx, overlap.nz), 1);
}

{
  const w = fresh(),
    [a, b] = w.fighters;
  // Force the same physical scrape to persist longer than the normal impact cooldown.
  for (let i = 0; i < 50; i++) {
    Object.assign(a, { x: 0, z: -2.1, yaw: 0, vz: 7, vx: 0 });
    Object.assign(b, { x: 0.335, z: 0, yaw: Math.PI / 2, vx: 0, vz: 0, stun: 0.2 });
    tick(w);
  }
  const hits = w.events.slots.filter((e) => e.type === 'impact' || e.type === 'grind');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].actorPart, 'front');
  assert.equal(hits[0].targetPart, 'wheel');
  assert(b.wheelDamage > 0 && b.weaponDamage === 0);
  const prev = b.wheelDamage;
  takeHit(b, 4, 0, 'rear');
  near(b.wheelDamage, prev);
  near(b.weaponDamage, 4);
  const bus = new EventBus();
  bus.emit('impact', 0, 1, 0, 0, 6, 'DIRECT HIT', 'front', 'wheel');
  for (let i = 0; i < bus.slots.length; i++) bus.emit('launch', 1);
  assert.equal(bus.slots[0].actorPart, undefined);
  assert.equal(bus.slots[0].targetPart, undefined);
}

{
  const w = fresh(),
    [a, b] = w.fighters;
  a.vx = 10;
  command(w, a, 'dash');
  w.time = 0.2;
  command(w, a, 'spin');
  near(a.vx, 8.4);
  near(a.opening, 0.38);
  // A genuine close-range guard immediately after a shift must still work.
  w.time = 1;
  a.opening = 0;
  command(w, a, 'dash');
  w.time = 1.2;
  Object.assign(b, { x: a.x + 3, z: a.z, vt: 'FRONT_DASH' });
  command(w, a, 'spin');
  near(a.opening, 0);
  near(a.vx, 8.4);
}

function block(timed: boolean, wear = 0) {
  const w = fresh(),
    [a, b] = w.fighters;
  Object.assign(a, { x: -1.44, z: 0, yaw: Math.PI / 2, vx: 11, vz: 0, vt: 'FRONT_DASH' });
  Object.assign(b, { x: 1.44, z: 0, yaw: -Math.PI / 2, vx: 0, vz: 0, spin: 8 });
  if (timed) assert(command(w, b, 'spin'));
  else b.vt = 'REAR_SPIN';
  a.damage = b.damage = wear;
  tick(w);
  assert(w.events.slots.some((e) => e.type === 'impact' && e.text === 'DEFLECTION'));
  assert(!w.events.slots.some((e) => e.text === 'DIRECT HIT'));
  assert(b.spinYaw);
  return { damage: b.damage, recoil: a.damage, opening: a.opening };
}
const guard = block(true),
  passive = block(false);
assert(guard.damage < passive.damage && guard.opening > passive.opening);

// At the same near-failure load a timed parry breaks the ram first.
// Missing the timing leaves the defender taking most of the impulse.
const precise = block(true, 99.9), late = block(false, 99.9);
assert(precise.recoil === 100 && precise.damage < 100);
assert(late.recoil < 100 && late.damage === 100);

// Same seeds, wheel line and motor. Increased ballast buys stability on
// contact, but the overloaded tyres need longer to recover their grip.
function broadside(mass: number, speed: number) {
  const w = fresh();
  const [a, b] = w.fighters;
  b.gear = { ...b.gear, mass };
  Object.assign(a, { x: 0, z: -2.02, yaw: 0, vz: speed, vx: 0 });
  Object.assign(b, { x: 0.335, z: 0, yaw: Math.PI / 2, vx: 0, vz: 0 });
  tick(w);
  assert(b.damage > 0, 'Expected a side hit');
  return { shove: b.vz, recovery: b.stun };
}
const light = broadside(1, 12),
  heavy = broadside(1.6, 12);
assert(heavy.shove < light.shove && heavy.shove > light.shove * 0.8);
assert(heavy.recovery > light.recovery && light.recovery > 0);
assert(broadside(1.6, 3).shove / broadside(1, 3).shove < heavy.shove / light.shove);
console.log(
  variants,
  'stock and custom wheel profiles, swept parts, wear, spin guards, suspension and sustained scrape tests passed.',
);
