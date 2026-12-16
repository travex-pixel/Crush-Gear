import type { EventKind } from '../src/sim/events.ts';
// Run with Node 24: node --experimental-strip-types tools/test-direction.ts
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { CameraDirector } from '../src/camera/cameraDirector.ts';
import { gears } from '../src/sim/data/gears.ts';
import { createWorld } from '../src/sim/game/world.ts';
import { contactYaw, contactProfile } from '../src/sim/physics/contact.ts';
import { bankHeight } from '../src/sim/physics/bowlSdf.ts';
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

// Test entire mechanical silhouettes, including the leading weapon and the
// trailing blade. Seeing only the center point does not make a clear replay.
function assertSafe(f: GearState, label: string) {
  const yaw = contactYaw(f);
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  const point = new Vector3();
  const check = (x: number, y: number, z: number) => {
    point.set(f.x + c * x + s * z, f.y + y, f.z + c * z - s * x).project(camera);
    if (!(Math.abs(point.x) < 0.975 && point.y < 0.76 && point.y > -0.72 && point.z < 1 && point.z > -1))
      assert.fail(`${label} ${f.id} outside safe bounds: ${point.toArray()}`);
  };
  for (const part of contactProfile(f).parts) {
    check(part.x - part.r, 0.2, part.z);
    check(part.x + part.r, 0.2, part.z);
    check(part.x, 0.2, part.z - part.r);
    check(part.x, 0.2, part.z + part.r);
  }
  check(0, 1, -0.78);
  check(0, 0, 0);
}

for (const aspect of [390 / 844, 844 / 390, 360 / 800, 16 / 9]) {
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  for (let i = 0; i < 5; i++) {
    // The edge of the rail, the stage with moving obstacles and both
    // championship spin blocks all need a clear approach at replay speed.
    const tape = createWorld([8, 1], i);
    const [a, b] = tape.fighters;
    director.reset();
    director.mode = i === 1 ? 'TACTICAL' : 'FULL';
    director.reducedMotion = i === 3;
    for (let j = 0; j < 150; j++) {
      tape.time = j / 60;
      a.x = Math.sin(j * 0.02) * 2.5;
      b.x = Math.cos(j * 0.06) * 2 + 2.7;
      a.z = Math.min(7.8, -6 + 0.12 * j);
      b.z = Math.min(7.8, 0.08 * j - 1);
      a.y = bankHeight(a.x, a.z);
      b.y = bankHeight(b.x, b.z);
      a.yaw = j * 0.15;
      b.yaw = j * 0.4;
      if (j === 108) event('impact', 'SIDE SHRED');
      if (j === 124) {
        a.ko = 'ring-out';
        event('ko', 'ring-out', 0, -1);
        event('win', 'ring-out', 1, -1);
      }
      if (j >= 124) {
        a.y = 1 + (j - 124) * 0.13;
        a.z += (j - 124) * 0.24;
      }
      director.update(tape, 1 / 60, true);
      for (const f of tape.fighters) {
        assertSafe(f, 'Replay');
        // Sample the actual camera-to-axle ray crossing the near bank.
        if (!f.ko && tape.arena.id === 'tobita') {
          const eye = camera.position;
          for (let step = 1; step <= 24; step++) {
            const t = step / 24;
            const y = (1 - t) * (f.y + 0.2) + t * eye.y;
            assert.ok(
              y > bankHeight(f.x + (eye.x - f.x) * t, f.z + (eye.z - f.z) * t),
              'No bank masking the axle',
            );
          }
        }
      }
      assert.equal(director.zenith, null);
    }
  }
  director.mode = 'FULL';
  director.reducedMotion = false;
  for (const id of [0, 1]) {
    for (let edge = 0; edge < 12; edge++) {
      const w = createWorld([1, 8], 0);
      const winner = w.fighters[id];
      const loser = w.fighters[1 - id];
      const angle = (edge * Math.PI) / 6;
      director.reset();
      winner.x = Math.sin(angle) * 8;
      winner.z = Math.cos(angle) * 8;
      winner.y = bankHeight(winner.x, winner.z);
      winner.yaw = 2.4 * angle;
      loser.x = winner.x + Math.sin(winner.yaw + 0.74) * 2.1;
      loser.z = winner.z + Math.cos(winner.yaw + 0.74) * 2.1;
      loser.y = bankHeight(loser.x, loser.z);
      loser.ko = 'destruction';
      director.update(w, 1 / 60);
      event('ko', 'destruction', loser.id, -1);
      event('win', 'destruction', winner.id, -1);
      for (let j = 0; j < 108; j++) {
        director.update(w, 1 / 60);
        assert.equal(director.shot, 'VICTORY_HERO_SKID');
        assertSafe(winner, 'Winner');
        const v = new Vector3(winner.x, winner.y + 0.4, winner.z).project(camera);
        assert.ok(Math.abs(v.x) < 0.18 && Math.abs(v.y) < 0.18, 'Winner is centered');
        const ex = camera.position.x - winner.x,
          ez = camera.position.z - winner.z;
        const dx = loser.x - winner.x,
          dz = loser.z - winner.z;
        if (ex * dx + ez * dz > 0)
          assert.ok(
            Math.abs(ex * dz - ez * dx) > 1.2 * Math.hypot(ex, ez),
            'No disabled rival in foreground',
          );
      }
    }
  }
}
// The eliminated far-side pair must not dictate the replay zoom.
const royale = createWorld([1, 8, 3, 5]);
royale.fighters[0].ko = royale.fighters[1].ko = 'ring-out';
royale.fighters[0].x = 42;
royale.fighters[1].z = -50;
director.reset();
director.update(royale, 1 / 60, true);
assertSafe(royale.fighters[2], 'Royale');
assertSafe(royale.fighters[3], 'Royale');
assert.ok(camera.position.length() < 24);
director.reset();
event('win', 'Draw', 0, -1);
frames(2);
assert.equal(director.shot, 'BROADCAST_ESTABLISH');
const team = createWorld([2, 5]);
team.fighters[0].ko = 'destruction';
director.reset();
event('super-clash');
event('ko', 'destruction', 0, -1);
event('win', 'destruction', 1, -1);
director.update(team, 1 / 60, false, true);
assert.equal(director.shot, 'BROADCAST_ESTABLISH');
assert.equal(director.zenith, null);
for (const f of team.fighters) assertSafe(f, 'Team');
console.log('Winning side, split team result, draw, replay framing, five stages and complete weapon extents passed.');
