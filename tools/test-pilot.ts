// Exercise movement decisions without the auto-fighter's tactical dispatcher.
import assert from 'node:assert/strict';
import { Session, DT } from '../src/sim/game/session.ts';
import { intentLabel, plan } from '../src/sim/ai/pilot.ts';
import { mechanics } from '../src/sim/combat/state.ts';

const session = new Session(2026);
session.configure({ gear: 1, rival: 8, tier: 1, arena: 0 });
session.start('singles', true);
while (session.screen === 'launch') session.advance(DT);
const w = session.world,
  [f, rival] = w.fighters;
const m = mechanics(f);
function step() {
  m.brainTick = 0;
  plan(w, f, DT, () => assert.fail('Smart Pilot issued an automatic command'));
}
step();
assert.equal(intentLabel(f), 'Flanking');
assert.ok(Math.abs(m.pilot.exitZ) > 2);
const lane = m.pilot.exitZ;
w.time = f.timer = 0.15;
rival.z += 1.1;
step();
assert.equal(m.pilot.exitZ, lane, 'Commit to the lane through a rival course change');

w.time = f.timer = 2;
f.x = -1;
f.z = 0;
f.vx = f.vz = 0;
rival.x = 1.5;
rival.z = 0;
m.lastImpact = w.time;
step();
assert.equal(intentLabel(f), 'Breaking away');
assert.equal(f.vt, 'BALANCED');
session.input('dash', true);
step();
assert.equal(intentLabel(f), 'Attacking');
assert.equal(f.vt, 'FRONT_DASH');
assert.ok(m.pilot.orderUntil > w.time);
w.time = f.timer = 3;
f.z = 8;
f.vz = 4;
step();
assert.equal(intentLabel(f), 'Escaping');
assert.ok(Math.cos(m.desiredYaw) < 0, 'Steer back into the bowl');
f.spirit = 100;
f.clash = 0.5;
step();
assert.equal(f.spirit, 100);
assert.equal(f.surgeHeld, false);
console.log(
  'Pilot lane, disengage, command priority, rim steering and player resource ownership passed.',
);
