import { rewardRead } from './tactics.ts';
import { takeHit } from './wear.ts';
import type { World, GearState } from '../types.ts';
import { earnEcho, emit, mechanics, slow, target, defeat } from './state.ts';
import { clamp } from '../physics/math.ts';
import { enterFlip } from '../physics/drive.ts';
import { componentContact, support } from '../physics/contact.ts';
import {
  selectedDefinition,
  signatureDefinition,
  CLASH_WINDOW,
  SHOWDOWN_SECONDS,
} from './choreography.ts';
import { bankHeight } from '../physics/bowlSdf.ts';

export function signatureCost(f: GearState): number {
  return selectedDefinition(f)?.battery ?? Infinity;
}
export function signatureWear(f: GearState): number {
  return selectedDefinition(f)?.wear ?? Infinity;
}
export function beginSignature(w: World, f: GearState) {
  if (f.ko || f.spirit < 100 || f.phase || f.clash > 0 || f.inverted > 0 || f.rim > 0) return false;
  const sheet = selectedDefinition(f);
  if (!sheet) return false;
  const { move: name, pattern, battery: cost } = sheet;
  if (f.battery < cost || f.damage >= 99) return false;
  const enemy = target(w, f);
  if (!enemy) return false;
  const m = mechanics(f);
  for (const o of w.fighters) o.echo = 0;
  m.blockUntil = m.reserveUntil = 0;
  f.spirit = 0;
  f.battery = Math.max(0, f.battery - cost);
  takeHit(f, sheet.wear, 1);
  f.signature = name;
  f.phase = 'WINDUP';
  f.phaseTime = sheet.WINDUP;
  f.telegraph = 0.32;
  f.stun = 0;
  Object.assign(m, { move: name, pattern, lastSignature: w.time, strikeDone: false, popups: 0 });
  emit(w, 'signature', f, enemy, 0, name);
  emit(w, 'phase', f, enemy, f.phaseTime, 'WINDUP');
  if (['gale', 'plow', 'tornado', 'booster'].includes(pattern)) {
    for (const opponent of w.fighters) {
      if (opponent !== f && !opponent.ko && Math.hypot(opponent.x - f.x, opponent.z - f.z) < 8.5)
        clearMist(w, f, opponent);
    }
  }
  const rival = w.fighters.find(
    (o) =>
      o !== f &&
      !o.ko &&
      o.phase &&
      o.clash <= 0 &&
      Math.abs(mechanics(o).lastSignature - w.time) <= CLASH_WINDOW + 1e-8,
  );
  // The aerial exchange must not mask a spent cell or failed mount.
  // Let drive() resolve that ordinary KO before either machine leaves the floor.
  if (rival && f.damage < 100 && rival.damage < 100 && f.battery > 0 && rival.battery > 0)
    startClash(w, f, rival, true);
  return true;
}
// Identical rules for either slot. A good running start, an undamaged mount,
// battery reserve and a line facing into the clash all convert to pressure.
function preload(f: GearState, nx: number, nz: number) {
  const aligned = Math.max(0, nx * Math.sin(f.yaw) + nz * Math.cos(f.yaw));
  const closing = clamp(f.vx * nx + f.vz * nz, 0, 16);
  return (
    aligned * 0.55 +
    closing * f.gear.mass * 0.045 +
    f.battery * 0.009 -
    (f.damage + f.weaponDamage) * 0.004 +
    f.grip * 0.3
  );
}
export function startClash(w: World, a: GearState, b: GearState, superClash = false) {
  if (a.clash || b.clash) return;
  const dx = b.x - a.x,
    dz = b.z - a.z,
    length = Math.hypot(dx, dz),
    nx = length > 0.001 ? dx / length : 1,
    nz = length > 0.001 ? dz / length : 0;
  // Retain some ring position so a poor line near the bank matters. The
  // nose-to-nose distance is the sum of the two actual weapon profiles.
  const cx = (a.x + b.x) * 0.27,
    cz = (a.z + b.z) * 0.27;
  const hold = superClash ? SHOWDOWN_SECONDS : 0.78;
  for (let i = 0; i < 2; i++) {
    const f = i ? b : a,
      o = i ? a : b,
      sign = i ? -1 : 1;
    const m = mechanics(f);
    f.echo = 0;
    f.clash = hold;
    m.lastClash = m.lastImpact = w.time;
    m.clashTime = f.clash;
    m.clashEnemy = o.id;
    m.clashScore = superClash ? preload(f, nx * sign, nz * sign) : 0;
    if (!superClash) f.spirit = Math.min(100, f.spirit + 10);
    m.superClash = superClash;
    f.surgeHeld = false;
    m.tapLock = m.impulse = 0;
    m.beatHit = false;
    f.phase = superClash ? 'APEX' : '';
    f.phaseTime = f.clash;
    f.telegraph = 0;
    f.vx = f.vz = f.vy = 0;
    if (superClash) {
      m.startX = f.x;
      m.startZ = f.z;
      m.startY = f.y;
      m.goalX = cx - nx * sign * support(f, 1);
      m.goalZ = cz - nz * sign * support(f, 1);
      f.airborne = SHOWDOWN_SECONDS;
    }
    f.yaw = Math.atan2(nx * sign, nz * sign);
  }
  if (superClash) slow(w, 0.25, SHOWDOWN_SECONDS);
  emit(
    w,
    superClash ? 'super-clash' : 'clash',
    a,
    b,
    hold,
    superClash ? 'SUPER CLASH' : 'WEAPON LOCK',
  );
}
function ascend(f: GearState, t: number) {
  const m = mechanics(f);
  // Load springs and pull back, then converge on a real shared tip point.
  const s = Math.min(1, t * 2);
  const approach = s * s * s;
  const back = Math.sin(Math.PI * s) * 0.95;
  f.x = m.startX + (m.goalX - m.startX) * approach - Math.sin(f.yaw) * back;
  f.z = m.startZ + (m.goalZ - m.startZ) * approach - Math.cos(f.yaw) * back;
  f.y = m.startY + (2.7 - m.startY) * Math.sin((s * Math.PI) / 2) - Math.max(0, t - 0.5) * 1.6;
  f.phaseTime = f.clash;
}
export function updateClash(w: World, f: GearState, dt: number) {
  if (f.clash <= 0) return;
  const m = mechanics(f),
    enemy = w.fighters[m.clashEnemy];
  if (!enemy || enemy.ko || enemy.clash <= 0) {
    f.clash = f.airborne = 0;
    f.phase = f.signature = '';
    m.superClash = false;
    return;
  }
  if (f.id > enemy.id) return;
  const n = mechanics(enemy);
  const superClash = m.superClash;
  const realDt = dt / Math.max(0.08, superClash ? w.scale : 1);
  const prior = f.clash;
  for (let i = 0; i < 2; i++) {
    const gear = i ? enemy : f,
      own = mechanics(gear);
    gear.clash = Math.max(0, prior - realDt);
    if (superClash) {
      ascend(gear, 1 - gear.clash / SHOWDOWN_SECONDS);
      // A committed AI holds from the tick it elected to enter the lock.
      if (gear.surgeHeld || (gear.ai && own.tapLock))
        own.impulse = Math.min(1.7, own.impulse + realDt * 0.8);
      own.clashScore += realDt * (0.26 * gear.gear.mass + gear.rpm / 60000);
    } else {
      own.clashScore +=
        realDt *
        (0.45 * gear.gear.mass +
          gear.rpm / 40000 +
          (gear.surgeHeld || (gear.ai && own.tapLock) ? 4.5 : 0));
    }
    gear.vx = gear.vz = 0;
  }
  if (superClash && prior > SHOWDOWN_SECONDS / 2 && f.clash <= SHOWDOWN_SECONDS / 2) {
    w.events.emit(
      'impact',
      f.id,
      enemy.id,
      f.x + Math.sin(f.yaw) * support(f, 1),
      f.z + Math.cos(f.yaw) * support(f, 1),
      16,
      'AERIAL LOCK',
    );
  }
  if (f.clash > 0) return;
  const edge = m.clashScore + m.impulse - n.clashScore - n.impulse;
  const winner = edge === 0 ? (w.random() < 0.5 ? f : enemy) : edge > 0 ? f : enemy;
  const loser = winner === f ? enemy : f,
    dx = loser.x - winner.x,
    dz = loser.z - winner.z,
    len = Math.hypot(dx, dz) || 1;
  for (let i = 0; i < 2; i++) {
    const gear = i ? enemy : f,
      own = mechanics(gear);
    own.superClash = false;
    own.hitUntil = w.time + 0.65;
    own.clashEnemy = -1;
    own.lastImpact = w.time;
    gear.clash = 0;
    gear.phase = gear.signature = '';
    gear.phaseTime = 0;
    gear.airborne = superClash ? 0.25 : 0;
    if (!superClash) gear.y = bankHeight(gear.x, gear.z);
  }
  // A narrow victory displaces the target. A clean blow can throw it past
  // the rail, where normal rear-claw saves still apply.
  const force = superClash
    ? (10 + Math.min(18, Math.abs(edge) * 7.5)) / Math.sqrt(loser.gear.mass)
    : 8;
  loser.vx = (dx / len) * force;
  loser.vz = (dz / len) * force;
  loser.stun = 0.52;
  mechanics(loser).breachRisk = superClash ? 0.72 : 0.45;
  if (superClash) {
    loser.vy = 3.8;
    winner.vx = -loser.vx * 0.16;
    winner.vz = -loser.vz * 0.16;
    winner.stun = 0.16;
    slow(w, 0.08, 0.2);
  }
  takeHit(loser, superClash ? 24 : loser.championship ? 3.5 : 7, 1);
  winner.weaponDamage = Math.min(100, winner.weaponDamage + 2);
  winner.spirit = clamp(winner.spirit + (superClash ? 0 : 8), 0, 100);
  emit(
    w,
    'clash-win',
    winner,
    loser,
    superClash ? 2 : 1,
    superClash ? 'SUPER CLASH' : 'BREAKTHROUGH',
  );
  if (loser.damage >= 100) defeat(w, loser, 'destruction');
  else if (!superClash) earnEcho(w, winner, loser, 'LOCK BREAK');
}
function phase(w: World, f: GearState, name: string, duration: number) {
  f.phase = name;
  f.phaseTime = duration;
  emit(w, 'phase', f, target(w, f), duration, name);
}
function locate(f: GearState, o: GearState) {
  const m = mechanics(f),
    pattern = m.pattern;
  const fx = Math.sin(o.yaw),
    fz = Math.cos(o.yaw);
  const arc = pattern === 'pit' ? -1.35 : pattern === 'mist' ? -1.05 : 0;
  const lateral =
    pattern === 'paw' || pattern === 'flash' || pattern === 'crescent' || pattern === 'pit'
      ? (pattern === 'flash' ? 0.28 : 0.65) * m.side
      : 0;
  m.goalX = o.x + o.vx * 0.1 + fx * arc - fz * lateral;
  m.goalZ = o.z + o.vz * 0.1 + fz * arc + fx * lateral;
  m.heading = Math.atan2(m.goalX - f.x, m.goalZ - f.z);
}
function clearMist(w: World, wind: GearState, opponent: GearState) {
  const mist = mechanics(opponent);
  if (mist.hidden <= 0) return;
  mist.hidden = 0;
  if (opponent.phase && mist.pattern === 'mist') phase(w, opponent, 'RECOVERY', 0.5);
  emit(w, 'reveal', wind, opponent, 1, 'MIST DISPELLED');
}
function strike(w: World, f: GearState, o: GearState) {
  const m = mechanics(f),
    p = m.pattern;
  const dx = o.x - f.x,
    dz = o.z - f.z,
    dist = Math.hypot(dx, dz) || 0.001;
  const wind =
    p === 'tornado' || p === 'booster' || p === 'inferno' || p === 'plow' || p === 'gale';
  const sheet = signatureDefinition(f);
  if (!sheet || o.ko || o.rim > 0 || Math.abs(f.y - o.y) > sheet.height) return false;
  const nx = dx / dist,
    nz = dz / dist;
  const facing = nx * Math.sin(f.yaw) + nz * Math.cos(f.yaw);
  if (facing < sheet.contactArc || m.popups >= sheet.hits || m.hitUntil > w.time) return false;
  // All strikes, including wind and ground effects, require the two rigs
  // to meet. Padding is less than one frame's travel at attack speed.
  const c = componentContact(f, o, 0.115);
  if (!c) return false;
  const { x, z, aPart, bPart } = c;
  const sweeping = sheet.hits > 1;
  m.popups++;
  m.hitUntil = w.time + (sweeping ? 0.1 : 0.28);
  if (wind) clearMist(w, f, o);
  const guard = mechanics(o);
  const block =
    guard.blockTarget === f.id &&
    guard.blockUntil > w.time &&
    !o.inverted &&
    !o.phase &&
    !o.airborne &&
    !o.stun &&
    !o.rim;
  const braced =
    block ||
    (o.vt === 'REAR_SPIN' &&
      !o.stun &&
      !o.inverted &&
      (p === 'plow' || p === 'counter' || (!o.phase && !o.airborne)));
  let dmg = (sweeping ? 8 : 18) * f.gear.power * (braced ? 0.6 : 1);
  let forward = sweeping ? 2.6 : p === 'plow' ? 12 : p === 'gale' ? 10 : p === 'flash' ? 7.4 : 8;
  {
    const approach = Math.max(0, f.vx * nx + f.vz * nz);
    // Capture part of the running momentum before recoil. An edge skim
    // transfers less than a direct dive. Spinning rear tyres absorb the lift.
    dmg *= (f.championship ? 0.75 : 1) * (0.78 + 0.22 * Math.min(1, approach / sheet.speed));
    forward = (forward * 0.7 + approach * (sweeping ? 0.09 : 0.18)) * (braced ? 0.58 : 1);
    f.vx -= nx * approach * (sweeping ? 0.75 : 1.21);
    f.vz -= nz * approach * (sweeping ? 0.75 : 1.21);
  }
  let side = 0;
  if (p === 'pit') {
    side = 11 * m.side;
    forward = 2;
    o.yaw += 1.3 * m.side;
  }
  if (p === 'crescent' || p === 'paw') {
    side = 8 * m.side;
    forward = 4.5;
  }
  if (p === 'gale') {
    side = 5 * m.side;
    o.spin += 7;
  }
  if (p === 'mist') {
    dmg *= 1.15;
    f.stun = 0;
  }
  if (p === 'counter') {
    // Shining Crusher returns the incoming motor's *actual* closing speed.
    // Braking or breaking off before the trident touches denies the bonus.
    const absorbed = clamp(-o.vx * nx - o.vz * nz, 0, 14);
    dmg *= 0.87 + 0.045 * absorbed;
    forward += absorbed * (braced ? 0.7 : 1.45);
  }
  if (p === 'tornado') {
    side = 6 * m.side;
    o.spin += 10;
  }
  if (p === 'booster') forward *= 1.18;
  if (p === 'inferno') side = (m.popups % 2 ? -1 : 1) * 2.6;
  if (p === 'upper' || p === 'dragon' || p === 'dive' || p === 'quake') {
    o.vy = braced ? 1.6 : p === 'upper' || p === 'dragon' ? 7.1 : 5.1;
    o.airborne = 0.28;
    if (!braced && (p === 'upper' || p === 'dragon' || o.damage > 37)) enterFlip(w, o, f);
  }
  if (block) {
    // An anchored chassis still takes chip damage. Only the first actual
    // contact returns charge. A miss, flank attack or interrupted block cannot.
    guard.blockUntil = 0;
    rewardRead(o);
    dmg *= 0.52;
    forward *= 0.42;
    side *= 0.42;
    w.events.emit('block', o.id, f.id, x, z, 1, 'BLOCK +1 TP', bPart, aPart);
  }
  o.vx += (nx * forward - nz * side) / o.gear.mass;
  o.vz += (nz * forward + nx * side) / o.gear.mass;
  o.stun = Math.max(o.stun, block ? 0.08 : sweeping ? 0.16 : 0.42);
  takeHit(o, dmg, -nx * Math.sin(o.yaw) - nz * Math.cos(o.yaw), bPart, x, z);
  o.spirit = clamp(o.spirit + dmg * 0.28, 0, 100);
  if (!braced) mechanics(o).breachRisk = 0.65;
  o.lastHit = m.lastImpact = mechanics(o).lastImpact = w.time;
  f.lastHit = w.time;
  w.events.emit('impact', f.id, o.id, x, z, dmg, f.signature, aPart, bPart);
  if (o.damage >= 100) defeat(w, o, 'destruction');
  return true;
}
function holdImpact(w: World, f: GearState) {
  const hold = signatureDefinition(f)!.HITSTOP;
  phase(w, f, 'HITSTOP', hold);
  slow(w, 0.08, hold);
}
// Called before the generic impulse can bounce a freshly landed trident
// away from the defender. The strike phase also polls for grazing contacts.
export function signatureContact(w: World, f: GearState, o: GearState) {
  if (f.phase !== 'STRIKE' || !strike(w, f, o)) return false;
  if (mechanics(f).popups === signatureDefinition(f)!.hits) holdImpact(w, f);
  return true;
}
export function updateSignature(w: World, f: GearState, dt: number) {
  if (!f.phase || f.clash > 0) return;
  const m = mechanics(f),
    o = target(w, f),
    p = m.pattern;
  // A spent or interrupted gear can remain exposed after its move clears.
  if (f.phase === 'RECOVERY' && o && !f.ko) {
    f.phaseTime -= dt;
    m.drive = 0.22;
    if (f.phaseTime <= 0) {
      f.phase = '';
      f.signature = '';
      m.hidden = 0;
      m.wakeUntil = w.time + 0.4;
    }
    return;
  }
  const sheet = signatureDefinition(f);
  if (!o || !sheet || f.ko) {
    f.phase = f.signature = '';
    m.hidden = f.phaseTime = 0;
    return;
  }
  // Only the held impact frame runs in wall time; all attack trajectories
  // stay in fixed simulation time, including in replays and slow motion.
  f.phaseTime -= f.phase === 'HITSTOP' ? dt / Math.max(0.08, w.scale) : dt;
  switch (f.phase) {
    case 'WINDUP':
      m.drive = 0.2;
      locate(f, o);
      if (f.phaseTime <= 0) phase(w, f, 'CALLOUT', sheet.CALLOUT);
      break;
    case 'CALLOUT':
      m.drive = 0;
      if (f.phaseTime <= 0) {
        locate(f, o);
        if (p === 'mist') {
          m.hidden = 1.35;
          emit(w, 'stealth', f, o, 1.35, 'MIST');
        }
        if (p === 'saw' || p === 'inferno' || p === 'tornado' || p === 'booster' || p === 'multi')
          f.spin = 28;
        phase(w, f, 'APEX', sheet.APEX);
      }
      break;
    case 'APEX':
      // Commit to the last quarter second of a charge. A well-timed
      // sidestep can now move clear before the weapon is released.
      if (f.phaseTime > sheet.lockLead) locate(f, o);
      // The world-space impact point is fixed. Correct for our own drift as
      // the coil unwinds without tracking any further movement by the rival.
      else m.heading = Math.atan2(m.goalX - f.x, m.goalZ - f.z);
      m.desiredYaw = m.heading;
      m.drive = 0.52;
      {
        const range = Math.hypot(o.x - f.x, o.z - f.z);
        if (sheet.path === 'dive') {
          // Load the rear wheels. Jump late enough that the trident descends
          // across the defender's nose instead of landing before release.
          m.drive = range > 5 ? 0.64 : 0.08;
          if (f.phaseTime <= 0.52 && f.phaseTime + dt > 0.52) {
            f.vy = 6.1;
            f.airborne = 0.54;
          }
        } else if (p === 'dragon' || p === 'multi') {
          // Gaiki coils around the chosen target before driving both rollers
          // across its path. The tail end commits to a fixed attack lane.
          const coil = clamp((f.phaseTime - 0.32) * 3.5, 0, 1);
          m.desiredYaw += m.side * coil * (range > 6 ? 0.72 : 1.68);
          m.drive = f.phaseTime > 0.32 ? 0.93 : 0.38;
          f.spin = Math.max(f.spin, 17 + 10 * (1 - f.phaseTime / sheet.APEX));
        } else if (p === 'paw' || p === 'quake') {
          const leap = p === 'paw' ? 0.31 : 0.42;
          if (f.phaseTime <= leap && f.phaseTime + dt > leap) {
            f.vy = p === 'paw' ? 4 : 5.2;
            f.airborne = leap;
          }
        } else if (p === 'flash' || p === 'mist' || p === 'pit') {
          // Side-step across the defender's line before committing. The
          // drafting wedge takes a shallower route than either feint.
          const sweep = Math.sin((Math.PI * f.phaseTime) / sheet.APEX);
          m.desiredYaw += m.side * sweep * (p === 'pit' ? 0.53 : 1.23);
          m.drive = range > 3 ? 0.93 : 0.31;
        } else if (p === 'counter' || p === 'upper') {
          m.drive = 0.06;
        } else if (p === 'plow' || p === 'booster') {
          m.drive = range > 4 ? 1 : 0.2;
        }
      }
      if (p === 'tornado' || p === 'gale') {
        // Pull across the approach, so a vortex alters the eventual contact
        // normal. The drill charge instead stays committed to its straight run.
        const dx = o.x - f.x,
          dz = o.z - f.z,
          range = Math.hypot(dx, dz);
        if (range > 1.8 && range < 5.3) {
          const swirl = m.side * (p === 'tornado' ? 4 : 2);
          o.vx += ((-dx / range) * 4 - (dz / range) * swirl) * dt;
          o.vz += ((-dz / range) * 4 + (dx / range) * swirl) * dt;
        }
      }
      if (f.phaseTime <= 0) {
        const launch = sheet.speed;
        f.vx = Math.sin(m.heading) * launch;
        f.vz = Math.cos(m.heading) * launch;
        if (p === 'dive' || p === 'quake') f.vy = -5.2;
        f.yaw = m.heading;
        m.hitUntil = -1;
        phase(w, f, 'STRIKE', sheet.STRIKE);
      }
      break;
    case 'STRIKE': {
      m.desiredYaw = m.heading;
      m.drive = 1;
      if (p === 'multi' && m.popups > 0) {
        // Follow the wedge's successive contacts in alternating shallow arcs.
        const turn = (m.popups % 2 ? 1 : -1) * 0.52;
        m.desiredYaw = Math.atan2(o.x - f.x, o.z - f.z) + turn;
        f.vx += Math.sin(m.desiredYaw) * dt * 14;
        f.vz += Math.cos(m.desiredYaw) * dt * 14;
      }
      if (p === 'saw' || p === 'inferno') f.spin = Math.max(f.spin, p === 'inferno' ? 34 : 26);
      const hit = strike(w, f, o);
      if (hit && m.popups === sheet.hits) {
        holdImpact(w, f);
      } else if (f.phaseTime <= 0) {
        // A missed strike still has a distinct recovery; there is no fake hit.
        if (m.popups) {
          holdImpact(w, f);
        } else {
          phase(w, f, 'HITSTOP', 0);
          f.opening = 0.85;
          emit(w, 'whiff', f, o, 0, f.signature);
        }
      }
      break;
    }
    case 'HITSTOP':
      if (f.phaseTime <= 0) phase(w, f, 'RECOVERY', sheet.RECOVERY);
      break;
  }
}
