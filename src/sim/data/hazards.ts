// Pure obstacle layout and motion shared by the contact solver and venue mesh.
// All coordinates are deck metres. Roller yaw is measured from the X axis toward +Z.
export const ROLLER_HALF_LENGTH = 2.6;
export const ROLLER_RADIUS = 0.38;
export const ROLLER_HEIGHT = 0.44;
export const rollerAngle = (time: number) => time * 0.62;
export const BUMPER_RADIUS = 0.64;
export const bumpers = [
  { x: -4.5, z: -2.7 },
  { x: 4.5, z: 2.7 },
] as const;
export function bumperHeight(time: number, index: number) {
  // Dwell above the deck for half the cycle, then sink flush into the well.
  const lift = Math.max(0, Math.min(1, Math.sin(time * 1.42 + index * Math.PI) * 2.7 + 0.44));
  return 0.95 * lift * lift * (3 - 2 * lift);
}
export const BLOCK_HALF_WIDTH = 1.8;
export const BLOCK_HEIGHT = 1.8;
export const STRIP_HALF_LENGTH = 1.2;
export const STRIP_HALF_WIDTH = 0.625;
export const speedStrips = [
  { x: -5.7, z: -4.8 },
  { x: 5.7, z: -4.8 },
  { x: -5.7, z: 4.8 },
  { x: 5.7, z: 4.8 },
] as const;
