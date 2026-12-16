import { takeHit } from '../combat/wear.ts';
import type { World, GearState } from '../types.ts';
import { bankHeight, bankNormal, rimDistance, blockSurface } from './bowlSdf.ts';
import { approach, clamp, wrapYaw } from './math.ts';
import { mechanics, emit, defeat, slow, canRimSave } from '../combat/state.ts';
import {
  rollerAngle,
  ROLLER_HALF_LENGTH,
  ROLLER_RADIUS,
  bumpers,
  bumperHeight,
  BUMPER_RADIUS,
  BLOCK_HALF_WIDTH,
  speedStrips,
  STRIP_HALF_LENGTH,
  STRIP_HALF_WIDTH,
} from '../data/hazards.ts';

const normal = { x: 0, y: 1, z: 0 };

export function enterFlip(w: World, f: GearState, source?: GearState) {
  const m = mechanics(f);
  if (f.ko || f.rim > 0 || f.inverted > 0 || m.flipGuard > 0 || f.clash > 0) return false;
  f.inverted = 5;
  f.vy = Math.max(f.vy, 2.4);
  f.airborne = 0.12;
  f.stun = 0;
  f.phase = '';
  m.recoveryDrive = 0;
  m.flipGuard = 2;
  emit(w, 'flip', f, source, 5, 'UPSIDE DOWN');
  return true;
}
export function drive(w: World, f: GearState, dt: number) {
  const m = mechanics(f),
    rpmLimit = 19200 + (f.gear.speed - 10) * 250;
  const floor = bankHeight(f.x, f.z);
  if (f.rim > 0) {
    f.rim -= dt / Math.max(0.08, w.scale);
    f.y += f.vy * dt;
    f.vy -= 10 * dt;
    f.x += f.vx * dt;
    f.z += f.vz * dt;
    if (f.rim <= 0) defeat(w, f, 'ring-out');
    return;
  }
  const held = f.surgeHeld && f.inverted > 0;
  const tipped = f.inverted > 0;
  if (tipped) {
    f.inverted = Math.max(0, f.inverted - dt);
    if (!f.inverted) {
      defeat(w, f, 'flip-out');
      return;
    }
    const onBank = rimDistance(f.x, f.z) < 2.6;
    const onBlock = w.arena.block && Math.max(Math.abs(f.x), Math.abs(f.z)) < 2.75;
    if ((held || m.recoveryDrive > 0) && (onBank || onBlock) && f.inverted < 4.75) {
      f.inverted = 0;
      f.vy = 2.8;
      f.airborne = 0.2;
      f.stun = 0.12;
      m.flipGuard = 1.1;
      emit(w, 'recover', f, undefined, held ? 1 : 0, 'SELF RIGHT');
    }
  }
  const move = f.phase === 'CALLOUT' || f.phase === 'HITSTOP' || f.clash > 0 ? 0 : 1;
  const load = clamp(Math.hypot(f.vx, f.vz) / Math.max(f.gear.speed, 1), 0, 1.4);
  f.battery = clamp(f.battery - (0.075 + load * 0.1 + Math.abs(f.spin) * 0.006) * dt, 0, 100);
  f.rpm = approach(
    f.rpm,
    f.battery <= 0 ? 0 : rpmLimit * (0.76 + 0.24 * m.drive) * (1 - (0.14 * f.damage) / 100),
    dt * 14500,
  );
  if (f.battery <= 0) {
    f.rpm = 0;
    defeat(w, f, 'stall');
    return;
  }
  if (f.damage >= 100) {
    f.damage = 100;
    defeat(w, f, 'destruction');
    return;
  }
  const spinMode = f.vt === 'REAR_SPIN';
  const fwdMode = f.vt === 'FRONT_DASH';
  const wheel = f.wheel === 'HIGH_SPEED_SPIKE' ? 1.21 : f.wheel === 'WIDE_GRIP' ? 0.92 : 1;
  const grip =
    (f.wheel === 'WIDE_GRIP' ? 1.38 : f.wheel === 'HIGH_SPEED_SPIKE' ? 0.86 : 1) *
    (1 - f.wheelDamage * 0.0018);
  f.grip = grip;
  let aim = m.desiredYaw;
  if (f.timer < 0.95 && !f.phase && !tipped && f.snap <= 0) {
    const arc = f.launch === 'tornado' ? 1.4 : f.launch === 'bank' ? 0.76 : 0;
    aim += m.side * (1 - f.timer / 0.95) * arc;
  }
  let throttle = m.drive * move * (m.overrun > 0 && !f.telegraph && !f.phase && !f.snap ? 0.78 : 1);
  if (tipped) {
    throttle = held || m.recoveryDrive > 0 ? (f.gear.id === 'phoenix' ? 0.66 : 0.4) : 0.025;
    const spine = Math.max(-4, Math.min(4, f.x));
    const towardBlock = w.arena.block && Math.hypot(f.x, f.z) < 5.4;
    aim = towardBlock
      ? Math.atan2(-f.x, -f.z)
      : Math.atan2(f.x - spine, Math.abs(f.z) > 0.01 ? f.z : m.side);
  }
  if (m.blockUntil > w.time && !tipped && !f.phase) {
    const caster = w.fighters[m.blockTarget];
    if (caster && !caster.ko) {
      aim = Math.atan2(caster.x - f.x, caster.z - f.z);
      throttle = 0.12;
    }
  }
  const yawError = wrapYaw(aim - f.yaw);
  const steer =
    f.gear.turn * (f.snap > 0 ? 2.6 : 1) * grip * (f.stun > 0 ? 0.15 : 1) * (tipped ? 0.8 : 1);
  f.yaw = wrapYaw(f.yaw + clamp(yawError, -steer * dt, steer * dt));
  const fx = Math.sin(f.yaw),
    fz = Math.cos(f.yaw);
  const boost = f.snap > 0 ? 1.32 : 1;
  const cap =
    f.gear.speed * wheel * (spinMode ? 0.72 : fwdMode ? 1.16 : 1) * boost * (1 + f.draft * 0.18);
  const forward = f.vx * fx + f.vz * fz,
    lateral = f.vx * fz - f.vz * fx;
  const traction = tipped ? 0.56 : grip;
  const accel = (24 / f.gear.mass) * (fwdMode ? 1.4 : 1) * boost * traction;
  const desired = cap * throttle * (tipped ? 0.4 : Math.max(0.25, Math.cos(yawError)));
  const thrust = clamp(desired - forward, -accel * 0.55 * dt, accel * dt) * (f.stun > 0 ? 0.18 : 1);
  const slide = clamp(lateral, -17 * traction * dt, 17 * traction * dt);
  if (f.clash <= 0) {
    f.vx += fx * thrust - fz * slide;
    f.vz += fz * thrust + fx * slide;
  }
  f.spin = approach(
    f.spin,
    (spinMode ? 2.9 : 1) * 4.5 * (f.rpm / rpmLimit) * (tipped ? 0.24 : 1),
    dt * 26,
  );
  const grounded = f.y <= floor + 0.08 && f.vy <= 0;
  if (!grounded || f.airborne > 0) {
    f.vy -= 15 * dt;
    f.y += f.vy * dt;
  } else {
    const n = bankNormal(f.x, f.z, normal);
    f.vx += 10 * n.x * n.y * dt;
    f.vz += 10 * n.z * n.y * dt;
  }
  // The high bank redirects ordinary coasting along the rim. A strong
  // external shove, a missed launch in the air, or poor traction can defeat it.
  const inside = rimDistance(f.x, f.z);
  if (inside < 2.6 && inside > 0 && !tipped && grounded && m.drive > 0.2) {
    const dx = f.x - clamp(f.x, -4, 4),
      radius = Math.hypot(dx, f.z) || 1;
    const tangentSpeed = Math.abs(f.vx * f.z - f.vz * dx) / radius;
    if (tangentSpeed > 3) f.spirit = clamp(f.spirit + dt * Math.min(2.4, tangentSpeed * 0.19), 0, 100);
  }
  // The championship rail can catch low skids and upturned hubs. It
  // redirects along the bank. A flying blow, heavy outward launch, or worn
  // tyres still clears it, and only a rear-mounted claw can save the gear.
  if (f.championship && inside < 0.46 && inside > -0.18 && f.y - floor < 0.88) {
    const dx = f.x - clamp(f.x, -4, 4),
      len = Math.hypot(dx, f.z);
    const nx = dx / len,
      nz = f.z / len,
      speed = nx * f.vx + nz * f.vz;
    const catchSpeed = (12 - f.wheelDamage * 0.045) * Math.sqrt(grip);
    if (speed > 0.8 && (speed < catchSpeed || m.breachRisk <= 0)) {
      f.vx -= nx * speed * 1.5;
      f.vz -= nz * speed * 1.5;
      if (speed > 2) w.events.emit('grind', f.id, -1, f.x, f.z, speed, 'RAIL RIDE');
    }
  }
  if (inside < 2.6 && inside > -0.18 && !f.inverted && f.airborne <= 0 && m.breachRisk <= 0) {
    const radialX = f.x - clamp(f.x, -4, 4),
      radialZ = f.z,
      radialLength = Math.hypot(radialX, radialZ) || 1;
    const nx = radialX / radialLength,
      nz = radialZ / radialLength;
    const outward = f.vx * nx + f.vz * nz;
    const safeSpeed = Math.max(-0.5, inside * 2.4 - 0.48);
    if (outward > safeSpeed) {
      const correction =
        inside < 0.42 ? outward - safeSpeed : Math.min(outward - safeSpeed, (30 + 20 * grip) * dt);
      f.vx -= nx * correction;
      f.vz -= nz * correction;
    }
  }
  f.x += f.vx * dt;
  f.z += f.vz * dt;
  const surface = bankHeight(f.x, f.z);
  if (f.y <= surface) {
    f.y = surface;
    if (f.vy <= 0) {
      f.vy = 0;
      f.airborne = 0;
    }
  }
  const rim = rimDistance(f.x, f.z);
  if (rim < -0.18 && !f.ko) {
    if (canRimSave(f) && !f.saveUsed && !tipped) {
      f.rim = 0.45;
      f.vy = Math.max(f.vy, 1);
      slow(w, 0.35, 0.45);
      emit(w, 'rim', f, undefined, 0.45, 'RIM SAVE!');
    } else defeat(w, f, 'ring-out');
  }
}
function obstacle(
  w: World,
  f: GearState,
  x: number,
  z: number,
  r: number,
  dx = 0,
  dz = 0,
  fallbackX = Math.sin(f.yaw),
  fallbackZ = Math.cos(f.yaw),
) {
  const rx = f.x - x,
    rz = f.z - z,
    dist = Math.hypot(rx, rz);
  if (dist >= r + 0.72 || f.y > 1.35) return false;
  const nx = dist > 0.001 ? rx / dist : fallbackX,
    nz = dist > 0.001 ? rz / dist : fallbackZ;
  const closing = (f.vx - dx) * nx + (f.vz - dz) * nz;
  f.x += nx * (r + 0.72 - dist);
  f.z += nz * (r + 0.72 - dist);
  if (closing < 0) {
    f.vx -= nx * closing * 1.4;
    f.vz -= nz * closing * 1.4;
  }
  const m = mechanics(f);
  if (closing < -2 && m.hazardUntil < w.time) {
    takeHit(f, -closing * 0.24, -nx * Math.sin(f.yaw) - nz * Math.cos(f.yaw));
    m.hazardUntil = w.time + 0.38;
    w.events.emit('impact', f.id, -1, x, z, -closing, 'BARRIER');
  }
  return true;
}
export function obstacles(w: World, f: GearState) {
  if (f.ko || f.rim > 0 || f.clash > 0) return;
  const m = mechanics(f);
  if (w.arena.block) {
    const rise = blockSurface(f.x, f.z, normal);
    if (rise > f.y) {
      f.y = rise;
      const contact = f.vx * normal.x + f.vz * normal.z + f.vy * normal.y;
      if (contact < 0) {
        f.vx -= normal.x * contact;
        f.vz -= normal.z * contact;
        f.vy -= normal.y * contact;
      }
    }
    // The sloping pyramid kicks a gear upward at its base. No second launch
    // until the gear has cleared the block or landed after its first bounce.
    const extent = Math.max(Math.abs(f.x), Math.abs(f.z));
    if (!f.inverted && extent < BLOCK_HALF_WIDTH + 0.32 && f.airborne <= 0 && m.hazardUntil < w.time) {
      f.vy = 3.8 + Math.min(3, Math.hypot(f.vx, f.vz) * 0.22);
      f.airborne = 0.22;
      m.hazardUntil = w.time + 0.85;
      f.spin += 4;
      emit(w, 'ramp', f, undefined, f.vy, 'SPIN BLOCK');
    }
  }
  if (w.arena.id === 'illusion') {
    const a = rollerAngle(w.time),
      cx = Math.cos(a),
      cz = Math.sin(a);
    const along = clamp(f.x * cx + f.z * cz, -ROLLER_HALF_LENGTH, ROLLER_HALF_LENGTH);
    const rollerHit = obstacle(
      w,
      f,
      cx * along,
      cz * along,
      ROLLER_RADIUS,
      -cz * along * 0.62,
      cx * along * 0.62,
      -cz,
      cx,
    );
    if (rollerHit && f.vt === 'REAR_SPIN' && f.airborne <= 0) {
      f.vy = 3;
      f.airborne = 0.1;
    }
    for (let i = 0; i < bumpers.length; i++) {
      const height = bumperHeight(w.time, i);
      if (height > 0.24 && f.y < height + 0.1)
        obstacle(w, f, bumpers[i].x, bumpers[i].z, BUMPER_RADIUS);
    }
  }
  if (w.arena.id === 'world' && m.hazardUntil < w.time) {
    for (const strip of speedStrips) {
      if (Math.abs(f.x - strip.x) > STRIP_HALF_LENGTH || Math.abs(f.z - strip.z) > STRIP_HALF_WIDTH)
        continue;
      f.vx += Math.sin(f.yaw) * 3;
      f.vz += Math.cos(f.yaw) * 3;
      m.hazardUntil = w.time + 0.9;
      emit(w, 'boost', f, undefined, 3, 'SPEED STRIP');
      break;
    }
  }
}
