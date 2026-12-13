import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { castKit } from '../src/render/gearKits.ts';
import type { Casting } from '../src/render/gearGeometry.ts';
import { WHEELBASE } from '../src/render/modelScale.ts';
import { gears } from '../src/sim/data/gears.ts';
import { canSwap, customGear } from '../src/sim/game/workshop.ts';
import { Session } from '../src/sim/game/session.ts';
import { support } from '../src/sim/physics/contact.ts';

// Compare actual assembled geometry in world space, independent of camera zoom.
function bounds(c: Casting) {
  const g = c.geometry();
  assert(g.getAttribute('position').count > 0);
  for (const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite));
  const b = g.boundingBox!.clone();
  g.dispose();
  return b;
}
const driver = new Session(100).world.fighters[0];
const roster = [...gears, ...gears.filter(canSwap).map((g) => customGear(g, true))];
for (const gear of roster) {
  const k = castKit(gear);
  const id = gear.id + ' ' + gear.weapon;
  const body = bounds(k.body);
  const front = bounds(k.front).translate(new Vector3(...k.frontPivot));
  const reach = support({ ...driver, gear }, 1);
  assert(Math.abs(reach - front.max.z) < 0.045, id + ' front reach ' + front.max.z + ' vs ' + reach);
  assert(front.min.y >= 0, id + ' ground clearance ' + front.min.y);
  body.union(front).union(bounds(k.cell).translate(new Vector3(0, 0.815, -0.76)));
  if (k.rear) body.union(bounds(k.rear));
  const wheel = bounds(k.wheel);
  assert.equal(k.axles.length, 4, id);
  for (const [i, a] of k.axles.entries()) {
    assert.equal(a.z, ((i < 2 ? -1 : 1) * WHEELBASE) / 2, id);
    assert.equal(a.y, a.r, id);
    assert(a.r >= 0.18 && a.r <= 0.21, id + ' tyre radius');
    assert(Math.abs(a.x) >= 0.46 && Math.abs(a.x) <= 0.54, id + ' track');
    assert.equal(Math.sign(a.x), i % 2 ? 1 : -1, id);
    const box = wheel.clone();
    if (a.x < 0) [box.min.x, box.max.x] = [-box.max.x, -box.min.x];
    body.union(box.translate(new Vector3(a.x, a.y, a.z)));
  }
  const size = body.getSize(new Vector3());
  assert(size.z >= 2.5 && size.z <= 2.85, id + ' length ' + size.z);
  assert(size.y >= 0.85 && size.y <= 1.1, id + ' height ' + size.y);
  assert(size.x >= 1.34 && size.x <= 2.04, id + ' width ' + size.x);
}
console.log(roster.length, 'builds passed geometry, reach, wheelbase, track and size checks.');
