import * as THREE from 'three';
import { GearModel } from '../src/render/gears.ts';
import { createWorld } from '../src/sim/game/world.ts';
import { gears } from '../src/sim/data/gears.ts';
import assert from 'node:assert/strict';
let cases = 0;
for (let i = 0; i < gears.length; i++) {
  const scene = new THREE.Scene(),
    w = createWorld([i, 1]),
    f = w.fighters[0],
    g = new GearModel(scene, f.gear);
  f.vx = 0;
  f.vz = 8;
  f.yaw = 0;
  f.timer = 1;
  f.rpm = 16400;
  for (const hz of [30, 60, 120]) {
    for (const sign of [-1, 1]) {
      for (let k = 0; k < hz; k++) g.update(f, 1 / hz);
      const args = {
        x: f.x + sign * 0.685,
        z: f.z + 0.36,
        type: 'impact',
        actor: 1,
        target: 0,
        targetPart: 'wheel',
        value: 15,
      };
      g.impact(args, f);
      for (let k = 0; k < hz / 15; k++) g.update(f, 1 / hz);
      assert(g.carrier.rotation.z * sign > 0.13, g.gear.id + ' roll ' + g.carrier.rotation.z);
      assert(g.carrier.position.y > 0.075);
      for (let k = 0; k < hz; k++) g.update(f, 1 / hz);
      assert(Math.abs(g.carrier.rotation.z) < 0.002);
      const p = g.front.position.z;
      g.impact({ ...args, x: f.x, z: f.z + 1.35, targetPart: 'front' }, f);
      for (let k = 0; k < hz / 15; k++) g.update(f, 1 / hz);
      assert(g.front.position.z < p - 0.028, g.gear.id + ' nose ' + g.front.position.z + ' ' + p);
      assert(g.carrier.rotation.x < -0.09);
      cases++;
    }
  }
  const baseline = g.unis.motorAngle.value;
  f.vt = 'REAR_SPIN';
  f.spinYaw = 1;
  g.update(f, 0.033);
  assert(g.unis.motorAngle.value !== baseline);
  f.ko = 'destruction';
  f.rpm = 0;
  const stoppedAt = g.unis.motorAngle.value;
  for (let k = 0; k < 60; k++) g.update(f, 1 / 60);
  assert(g.unis.motorAngle.value === stoppedAt);
  assert(Math.abs(g.carrier.rotation.z) > 0.11);
  const next = createWorld([i, 1]).fighters[0];
  next.yaw = 0;
  g.update(next, 1 / 60);
  assert(Math.abs(g.carrier.rotation.z) < 0.001);
  assert.equal(g.collapse, 0);
  g.dispose();
  assert.equal(scene.children.length, 0);
}
console.log(
  'Rig checks passed',
  cases,
  'side & nose impulses (27 rigs x 30/60/120 Hz x 2 sides), VT spin, destruction, reset and disposal.',
);
