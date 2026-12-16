import { waitFor, spend, recharge, rewardRead } from './combat/tactics.ts';
import { takeHit, updateVoltage } from './combat/wear.ts';
import type { World, GearState, Command } from './types.ts';
import { DODGE_WINDOW, onBeat, cue } from './combat/choreography.ts';
import {
  componentContact,
  contactProfile,
  contactYaw,
  type ContactPose,
} from './physics/contact.ts';
import { clamp } from './physics/math.ts';
import { rimDistance, bankHeight } from './physics/bowlSdf.ts';
import { drive, obstacles, enterFlip } from './physics/drive.ts';
import { plan } from './ai/pilot.ts';
import {
  canRimSave,
  earnEcho,
  defeat,
  emit,
  mechanics,
  resetMechanics,
  slow,
  target,
} from './combat/state.ts';
import {
  signatureContact,
  beginSignature,
  startClash,
  updateClash,
  updateSignature,
} from './combat/signatures.ts';

// Contacts age per pair. In a royale a third machine can still hit a gear
// involved in a rolling scrape. Allocate scratch only when a round starts.
interface HullStep extends ContactPose {
  touched: Float64Array;
  torque: number;
  lastShift: number;
}
const hulls = new WeakMap<GearState, HullStep>();

export function resetCombat(w: World) {
  for (const f of w.fighters) {
    resetMechanics(w, f);
    f.spinYaw = 0;
    hulls.set(f, {
      x: f.x,
      z: f.z,
      yaw: f.yaw,
      touched: new Float64Array(w.fighters.length).fill(-1),
      torque: 0,
      lastShift: -1,
    });
    f.ko = '';
    f.phase = '';
    f.signature = '';
    f.inverted = f.rim = f.counter = f.snap = f.cooldown = f.clash = f.stun = f.telegraph = 0;
    f.opening = f.echo = 0;
    f.saveUsed = false;
    f.surgeHeld = false;
    f.timer = 0;
    f.airborne = 0;
    f.draft = 0;
    f.bodyDamage = f.damage;
    f.weaponDamage = f.wheelDamage = 0;
    updateVoltage(f, 0);
  }
}
function threat(f: GearState, w: World) {
  for (const o of w.fighters)
    if (o !== f && !o.ko && !o.phase && o.telegraph > 0 && Math.hypot(f.x - o.x, f.z - o.z) < 5.6)
      return o;
}
// Before the final approach, commit to absorbing the impact. During the
// last 0.4 s the line is locked and a late Spin can clear it entirely.
export function canBlock(w: World, f: GearState, o = target(w, f)) {
  return !!(
    o &&
    o.phase === 'APEX' &&
    o.phaseTime > DODGE_WINDOW &&
    o.target === f.id &&
    !o.clash &&
    !f.ko &&
    !f.inverted &&
    !f.rim &&
    !f.phase &&
    !f.stun &&
    !f.airborne &&
    !f.clash &&
    !waitFor(w, f, 'surge')
  );
}
export function surgeLabel(f: GearState, w: World) {
  if (f.rim > 0 && !f.saveUsed) return 'RIM SAVE!';
  if (f.inverted > 0) return 'RECOVER!';
  if (f.clash > 0) return 'CLASH!';
  if (!f.phase && f.stun <= 0.28 && waitFor(w, f, 'surge') <= 0 && threat(f, w)) return 'COUNTER!';
  if (canBlock(w, f)) return 'BLOCK!';
  return 'SNAP CUT';
}
// Share the motor's exact eligibility window with the tactical HUD.
export function canSidestep(w: World, f: GearState, o = target(w, f)) {
  if (
    !o ||
    f.ko ||
    f.clash ||
    f.inverted ||
    f.rim ||
    f.phase ||
    f.stun ||
    f.airborne ||
    waitFor(w, f, 'spin') > 0 ||
    w.time < mechanics(f).slipReady
  )
    return false;
  if (o.phase && cue(o) && !(o.phase === 'APEX' && o.phaseTime <= DODGE_WINDOW)) return false;
  const d = Math.hypot(o.x - f.x, o.z - f.z);
  const committed = o.phase === 'APEX' || (o.phase === 'CALLOUT' && o.phaseTime <= 0.15);
  return committed ? d >= 0.1 && d <= 8 : !!o.telegraph && !o.phase && d >= 3.4 && d <= 7;
}
// Rear-wheel kick into the safer lane. No invincibility frames: a wide sweep,
// late input, or an obstructed exit can still result in a physical hit.
function sidestep(w: World, f: GearState) {
  const o = target(w, f);
  if (!o || !canSidestep(w, f, o)) return false;
  const m = mechanics(f),
    committed = !!o.phase;
  const dx = o.x - f.x,
    dz = o.z - f.z,
    d = Math.hypot(dx, dz);
  const tx = -dz / d,
    tz = dx / d;
  const left = rimDistance(f.x + tx * 3, f.z + tz * 3),
    right = rimDistance(f.x - tx * 3, f.z - tz * 3);
  if (Math.abs(left - right) > 0.1) m.side = left > right ? 1 : -1;
  const speed =
    ((committed ? (f.gear.id === 'phoenix' ? 13.8 : 11.4) : 7.8) * m.side) / Math.sqrt(f.gear.mass);
  f.vx = f.vx * 0.18 + speed * tx - (dx / d) * 2.2;
  f.vz = f.vz * 0.18 + speed * tz - (dz / d) * 2.2;
  f.snap = 0;
  f.spin = Math.max(f.spin, 17);
  f.battery = clamp(f.battery - 1.25, 0, 100);
  m.evasion = 0.35;
  m.dodgeTarget = o.id;
  m.returnUntil = w.time + 1.35;
  m.returnRam = 0;
  // A sidestep sets up a punish only if the committed dash really misses.
  // Changing a telegraphed dash to Spin before release cancels the bait.
  if (!committed && o.championship && mechanics(o).ram > 0)
    mechanics(o).baitedUntil = w.time + mechanics(o).ram + 0.22;
  m.slipReady = w.time + 1.5;
  m.braceUntil = w.time + 0.45;
  m.brainTick = 0;
  emit(w, 'evade', f, o, 0.35, 'SIDESTEP');
  return true;
}
export function command(w: World, f: GearState, key: Command): boolean {
  if (f.ko) return false;
  const m = mechanics(f);
  if (w.lesson && (key === 'signature' ||
      (key === 'surge' && !w.surgeReady && !f.clash && !f.rim && !f.inverted))) return false;
  if (key === 'signature') return beginSignature(w, f);
  if (waitFor(w, f, key) > 0) return false;
  if (key !== 'surge') {
    if (f.clash > 0 || f.inverted > 0 || f.rim > 0 || f.phase) return false;
    const next = key === 'dash' ? 'FRONT_DASH' : 'REAR_SPIN';
    const switched = f.vt !== next;
    // Refreshing an already latched stance cannot redirect the smart pilot.
    // A fresh warning, dash or real contact is a new decision.
    if (key === 'dash' && f.stun) return false;
    if (key === 'spin' && !switched && !canSidestep(w, f) && !threat(f, w)) return false;
    f.vt = next;
    if (switched) {
      const hull = hulls.get(f)!;
      // Reversing the battery carriage before it settles scrubs speed and
      // exposes the chassis. Never tax a response to a real tactical opening.
      if (w.time - hull.lastShift < 0.55) {
        const o = target(w, f);
        const response =
          key === 'spin'
            ? canSidestep(w, f, o) ||
              w.time - f.lastHit < 0.75 ||
              (o && o.vt === 'FRONT_DASH' && Math.hypot(f.x - o.x, f.z - o.z) < 3.4)
            : o && (o.opening > 0 || o.phase === 'RECOVERY');
        if (!response) {
          f.vx *= 0.84;
          f.vz *= 0.84;
          f.opening = Math.max(f.opening, 0.38);
        }
      }
      hull.lastShift = w.time;
      f.battery = clamp(f.battery - 0.75, 0, 100);
      emit(w, 'vt', f, undefined, 1, next);
    }
    if (key === 'dash' && f.cooldown <= 0 && f.stun <= 0) {
      f.cooldown = 1.18;
      // A real sidestep followed by a fresh Dash arms one return strike.
      // Pressing either button alone can never earn the bonus.
      m.returnRam = m.returnUntil > w.time ? w.time + 1.05 : 0;
      m.returnUntil = 0;
      f.telegraph = 0.32;
      m.ram = 0.32;
      emit(w, 'telegraph', f, target(w, f), 0.32, 'DASH');
    }
    if (key === 'spin') {
      m.returnRam = 0;
      f.telegraph = m.ram = m.baitedUntil = 0;
      if (sidestep(w, f)) {
        spend(w, f, key);
        return true;
      }
    }
    spend(w, f, key);
    if (key === 'spin') {
      m.braceUntil = w.time + 0.75;
      f.spin = Math.max(f.spin, 8);
      if ((m.brake > 0.1 || f.stun > 0.05) && w.time - f.lastHit < 0.75) {
        // A loaded rear wheel walks the machine sideways out of the pin.
        const o = target(w, f);
        if (o) {
          const dx = o.x - f.x,
            dz = o.z - f.z,
            len = Math.hypot(dx, dz) || 1;
          f.vx += (dz / len) * 2.6 * m.side;
          f.vz -= (dx / len) * 2.6 * m.side;
          f.stun *= 0.45;
          m.brake = 0;
          emit(w, 'unpin', f, o, 1, 'SPIN RELEASE');
        }
      }
    }
    return true;
  }
  if (f.rim > 0 && (!canRimSave(f) || f.saveUsed)) return false;
  if (f.rim > 0 && canRimSave(f) && !f.saveUsed) {
    f.saveUsed = true;
    f.rim = 0;
    const cx = clamp(f.x, -4, 4),
      dx = f.x - cx,
      dz = f.z,
      len = Math.hypot(dx, dz) || 1;
    f.x = cx + (dx / len) * 8;
    f.z = (dz / len) * 8;
    f.vx = (-dx / len) * 5;
    f.vz = (-dz / len) * 5;
    f.vy = 2;
    f.airborne = 0.12;
    f.y = bankHeight(f.x, f.z);
    f.stun = 0.16;
    emit(w, 'save', f, undefined, 1, 'RIM SAVE');
    return true;
  }
  if (f.inverted > 0) {
    m.recoveryDrive = 0.8;
    // Each input engages a crawl. Holding keeps it engaged through the motor
    // loop; either input method can reach the closest self-righting surface.
    return true;
  }
  if (f.clash > 0) {
    if (m.superClash) {
      if (!m.beatHit && onBeat(f)) {
        m.beatHit = true;
        m.clashScore += 1.25;
      } else if (m.tapLock > 0) return false;
      // One ignition per lock. The gold beat adds timing, never tap volume.
      if (!m.tapLock) m.impulse = 0.42;
      m.tapLock = 1;
      return true;
    }
    if (m.tapLock > 0) return false;
    m.clashScore += 0.55;
    m.tapLock = 1;
    return true;
  }
  if (f.phase || f.stun > 0.28 || m.snapCooldown > 0) return false;
  const incoming = threat(f, w);
  if (incoming) {
    spend(w, f, key);
    f.counter = 0.32;
    f.aim = Math.atan2(incoming.x - f.x, incoming.z - f.z);
    f.yaw = f.aim;
    f.vx += Math.sin(f.aim) * 3;
    f.vz += Math.cos(f.aim) * 3;
    f.spirit = clamp(f.spirit + 25, 0, 100);
    m.snapCooldown = 1.8;
    emit(w, 'counter', f, incoming, 0.32, 'COUNTER READY');
    return true;
  }
  const enemy = target(w, f);
  if (!enemy) return false;
  const block = canBlock(w, f, enemy);
  spend(w, f, key);
  if (block) {
    m.blockTarget = enemy.id;
    m.blockUntil = w.time + enemy.phaseTime + 0.6;
    f.vt = 'REAR_SPIN';
    f.vx *= 0.4;
    f.vz *= 0.4;
    f.snap = m.ram = f.telegraph = m.returnUntil = m.returnRam = 0;
    emit(w, 'block', f, enemy, 0, 'BRACED');
    return true;
  }
  // Cut into the rival's projected path. The wheels catch up to the new
  // heading over the assist window, retaining some of the incoming momentum.
  const dx = enemy.x + enemy.vx * 0.12 - f.x,
    dz = enemy.z + enemy.vz * 0.12 - f.z;
  f.aim = Math.atan2(dx, dz);
  // A steering order alone never farms Spirit.
  f.snap = 0.45;
  m.snapCooldown = 1.8;
  f.vx = f.vx * 0.45 + Math.sin(f.aim) * 5;
  f.vz = f.vz * 0.45 + Math.cos(f.aim) * 5;
  emit(w, 'snap', f, enemy, 0.45, 'SNAP CUT');
  return true;
}

// A short contact loads the mount and suspension before the whole chassis.
// Keep full frame weight for drive, lock pressure and overlap correction.
// For the collision impulse, the longer/slower the shove the more mass couples.
const contactMass = (mass: number, speed: number) =>
  1.2 + (mass - 1.2) * (1 - 0.78 * clamp(speed / 7, 0, 1));
const strength = (f: GearState, v: number, n: number) =>
  Math.max(0, v) * contactMass(f.gear.mass, v) * (0.68 + 0.32 * Math.max(0, n)) * (f.counter > 0 ? 1.45 : 1);
function collision(w: World, a: GearState, b: GearState) {
  if (a.ko || b.ko || a.rim || b.rim || a.clash || b.clash || Math.abs(a.y - b.y) > 1.25) return;
  const ha = hulls.get(a)!,
    hb = hulls.get(b)!;
  const c = componentContact(a, b, 0, ha, hb);
  if (!c) return;
  const lockedTogether = w.time - ha.touched[b.id] < 0.13;
  ha.touched[b.id] = hb.touched[a.id] = w.time;
  const headingA = contactYaw(a),
    headingB = contactYaw(b);
  const noseA = Math.sin(headingA) * c.nx + Math.cos(headingA) * c.nz;
  const noseB = -(Math.sin(headingB) * c.nx + Math.cos(headingB) * c.nz);
  const faceOff = c.aPart === 'front' && c.bPart === 'front';
  // Store the lever arms before penetration correction, in the same
  // orientation as the physical impulse.
  const leverA = (c.z - a.z) * c.nx - (c.x - a.x) * c.nz;
  const leverB = (c.z - b.z) * c.nx - (c.x - b.x) * c.nz;
  const ma = a.gear.mass,
    mb = b.gear.mass,
    total = ma + mb;
  a.x -= (c.nx * c.depth * mb) / total;
  a.z -= (c.nz * c.depth * mb) / total;
  b.x += (c.nx * c.depth * ma) / total;
  b.z += (c.nz * c.depth * ma) / total;
  if (
    (a.phase === 'STRIKE' && signatureContact(w, a, b)) ||
    (b.phase === 'STRIKE' && signatureContact(w, b, a))
  )
    return;
  const va =
      a.vx * c.nx + a.vz * c.nz + leverA * (ha.torque + (a.vt === 'REAR_SPIN' ? a.spin * 0.42 : 0)),
    vb = -(
      b.vx * c.nx +
      b.vz * c.nz +
      leverB * (hb.torque + (b.vt === 'REAR_SPIN' ? b.spin * 0.42 : 0))
    );
  const approach = va + vb,
    tangent = (a.vx - b.vx) * c.nz - (a.vz - b.vz) * c.nx;
  if (approach <= 0) return;
  const am = mechanics(a),
    bm = mechanics(b);
  const inertiaA = contactMass(ma, approach),
    inertiaB = contactMass(mb, approach);
  const driver = va * inertiaA >= vb * inertiaB ? a : b;
  const ramMultiplier = (driver.vt === 'FRONT_DASH' ? 1.28 : 1) * (driver.counter > 0 ? 1.45 : 1);
  const j =
    (Math.min(approach, 39) * 1.12 * ramMultiplier) /
    (1 / inertiaA + 1 / inertiaB + 0.34 * ((leverA * leverA) / inertiaA + (leverB * leverB) / inertiaB));
  a.vx -= (c.nx * j) / inertiaA;
  a.vz -= (c.nz * j) / inertiaA;
  b.vx += (c.nx * j) / inertiaB;
  b.vz += (c.nz * j) / inertiaB;
  ha.torque = clamp(ha.torque - (leverA * j * 0.34) / inertiaA, -5, 5);
  hb.torque = clamp(hb.torque + (leverB * j * 0.34) / inertiaB, -5, 5);
  if (am.hitUntil > w.time || bm.hitUntil > w.time) return;
  // A live signature resolves its own strike. Normal projection still prevents
  // tunnelling while the sequence is active.
  if (a.phase === 'STRIKE' || b.phase === 'STRIKE') return;
  const frontal =
    approach > 5.2 && noseA > 0.68 && noseB > 0.68 && a.vt !== 'REAR_SPIN' && b.vt !== 'REAR_SPIN';
  // Under sustained load even rotating weapons can bind. Require real
  // contact at both noses, rather than a scripted lock after a timeout.
  const jammed =
    am.brake > 0.35 && bm.brake > 0.35 && noseA > 0.55 && noseB > 0.55 && Math.abs(tangent) < 3.5;
  if (
    faceOff &&
    (frontal || jammed) &&
    !a.counter &&
    !b.counter &&
    !a.phase &&
    !b.phase &&
    Math.abs(va - vb) < 7.2 &&
    w.time - am.lastClash > 2.8 &&
    w.time - bm.lastClash > 2.8 &&
    !a.inverted &&
    !b.inverted
  ) {
    startClash(w, a, b);
    return;
  }
  if (lockedTogether) return;
  const aStr = strength(a, va, noseA),
    bStr = strength(b, vb, noseB);
  // A timed counter can use the other machine's incoming momentum even
  // when a lightweight defender had little speed of its own.
  const attacker =
      a.counter > 0 && !b.counter ? a : b.counter > 0 && !a.counter ? b : aStr >= bStr ? a : b,
    defender = attacker === a ? b : a;
  const sign = attacker === a ? 1 : -1,
    ax = c.nx * sign,
    az = c.nz * sign;
  const strikePart = attacker === a ? c.aPart : c.bPart;
  const struckPart = attacker === a ? c.bPart : c.aPart;
  const tool = strikePart === 'front' ? contactProfile(attacker).weapon.action : null;
  const nose = attacker === a ? noseB : noseA;
  const flank = Math.abs(nose);
  const punish = defender.phase === 'RECOVERY' || defender.opening > 0;
  // Diminishing returns once the motor starts loading the same mount.
  const power =
    Math.sqrt(attacker.gear.power * 1.2) *
    (1 - attacker.weaponDamage * 0.0015) *
    (punish ? 1.35 : 1);
  const inertia = defender === a ? inertiaA : inertiaB;
  const spinning = attacker.vt === 'REAR_SPIN',
    spinDef =
      defender.vt === 'REAR_SPIN' &&
      (mechanics(defender).overrun <= 0 || mechanics(defender).braceUntil - w.time > 0.42);
  const dash = attacker.vt === 'FRONT_DASH';
  const severity = Math.min(20, approach * (dash ? 1.28 : 1) * (attacker.counter > 0 ? 1.45 : 1));
  // A large normal impulse is a blow even if the hubs slide sideways.
  // At low impulse or predominantly tangential speed they only grind.
  const sliding = j < 1.3 || (approach < 3.6 && Math.abs(tangent) > approach);
  const force =
    (clamp(severity * 0.3, 0, 5.6) *
      power *
      (tool === 'lift' ? 1.12 : tool === 'shield' ? 1.1 : 1)) /
    inertia;
  let damage = clamp(0.4 + severity * 0.4, 0.5, 12) * power;
  // Championship suspension separates cosmetic wheel scrapes from mounted
  // blows. Committed counters and punishes still bite through the armour.
  if (defender.championship) {
    damage *= sliding ? 0.23 : punish || attacker.counter ? 0.83 : 0.44;
    // Both sides fight a short bout while the signature controls are locked.
    if (w.lesson) damage *= w.lesson === 1 ? 1.5 : 1.45;
  }
  if (spinning && flank < 0.67) damage *= 1.42;
  if (tool === 'grind' && sliding) damage *= 1.8;
  if (tool === 'pierce' && struckPart === 'wheel') damage *= 1.25;
  if (strikePart === 'chassis' || (strikePart === 'rear' && attacker.gear.rear === 'REAR_BOOSTER'))
    damage *= 0.78;
  if (struckPart === 'front' && contactProfile(defender).weapon.action === 'shield') damage *= 0.78;
  // A spinning hub catches a forward ram. Redirect the contact impulse
  // tangentially before testing for a scoop, so bracing can actually save a gear.
  const guarded =
    spinDef && dash && !defender.inverted && !defender.stun && !attacker.counter && !defender.phase;
  const perfectGuard = guarded && mechanics(defender).braceUntil >= w.time;
  if (guarded) {
    const side = Math.sign(tangent) || mechanics(defender).side;
    attacker.vx += az * 4.3 * side;
    attacker.vz -= ax * 4.3 * side;
    attacker.yaw += 0.5 * side;
    if (approach > 4.5) {
      const catchImpulse = Math.min(force, (j / inertia) * (perfectGuard ? 0.5 : 0.19));
      defender.vx -= ax * catchImpulse;
      defender.vz -= az * catchImpulse;
      // A parry loads both mounts at once. The first broken mount stops
      // transmitting force, so the survivor only takes the load up to failure.
      const recoil = damage * (perfectGuard ? 1 : 0.35);
      const load = damage * (perfectGuard ? 0.15 : 0.49) * (sliding && !spinning ? 0.52 : 1);
      const attackerLimit = (100 - attacker.damage) / recoil;
      const defenderLimit = (100 - defender.damage) / load;
      const fraction = Math.min(1, attackerLimit, defenderLimit);
      damage *= fraction;
      takeHit(
        attacker,
        recoil * fraction,
        attacker === a ? noseA : noseB,
        strikePart,
        c.x,
        c.z,
      );
      if (perfectGuard) {
        attacker.opening = 0.65;
        rewardRead(defender);
      }
      defender.spirit = Math.min(100, defender.spirit + (perfectGuard ? 7 : 3));
      attacker.stun = Math.max(attacker.stun, 0.14);
      if (attacker.damage >= 100) defeat(w, attacker, 'destruction');
    }
    damage *= perfectGuard ? 0.15 : 0.49;
    w.events.emit(
      sliding ? 'grind' : 'impact',
      defender.id,
      attacker.id,
      c.x,
      c.z,
      severity,
      'DEFLECTION',
      struckPart,
      strikePart,
    );
  } else {
    defender.vx += ax * force;
    defender.vz += az * force;
    if (
      tool === 'hook' ||
      tool === 'grind' ||
      (strikePart === 'rear' && attacker.gear.rear === 'REAR_TIGER_TAIL')
    ) {
      const drag =
        force * (tool === 'grind' ? 0.42 : 0.66) * Math.sign(tangent || mechanics(attacker).side);
      defender.vx += az * drag;
      defender.vz -= ax * drag;
    }
    // Off-centre impacts momentarily unload the outside wheel. A roller
    // catching a flank lifts further and may then become a full scoop.
    if (
      !sliding &&
      defender.airborne <= 0 &&
      !defender.inverted &&
      severity >= 9 &&
      (struckPart === 'wheel' || tool === 'lift' || tool === 'wedge')
    ) {
      defender.vy = Math.max(defender.vy, Math.min(2.5, force * (tool === 'lift' ? 0.55 : 0.31)));
    }
  }
  if (sliding && !spinning) damage *= 0.52;
  if (
    !perfectGuard &&
    !a.phase &&
    !b.phase &&
    !sliding &&
    defender.airborne <= 0 &&
    defender.inverted <= 0 &&
    mechanics(defender).flipGuard <= 0 &&
    ((severity > 14 && flank < 0.67) ||
      (severity > 10 && defender.damage > 45 && flank < 0.9) ||
      (tool === 'lift' && severity > 11 && flank < 0.75))
  ) {
    enterFlip(w, defender, attacker);
  }
  const radialX = defender.x - clamp(defender.x, -4, 4),
    radialZ = defender.z;
  const outward = (ax * radialX + az * radialZ) / Math.max(0.01, Math.hypot(radialX, radialZ));
  if (
    !perfectGuard &&
    !sliding &&
    severity >= 14 &&
    outward > 0.52 &&
    defender.stun <= 0 &&
    rimDistance(defender.x, defender.z) < 2.0
  )
    mechanics(defender).breachRisk = 0.3;
  takeHit(defender, damage, nose, struckPart, c.x, c.z);
  if (strikePart === 'front' || strikePart === 'rear')
    attacker.weaponDamage = Math.min(100, attacker.weaponDamage + damage * 0.13);
  else if (strikePart === 'wheel')
    attacker.wheelDamage = Math.min(100, attacker.wheelDamage + damage * 0.1);
  attacker.spirit = clamp(attacker.spirit + (sliding ? 1.2 : 5) + damage * 0.72, 0, 100);
  defender.spirit = clamp(defender.spirit + (sliding ? 0.35 : 2) + damage * 0.5, 0, 100);
  a.lastHit = b.lastHit = w.time;
  if (!sliding) am.lastImpact = bm.lastImpact = w.time;
  am.hitUntil = bm.hitUntil = w.time + (sliding ? 0.32 : 0.38);
  // More weight keeps a machine planted, but takes longer to redirect.
  if (!guarded && severity > 10)
    defender.stun = Math.max(defender.stun, ((0.1 + severity * 0.009) * defender.gear.mass) / 1.2);
  if (!guarded)
    w.events.emit(
      sliding ? 'grind' : 'impact',
      attacker.id,
      defender.id,
      c.x,
      c.z,
      severity,
      sliding
        ? 'GEAR GRIND'
        : attacker.counter > 0
          ? 'COUNTER RAM'
          : punish
            ? 'PUNISH'
            : spinning
              ? 'SIDE SHRED'
              : 'DIRECT HIT',
      strikePart,
      struckPart,
    );
  const motor = mechanics(attacker);
  if (
    !guarded &&
    !sliding &&
    dash &&
    !attacker.phase &&
    motor.returnRam > w.time &&
    motor.dodgeTarget === defender.id
  ) {
    rewardRead(attacker);
    motor.returnRam = motor.returnUntil = 0;
    const gained = Math.min(24, 100 - attacker.spirit);
    attacker.spirit += gained;
    w.events.emit('reversal', attacker.id, defender.id, c.x, c.z, gained, 'REVERSAL');
  }
  if (severity >= 13) slow(w, 0.16, 0.07);
  if (defender.damage >= 100) defeat(w, defender, 'destruction');
  else if (!guarded && !sliding && (attacker.counter > 0 || severity >= 11.5))
    earnEcho(w, attacker, defender, attacker.counter > 0 ? 'COUNTER RAM' : 'HEAVY HIT', c.x, c.z);
}
export function stepCombat(w: World, dt: number) {
  for (const f of w.fighters) {
    if (f.ko) continue;
    const m = mechanics(f);
    const hull = hulls.get(f)!;
    hull.x = f.x;
    hull.z = f.z;
    hull.yaw = contactYaw(f);
    f.timer += dt;
    f.echo = Math.max(0, f.echo - dt);
    f.opening = Math.max(0, f.opening - dt);
    if (f.gear.id === 'black' && f.damage >= 40 && !m.awakened) {
      m.awakened = true;
      emit(w, 'awakening', f, undefined, 1, 'BLUE AWAKENING');
    }
    f.cooldown = Math.max(0, f.cooldown - dt);
    f.counter = Math.max(0, f.counter - dt);
    f.snap = Math.max(0, f.snap - dt);
    f.stun = Math.max(0, f.stun - dt);
    f.airborne = Math.max(0, f.airborne - dt);
    f.telegraph = Math.max(0, f.telegraph - dt);
    m.flipGuard = Math.max(0, m.flipGuard - dt);
    m.recoveryDrive = Math.max(0, m.recoveryDrive - dt);
    m.snapCooldown = Math.max(0, m.snapCooldown - dt);
    m.hidden = Math.max(0, m.hidden - dt);
    m.breachRisk = Math.max(0, m.breachRisk - dt);
    recharge(f, dt);
    plan(w, f, dt, command);
    if (f.clash > 0) {
      hull.torque = 0;
      f.spinYaw = 0;
      continue;
    }
    if (m.ram > 0) {
      m.ram -= dt;
      if (m.ram <= 0 && f.vt === 'FRONT_DASH' && !f.inverted && !f.phase && !f.stun) {
        f.vx += Math.sin(f.yaw) * 3.7;
        f.vz += Math.cos(f.yaw) * 3.7;
      }
    }
    if (m.baitedUntil && m.baitedUntil <= w.time) {
      m.baitedUntil = 0;
      if (!f.phase && !f.stun && !f.inverted && w.time - m.lastImpact > 0.55) {
        f.opening = 0.65;
        emit(w, 'whiff', f, target(w, f), f.opening, 'DASH');
      }
    }
    updateSignature(w, f, dt);
    drive(w, f, dt);
    obstacles(w, f);
    // Authoritative spin is sampled by the renderer and replay. A directed
    // release ends the wind-up at the committed heading.
    if (
      f.phase === 'STRIKE' &&
      m.pattern !== 'saw' &&
      m.pattern !== 'multi' &&
      m.pattern !== 'inferno'
    ) {
      f.spinYaw = 0;
    } else if (f.vt === 'REAR_SPIN' && !f.inverted && !f.ko)
      f.spinYaw = ((f.spinYaw ?? 0) + f.spin * dt) % (Math.PI * 2);
    else
      f.spinYaw =
        Math.atan2(Math.sin(f.spinYaw ?? 0), Math.cos(f.spinYaw ?? 0)) * Math.exp(-14 * dt);
    f.yaw += hull.torque * dt;
    hull.torque *= Math.exp(-7 * dt);
  }
  for (const f of w.fighters) if (f.clash > 0) updateClash(w, f, dt);
  for (let i = 0; i < w.fighters.length; i++)
    for (let j = i + 1; j < w.fighters.length; j++) collision(w, w.fighters[i], w.fighters[j]);
  for (const f of w.fighters) updateVoltage(f, mechanics(f).drive);
}
