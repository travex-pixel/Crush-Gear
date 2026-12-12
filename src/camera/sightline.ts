import type { Vector3 } from 'three';
import type { World } from '../sim/types.ts';
import { bankHeight, rimDistance } from '../sim/physics/bowlSdf.ts';
import {
  BLOCK_HALF_WIDTH,
  BLOCK_HEIGHT,
  BUMPER_RADIUS,
  bumpers,
  bumperHeight,
  ROLLER_HEIGHT,
  ROLLER_RADIUS,
  ROLLER_HALF_LENGTH,
  rollerAngle,
} from '../sim/data/hazards.ts';

/** Keep the low lens on the spectator side of a clear sightline. Lift the
 * camera, never the subject. Sample against shared analytic obstacle bounds,
 * avoiding render-mesh raycasts and their per-frame intersection arrays. */
export function clearSightline(eye: Vector3, aim: Vector3, w: World) {
  const dx = eye.x - aim.x,
    dz = eye.z - aim.z;
  let required = bankHeight(eye.x, eye.z) + 0.22;
  if (rimDistance(eye.x, eye.z) < 0.08) required = 2.4;
  const illusion = w.arena?.id === 'illusion';
  if (illusion || w.arena?.block) {
    const angle = illusion ? rollerAngle(w.time) : 0,
      sin = Math.sin(angle),
      cos = Math.cos(angle);
    const steps = Math.min(48, Math.ceil(Math.hypot(dx, dz) * 4));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps,
        x = aim.x + dx * t,
        z = aim.z + dz * t;
      let obstacle = 0;
      if (illusion) {
        if (
          Math.abs(cos * x + sin * z) <= ROLLER_HALF_LENGTH + ROLLER_RADIUS &&
          Math.abs(cos * z - sin * x) <= ROLLER_RADIUS
        )
          obstacle = ROLLER_HEIGHT + ROLLER_RADIUS;
        for (let j = 0; j < bumpers.length; j++) {
          const b = bumpers[j];
          if ((x - b.x) ** 2 + (z - b.z) ** 2 <= BUMPER_RADIUS ** 2)
            obstacle = Math.max(obstacle, bumperHeight(w.time, j));
        }
      } else {
        obstacle = BLOCK_HEIGHT * (1 - Math.max(Math.abs(x), Math.abs(z)) / BLOCK_HALF_WIDTH);
      }
      if (obstacle > 0)
        required = Math.max(required, aim.y + (obstacle + 0.16 - aim.y) / Math.max(0.24, t));
    }
  }
  eye.y = Math.max(eye.y, required);
}
