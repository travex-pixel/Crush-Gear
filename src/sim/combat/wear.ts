import type { ContactKind } from '../physics/contact.ts';
import type { GearState } from '../types.ts';
import { clamp } from '../physics/math.ts';

// Directional wear is tracked independently of the chassis KO budget. A nose
// strike loads the weapon mount, a side swipe catches wheels, a rear hit
// transfers through the shell. The pit refits wheels/tools between rounds.
export function takeHit(
  f: GearState,
  damage: number,
  nose: number,
  part?: ContactKind,
  x?: number,
  z?: number,
) {
  // Freeze the impact line once. Later hits spread the crack without sliding
  // it around the paint. A broad load or signature cost has no point contact.
  if (f.damage < 45 && f.damage + damage >= 45) {
    const yaw = f.yaw + (f.spinYaw ?? 0);
    if (x !== undefined && z !== undefined) {
      const dx = x - f.x,
        dz = z - f.z;
      const lateral = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      if (Math.abs(lateral) > 0.04) f.crackSide = Math.sign(lateral);
      f.crackZ = clamp(dx * Math.sin(yaw) + dz * Math.cos(yaw), -0.38, 0.3);
    } else f.crackZ = 0.29 * nose;
  }
  // Point hits wear the actual struck component. For a broad shock (e.g. an
  // arena bumper) retain the directional estimate.
  const tip = part ? Number(part === 'front' || part === 'rear') : Math.max(0, nose);
  // A lateral blow between the axles still loads their bearings. A direct
  // hit on the hub itself transfers the full load.
  const shear = Math.max(0, 1 - Math.abs(nose));
  const wheels = part === 'chassis' ? 0.32 * shear * shear : part ? Number(part === 'wheel') : shear;
  f.damage = clamp(f.damage + damage, 0, 100);
  f.bodyDamage = clamp(f.bodyDamage + damage * (1 - 0.55 * tip - 0.4 * wheels), 0, 100);
  f.weaponDamage = clamp(f.weaponDamage + damage * tip, 0, 100);
  f.wheelDamage = clamp(f.wheelDamage + damage * wheels, 0, 100);
}

// Two simulated cells. Resting voltage follows charge, terminal voltage sags
// with motor load (including stall current while pushing in a weapon lock).
export function updateVoltage(f: GearState, throttle: number) {
  const load = f.ko
    ? 0
    : f.clash
      ? 1.5
      : f.phase || f.snap
        ? 1.25
        : throttle * (f.vt === 'FRONT_DASH' ? 1.15 : 0.85) + Math.abs(f.spin) * 0.01;
  f.voltage = f.battery <= 0 ? 0 : 2.1 + 0.011 * f.battery - load * 0.19;
}
