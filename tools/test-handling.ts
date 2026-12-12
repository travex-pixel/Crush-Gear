import assert from 'node:assert/strict';
import { createWorld } from '../src/sim/game/world.ts';
import { command, resetCombat, stepCombat } from '../src/sim/combatResolver.ts';
import { signatureCost } from '../src/sim/combat/signatures.ts';
import { DT } from '../src/sim/game/session.ts';

function pair(gear = 0) {
  const w = createWorld([gear, 2]);
  resetCombat(w);
  const [a, b] = w.fighters;
  a.ai = b.ai = false;
  return { w, a, b };
}
{
  const { w, a, b } = pair();
  a.x = -3;
  b.x = 3;
  a.z = b.z = 6.5;
  command(w, b, 'dash');
  command(w, a, 'spin');
  assert.ok(a.vz < -6, 'Rear shift should kick towards the open side of the ring');
  const charge = a.battery;
  command(w, a, 'spin');
  assert.equal(a.battery, charge);
  assert.equal(w.events.slots.filter((e) => e.type === 'evade').length, 1);
  stepCombat(w, DT);
  assert.ok(a.voltage < 3.2 && a.voltage > 2.1);
  a.battery = 0;
  stepCombat(w, DT);
  assert.equal(a.voltage, 0);
}
{
  const { w, a } = pair();
  a.spirit = 100;
  const cost = signatureCost(a);
  a.battery = cost - 1;
  assert.equal(command(w, a, 'signature'), false);
  a.battery = 100;
  assert.ok(command(w, a, 'signature'));
  assert.equal(a.battery, 100 - cost);
  assert.ok(a.weaponDamage > 0 && a.bodyDamage > 0 && a.wheelDamage === 0);
}
function hitFlank(exposed: boolean) {
  const { w, a, b } = pair();
  Object.assign(a, { x: -1.6, z: 0, vx: 9 });
  Object.assign(b, { x: 0.4, z: 0, yaw: 0, phase: exposed ? 'RECOVERY' : '', phaseTime: 0.3 });
  stepCombat(w, DT);
  assert.ok(b.wheelDamage > b.weaponDamage);
  assert.ok(b.bodyDamage > 0 && a.weaponDamage > 0 && !a.bodyDamage);
  if (exposed) assert.ok(w.events.slots.some((e) => e.text === 'PUNISH'));
  return b.damage;
}
assert.ok(hitFlank(true) > hitFlank(false) * 1.25);
function reach(gear: number) {
  const { w, a, b } = pair(gear);
  Object.assign(a, { x: -1.5, z: 0, vx: 3 });
  Object.assign(b, { x: 1.45, z: 0 });
  stepCombat(w, DT);
  return b.damage;
}
assert.ok(
  reach(0) > 0 && reach(11) === 0,
  'Sword tip should make contact before the shorter racing wedge',
);
console.log('Dodge, voltage, signature cost, component wear, recovery punish and tip reach passed.');
