import type { GearState } from '../types.ts';
export interface ContactPoint {
  x: number;
  z: number;
  nx: number;
  nz: number;
  depth: number;
}
export interface MovingBody {
  x: number;
  z: number;
  vx: number;
  vz: number;
}
export function discContact(
  a: MovingBody,
  b: MovingBody,
  radiusA: number,
  radiusB: number,
  out?: ContactPoint,
): ContactPoint | null {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const square = dx * dx + dz * dz,
    radii = radiusA + radiusB;
  if (square >= radii * radii) return null;
  const distance = Math.sqrt(square);
  // For perfect coincidence, prefer the incoming line of travel over a fixed
  // world direction. Two bodies at rest still have a defined separation axis.
  const relativeX = a.vx - b.vx,
    relativeZ = a.vz - b.vz;
  const speed = Math.hypot(relativeX, relativeZ);
  const nx = distance > 1e-7 ? dx / distance : speed > 1e-7 ? relativeX / speed : 1;
  const nz = distance > 1e-7 ? dz / distance : speed > 1e-7 ? relativeZ / speed : 0;
  const depth = radii - distance;
  const result = out || { x: 0, z: 0, nx: 0, nz: 0, depth: 0 };
  result.nx = nx;
  result.nz = nz;
  result.depth = depth;
  result.x = a.x + nx * (radiusA - depth / 2);
  result.z = a.z + nz * (radiusA - depth / 2);
  return result;
}

// Convex front profiles in ring units. Long tips need alignment, saws and
// horns can make earlier contact off-axis. The rear chassis is shared.
export function support(f: GearState, n: number) {
  const hull = 0.74 + 0.48 * Math.abs(n);
  if (n < 0) return hull;
  switch (f.gear.weapon) {
    case 'BEAK_SWORD':
    case 'TORNADO_DRILL':
      return hull + 0.31 * n * n;
    case 'BEAK_TRIDENT':
    case 'SHUANGYAREN':
      return hull + 0.25 * n;
    case 'RUMBLE_HORN':
    case 'QUAKE_HORN':
    case 'VIBRATION_SHIELD':
    case 'DRAGON_WEDGE_ROLLERS':
      return hull + Math.min(1, n * 4) * (0.2 + 0.16 * n * (1 - n));
    case 'SINGLE_BUZZ_SAW':
    case 'SPIN_SAW':
    case 'DOUBLE_UZZ_SAW':
      return hull + Math.min(1, n * 4) * (0.2 + (f.vt === 'REAR_SPIN' ? 0.14 * (1 - n) : 0));
    default:
      return hull + 0.17 * n;
  }
}
