import { BLOCK_HALF_WIDTH, BLOCK_HEIGHT } from '../data/hazards.ts';
import { clamp } from './math.ts';

export const ARENA_RADIUS = 9;
export const SPINE_HALF = 4;
export const BANK_START = 6.5;
export const BANK_HEIGHT = 0.97;

export function bowlRadius(x: number, z: number): number {
  return Math.hypot(x - clamp(x, -SPINE_HALF, SPINE_HALF), z);
}
/** Signed distance to the riding surface boundary. Positive values are inside. */
export function rimDistance(x: number, z: number): number {
  return ARENA_RADIUS - bowlRadius(x, z);
}
export function bankHeight(x: number, z: number): number {
  const u = clamp((bowlRadius(x, z) - BANK_START) / (ARENA_RADIUS - BANK_START), 0, 1);
  return BANK_HEIGHT * u * u;
}
export function bankNormal(
  x: number,
  z: number,
  out = { x: 0, y: 1, z: 0 },
): { x: number; y: number; z: number } {
  const dx = x - clamp(x, -SPINE_HALF, SPINE_HALF),
    r = Math.hypot(dx, z);
  const u = clamp((r - BANK_START) / (ARENA_RADIUS - BANK_START), 0, 1);
  const slope = (2 * BANK_HEIGHT * u) / (ARENA_RADIUS - BANK_START);
  const factor = 1 / Math.sqrt(1 + slope * slope);
  out.x = (-dx / (r || 1)) * slope * factor;
  out.y = factor;
  out.z = (-z / (r || 1)) * slope * factor;
  return out;
}

// Four planar faces. On the diagonal ridge, choose the X face consistently.
export function blockSurface(x: number, z: number, out: { x: number; y: number; z: number }) {
  const extent = Math.max(Math.abs(x), Math.abs(z));
  if (extent >= BLOCK_HALF_WIDTH) {
    out.x = out.z = 0;
    out.y = 1;
    return 0;
  }
  const slope = BLOCK_HEIGHT / BLOCK_HALF_WIDTH;
  out.y = 1 / Math.hypot(1, slope);
  out.x = extent === Math.abs(x) ? Math.sign(x) * slope * out.y : 0;
  out.z = out.x === 0 ? Math.sign(z) * slope * out.y : 0;
  return (BLOCK_HALF_WIDTH - extent) * slope;
}
