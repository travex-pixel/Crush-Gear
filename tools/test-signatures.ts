import assert from 'node:assert/strict';
import { Mesh, Scene } from 'three';
import {
  choreography,
  selectedDefinition,
  signatureDefinition,
  signatureProgress,
} from '../src/sim/combat/choreography.ts';
import { beginSignature, signatureContact, updateSignature } from '../src/sim/combat/signatures.ts';
import { resetCombat, stepCombat } from '../src/sim/combatResolver.ts';
import { gears } from '../src/sim/data/gears.ts';
import { createWorld } from '../src/sim/game/world.ts';
import { Spirits } from '../src/vfx/spirits.ts';

const phases = ['WINDUP', 'CALLOUT', 'APEX', 'STRIKE', 'HITSTOP', 'RECOVERY'];
const dt = 1 / 60;
const tested = new Set<string>();
const moves = new Set<string>();
const scene = new Scene();
const spirits = new Spirits(scene);
function bench(index: number, moveIndex: number) {
  const w = createWorld([index, 1]);
  resetCombat(w);
  const [a, b] = w.fighters;
  a.ai = b.ai = false;
  a.spirit = 100;
  a.moveIndex = moveIndex;
  a.rpm = b.rpm = 17000;
  a.x = -2.5;
  b.x = 2.5;
  a.yaw = Math.PI / 2;
  b.yaw = -a.yaw;
  return w;
}

for (const [index, g] of gears.entries())
  for (const [moveIndex, move] of g.moves.entries()) {
    const id = g.id + ' / ' + move;
    const w = bench(index, moveIndex);
    const [a, b] = w.fighters;
    const def = selectedDefinition(a);
    assert.ok(def && def.gear === g.id && def.move === move, id);
    assert.ok(!tested.has(id));
    tested.add(id);
    moves.add(move);
    assert.equal(signatureDefinition(a), undefined);
    assert.ok(beginSignature(w, a), id);
    assert.equal(a.battery, 100 - def.battery);
    assert.equal(a.damage, def.wear);
    assert.equal(a.spirit, 0);
    assert.equal(signatureDefinition(a), def);
    assert.ok(!beginSignature(w, a));
    let last = 0;
    let visual = false;
    for (let i = 0; i < 280 && a.phase; i++) {
      const t = signatureProgress(a);
      assert.ok(t >= last && t <= 1, id + ' progression');
      last = t;
      // Build real CPU-side Three buffers without a browser or GPU. This checks
      // finite transforms and disposal, not colours, occlusion or shot quality.
      if (!visual && t >= 0.5) {
        visual = true;
        for (const reduced of [false, true]) {
          spirits.update(w, reduced);
          let vertices = 0;
          for (const m of scene.children) {
            if (!(m instanceof Mesh) || m.name === 'Cel night' || !m.visible) continue;
            const count = m.geometry.drawRange.count;
            vertices += count;
            for (const attr of ['position', 'tint']) {
              const data = m.geometry.getAttribute(attr).array;
              assert.ok(data.subarray(0, count * 3).every(Number.isFinite), id + ' ' + attr);
            }
          }
          assert.ok(vertices > 0, id + ' 3D');
        }
      }
      // Hold the target on its mark, but let the attacker's real motor and
      // contact profile carry it all the way through the approach and recoil.
      b.x = 2.5;
      b.z = b.y = b.vx = b.vz = b.vy = 0;
      b.stun = 0.5;
      w.time += dt;
      stepCombat(w, dt);
      w.slow = Math.max(0, w.slow - dt / w.scale);
      if (!w.slow) w.scale = 1;
    }
    assert.equal(a.phase, '', id);
    assert.equal(a.signature, '', id);
    assert.ok(visual, id);
    const events = w.events.slots
      .filter((e) => e.serial && e.actor === a.id)
      .sort((l, r) => l.serial - r.serial);
    assert.deepEqual(
      events.filter((e) => e.type === 'phase').map((e) => e.text),
      phases,
      id,
    );
    const impacts = events.filter((e) => e.type === 'impact' && e.text === move);
    assert.equal(impacts.length, def.hits, id);
    for (const hit of impacts) {
      assert.ok(hit.actorPart && hit.targetPart && hit.value > 0, id + ' physical contact');
      assert.ok(Math.hypot(hit.x - 2.5, hit.z) < 1.7, id + ' contact location');
    }
    spirits.update(w, false);
    assert.ok(!scene.children.some((m) => m.visible), id + ' clean exit');
    // Separate the rigs just beyond nose reach. Even the vortex and hammer
    // must not transfer damage or pause the clock from this distance.
    const miss = bench(index, moveIndex);
    const [source, victim] = miss.fighters;
    assert.ok(beginSignature(miss, source));
    source.phase = 'STRIKE';
    source.phaseTime = dt / 2;
    source.x = -1.78;
    victim.x = 1.78;
    updateSignature(miss, source, dt);
    assert.ok(
      miss.events.slots.some((e) => e.type === 'whiff' && e.text === move),
      id,
    );
    assert.equal(victim.damage, 0);
    assert.equal(source.phaseTime, 0);
    assert.equal(miss.scale, 1);
  }
assert.equal(moves.size, 28);
assert.equal(tested.size, 34);
assert.equal(tested.size, choreography.length);
spirits.dispose();
assert.equal(scene.children.length, 0);

function crusher(speed: number) {
  const w = bench(1, 1),
    [a, b] = w.fighters;
  assert.ok(beginSignature(w, a));
  a.phase = 'STRIKE';
  a.vx = 17;
  a.x = -1.48;
  b.x = 1.48;
  b.vx = -speed;
  assert.ok(signatureContact(w, a, b));
  return b;
}
const still = crusher(0),
  charging = crusher(10);
assert.ok(
  charging.damage > still.damage * 1.4 && charging.vx > still.vx,
  'Shining Crusher returns kinetic energy',
);
console.log(
  tested.size +
    ' gear/move combinations, ' +
    moves.size +
    ' techniques. Contact, misses, phase timing, 3D buffers and cleanup passed.',
);
