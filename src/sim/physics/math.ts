// Deck coordinates are in metres. Yaw zero points along positive Z.
export function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}
export function wrapYaw(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
export function approach(current: number, goal: number, step: number): number {
  return current + clamp(goal - current, -step, step);
}
