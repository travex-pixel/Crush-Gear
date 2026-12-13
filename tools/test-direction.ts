import type { EventKind } from '../src/sim/events.ts';
// Run with Node 24: node --experimental-strip-types tools/test-direction.ts
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { CameraDirector } from '../src/camera/cameraDirector.ts';
import { gears } from '../src/sim/data/gears.ts';
import type { World, GearState } from '../src/sim/types.ts';

const camera = new PerspectiveCamera(50, 390 / 844, 0.08, 180);
const director = new CameraDirector(camera);
const fighters = Array.from(
  { length: 2 },
  (_, id) =>
    ({
      id,
      gear: gears[id],
      x: id ? 7 : -7,
      y: 0,
      z: id ? -1 : 1,
      yaw: id ? -0.9 : 0.9,
      ko: '',
      target: 1 - id,
      vx: 0,
      vz: 0,
    }) as GearState,
);
const world = { round: 1, time: 0, fighters } as World;
let serial = 0;
function event(type: EventKind, text = '', actor = 0, target = 1) {
  director.event({
    type,
    text,
    actor,
    target,
    x: 0,
    z: 0,
    value: 1,
    serial: ++serial,
  });
}
function frames(n: number) {
  while (n--) {
    world.time += 1 / 60;
    director.update(world, 1 / 60);
  }
  camera.updateMatrixWorld(true);
  assert.ok(
    [...camera.position.toArray(), ...camera.quaternion.toArray(), camera.fov].every(Number.isFinite),
  );
}
function visible(c: PerspectiveCamera, f: GearState) {
  const v = new Vector3(f.x, f.y + 0.4, f.z).project(c);
  assert.ok(
    Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.84 && v.z < 1 && v.z > -1,
    `offscreen fighter ${f.id}: ${v.toArray()}`,
  );
}
frames(1);
event('launch');
frames(160);
assert.equal(director.shot, 'LAUNCH_TUNNEL');
event('go');
world.time = 0;
event('vt');
frames(1);
assert.equal(director.shot, 'TACTICAL_FOLLOW');
fighters.forEach((f) => visible(camera, f));
for (const aspect of [844 / 390, 390 / 844]) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  frames(1);
  fighters.forEach((f) => visible(camera, f));
}
frames(50);
event('vt');
assert.equal(director.shot, 'TACTICAL_FOLLOW');
frames(45);
event('vt');
assert.equal(director.shot, 'TACTICAL_FOLLOW'); // distant pair stays in-frame on portrait
fighters[0].x = -1.6;
fighters[1].x = 1.6;
event('vt');
frames(1);
assert.equal(director.shot, 'MODE_MACRO');
fighters.forEach((f) => visible(camera, f));
frames(65);
event('vt');
assert.equal(director.shot, 'TACTICAL_FOLLOW');
frames(300);
event('vt');
assert.equal(director.shot, 'MODE_MACRO');
event('clash');
frames(1);
assert.equal(director.shot, 'CLASH_ORBIT');
event('signature');
frames(1);
assert.equal(director.shot, 'FINISHER_CINEMATIC');
event('phase', 'APEX');
frames(1);
event('vt');
frames(1);
assert.equal(director.shot, 'FINISHER_CINEMATIC');
event('super-clash');
frames(1);
assert.equal(director.shot, 'SUPER_CLASH_AERIAL');
event('ko', 'ring-out', 1, -1);
frames(1);
assert.equal(director.shot, 'ZENITH_FLOODLIGHT_KO');
event('win');
frames(70);
assert.equal(director.shot, 'VICTORY_HERO_SKID');
director.mode = 'TACTICAL';
frames(1);
event('signature');
frames(1);
assert.equal(director.shot, 'TACTICAL_FOLLOW');
director.mode = 'LITE';
frames(1);
event('vt');
frames(1);
assert.equal(director.shot, 'TACTICAL_FOLLOW');
director.mode = 'FULL';
frames(1);
event('save');
frames(1);
assert.equal(director.shot, 'RIM_CLAW_SAVE_CAM');
console.log(
  'Camera direction: event priority, uninterrupted finish sequence, portrait pair coverage, finite camera and motion-mode locks passed.',
);

// Replaying a batch of release events after several seconds must not put
// a low launch lens behind the near rail at the first tactical decision.
for (const aspect of [390 / 844, 844 / 390]) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  director.mode = 'FULL';
  director.reducedMotion = false;
  director.reset();
  Object.assign(fighters[0], { x: 3, z: 7.1, y: 0.1, yaw: -2.2 });
  Object.assign(fighters[1], { x: -2, z: 5.5, y: 0, yaw: 1.1 });
  world.time = 5.96;
  event('go');
  frames(1);
  assert.ok(camera.position.y > 3, 'Do not run a stale launch chase near the rim');
  for (const f of fighters) visible(camera, f);
}
console.log('Delayed launch delivery at the near bank passed in both orientations.');
