import { MathUtils, Vector3 } from 'three';
import { rimDistance } from '../sim/physics/bowlSdf.ts';
import type { GearState, World } from '../sim/types.ts';
import { clearSightline } from './sightline.ts';
import { fitSubjects } from './framing.ts';
import { contactYaw } from '../sim/physics/contact.ts';

const { clamp } = MathUtils;

// A replay can begin halfway through a charge. Pick a shooting lane once at
// the cut, independent of simulation time and of any subsequent spin.
export class ReplayLens {
  readonly subjects: GearState[] = [];
  private angle = 0;
  private aspect = 0;
  private seen = new Float64Array(4);
  private readonly axle = new Vector3();

  reset() {
    this.aspect = 0;
    this.seen.fill(0);
  }

  // Keep the losing gear through the knockout, including its first tumble.
  // Previously eliminated machines in a royale must not pull the lens away.
  track(w: World, dt: number) {
    this.subjects.length = 0;
    for (const f of w.fighters) {
      this.seen[f.id] = f.ko ? Math.max(0, this.seen[f.id] - dt) : 1.15;
      if (w.fighters.length === 2 || !f.ko || this.seen[f.id] > 0) this.subjects.push(f);
    }
    if (!this.subjects.length) this.subjects.push(...w.fighters);
  }

  frame(eye: Vector3, aim: Vector3, aspect: number, dt: number) {
    aim.set(0, 0, 0);
    let a = this.subjects[0],
      b = a,
      widest = 0;
    for (const f of this.subjects) {
      aim.x += f.x;
      aim.y += f.y + 0.43;
      aim.z += f.z;
      for (const g of this.subjects) {
        const d2 = (g.x - f.x) ** 2 + (g.z - f.z) ** 2;
        if (d2 > widest) {
          widest = d2;
          a = f;
          b = g;
        }
      }
    }
    aim.multiplyScalar(1 / this.subjects.length);
    const portrait = aspect < 0.92;
    // On a narrow screen compose on a rising diagonal. A broadcast side
    // view works better on wide screens. Prefer the inside shoulder at
    // the rail so the near wall doesn't mask the contact.
    if (Math.abs(aspect - this.aspect) > 0.05 || !this.aspect) {
      this.aspect = aspect;
      const axis = Math.atan2(b.x - a.x, b.z - a.z);
      let best = -Infinity;
      for (let i = 0; i < 4; i++) {
        const angle = axis + (i > 1 ? Math.PI : 0) + (i % 2 ? -1 : 1) * (portrait ? 0.4 : 1.34);
        const x = Math.sin(angle),
          z = Math.cos(angle);
        const clear = rimDistance(aim.x + x * 5, aim.z + z * 5);
        const score = clamp(clear, -1, 1) - x * (portrait ? 0.9 : 0.3) - z * (portrait ? 0.3 : 0.9);
        if (score > best) {
          best = score;
          this.angle = angle;
        }
      }
    }
    this.angle += dt * 0.065;
    const span = Math.sqrt(widest);
    const pull = (portrait ? 4.6 : 4.0) + span * 0.25;
    const lift = portrait ? pull * 0.97 : 1.66 + span * 0.42;
    eye.set(aim.x + Math.sin(this.angle) * pull, aim.y + lift, aim.z + Math.cos(this.angle) * pull);
  }

  // Check the final lens, after shake, FOV kick and smoothing. Lifting
  // the eye changes the basis for the fit, so both constraints can bind.
  protect(eye: Vector3, aim: Vector3, fov: number, aspect: number, w: World) {
    for (let pass = 0; pass < 3; pass++) {
      fitSubjects(eye, aim, fov, aspect, this.subjects, 1.62);
      const height = eye.y;
      for (const f of this.subjects) {
        this.axle.set(f.x, f.y + 0.18, f.z);
        clearSightline(eye, this.axle, w);
      }
      if (eye.y === height) break;
    }
  }
}

// Pick the winner's front three-quarter angle without putting a disabled
// opponent in the foreground. Score once, then hold the shoulder through
// the deceleration, even if the last command was a cyclone.
export function winnerAngle(w: World, victor: GearState, distance: number) {
  const heading = contactYaw(victor);
  let best = -Infinity,
    result = heading;
  for (let i = 0; i < 16; i++) {
    const offset = (i * Math.PI) / 8;
    const angle = heading + offset;
    const x = Math.sin(angle),
      z = Math.cos(angle);
    let score = Math.cos(offset) + 0.95 * Math.abs(Math.sin(offset));
    score += 0.32 * clamp(rimDistance(victor.x + x * distance, victor.z + z * distance), -1, 1);
    for (const f of w.fighters) {
      if (f === victor) continue;
      const dx = f.x - victor.x,
        dz = f.z - victor.z;
      const depth = x * dx + z * dz;
      const across = Math.abs(z * dx - x * dz);
      if (depth > -0.4 && depth < distance + 1.5) score -= 4 * Math.max(0, 2.25 - across);
      if (depth > 0 && depth < distance + 1.5) score -= 0.65;
    }
    if (score > best) {
      best = score;
      result = angle;
    }
  }
  return result;
}
