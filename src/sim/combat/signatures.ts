import { takeHit } from './wear.ts';
import type { World, GearState } from '../types.ts';
import { emit, mechanics, slow, target, defeat } from './state.ts';
import { clamp } from '../physics/math.ts';
import { enterFlip } from '../physics/drive.ts';
import { bankHeight } from '../physics/bowlSdf.ts';

type Pattern =
  | 'dive'
  | 'counter'
  | 'plow'
  | 'quake'
  | 'saw'
  | 'inferno'
  | 'flash'
  | 'tornado'
  | 'booster'
  | 'dragon'
  | 'multi'
  | 'crescent'
  | 'paw'
  | 'pit'
  | 'mist'
  | 'upper'
  | 'gale';
const profile: Record<string, Pattern> = {
  'Shining Sword Breaker': 'dive',
  'Shining Crusher': 'counter',
  'Hurricane Crush': 'plow',
  'Great Hurricane Crush': 'gale',
  'Grand Slam Hammer': 'quake',
  'Fire Spinner': 'saw',
  'Burning Inferno': 'inferno',
  'Lightning Flash': 'flash',
  'Spinning Tornado': 'tornado',
  'Booster Tornado': 'booster',
  'King of the Dragon Fighters': 'dragon',
  'Multi-Dragon': 'multi',
  Kougessen: 'crescent',
  'Fighting Tiger Killer Paw': 'paw',
  'Slipstream Pit-Maneuver': 'pit',
  'Misty Strike': 'mist',
  'Heaven Upper': 'upper',
};
export function signatureCost(f: GearState): number {
  const pattern = profile[f.gear.moves[f.moveIndex] || f.gear.moves[0]];
  return pattern === 'inferno' || pattern === 'quake'
    ? 28
    : pattern === 'flash' || pattern === 'pit'
      ? 18
      : 22;
}
export function beginSignature(w: World, f: GearState) {
  if (f.ko || f.spirit < 100 || f.phase || f.clash > 0 || f.inverted > 0 || f.rim > 0) return false;
  const name = f.gear.moves[f.moveIndex] || f.gear.moves[0];
  const pattern = profile[name] || 'dive';
  const cost = signatureCost(f);
  if (f.battery < cost || f.damage >= 99) return false;
  const enemy = target(w, f);
  if (!enemy) return false;
  const m = mechanics(f);
  f.spirit = 0;
  f.battery = Math.max(0, f.battery - cost);
  takeHit(
    f,
    pattern === 'quake' || pattern === 'plow' ? 22 : pattern === 'pit' || pattern === 'mist' ? 15 : 18,
    1,
  );
  f.signature = name;
  f.phase = 'WINDUP';
  f.phaseTime = 0.24;
  f.telegraph = 0.32;
  f.stun = 0;
  Object.assign(m, { move: name, pattern, lastSignature: w.time, strikeDone: false, popups: 0 });
  emit(w, 'signature', f, enemy, 0, name);
  emit(w, 'phase', f, enemy, 0, 'WINDUP');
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
      Math.abs(mechanics(o).lastSignature - w.time) <= 0.85,
  );
  if (rival) startClash(w, f, rival, true);
  return true;
}
export function startClash(w: World, a: GearState, b: GearState, superClash = false) {
  if (a.clash || b.clash) return;
  const dx = b.x - a.x,
    dz = b.z - a.z,
    length = Math.hypot(dx, dz) || 1;
  for (const [f, o, sign] of [
    [a, b, -1],
    [b, a, 1],
  ] as const) {
    const m = mechanics(f);
    f.clash = superClash ? 1.6 : 0.78;
    m.lastClash = m.lastImpact = w.time;
    m.clashTime = f.clash;
    m.clashEnemy = o.id;
    m.clashScore = 0;
    if (!superClash) f.spirit = Math.min(100, f.spirit + 10);
    m.superClash = superClash;
    m.tapLock = 0;
    f.phase = superClash ? 'APEX' : '';
    f.phaseTime = f.clash;
    f.telegraph = 0;
    f.vx = 0;
    f.vz = 0;
    f.vy = 0;
    if (superClash) {
      f.x = sign * (Math.abs(dx) + Math.abs(dz) > 0.001 ? dx / length : 1) * 0.92;
      f.z = ((sign * dz) / length) * 0.92;
      f.y = 2.7;
      f.airborne = 1.6;
    }
    f.yaw = Math.atan2(o.x - f.x, o.z - f.z);
  }
  if (superClash) slow(w, 0.25, 1.6);
  emit(
    w,
    superClash ? 'super-clash' : 'clash',
    a,
    b,
    superClash ? 1.6 : 0.78,
    superClash ? 'SUPER CLASH' : 'WEAPON LOCK',
  );
}
export function updateClash(w: World, f: GearState, dt: number) {
  if (f.clash <= 0) return;
  const m = mechanics(f),
    enemy = w.fighters[m.clashEnemy];
  if (!enemy || enemy.ko || enemy.clash <= 0) {
    f.clash = 0;
    f.phase = '';
    m.superClash = false;
    return;
  }
  if (f.id > enemy.id) return;
  const n = mechanics(enemy);
  const realDt = dt / Math.max(0.08, m.superClash ? w.scale : 1);
  for (let i = 0; i < 2; i++) {
    const gear = i ? enemy : f;
    const own = mechanics(gear);
    gear.clash = Math.max(0, gear.clash - realDt);
    own.clashScore += realDt * (0.45 * gear.gear.mass + gear.rpm / 40000 + (gear.surgeHeld ? 4.5 : 0));
    gear.vx = gear.vz = 0;
  }
  if (f.clash > 0) return;
  const superClash = m.superClash,
    winner =
      m.clashScore === n.clashScore
        ? w.random() < 0.5
          ? f
          : enemy
        : m.clashScore > n.clashScore
          ? f
          : enemy;
  const loser = winner === f ? enemy : f,
    dx = loser.x - winner.x,
    dz = loser.z - winner.z,
    len = Math.hypot(dx, dz) || 1;
  for (let i = 0; i < 2; i++) {
    const gear = i ? enemy : f;
    const own = mechanics(gear);
    own.superClash = false;
    own.hitUntil = w.time + 0.65;
    own.clashEnemy = -1;
    gear.clash = 0;
    gear.phase = '';
    gear.phaseTime = 0;
    gear.airborne = 0;
    gear.y = bankHeight(gear.x, gear.z);
  }
  loser.vx = (dx / len) * (superClash ? 22 : 8);
  loser.vz = (dz / len) * (superClash ? 22 : 8);
  loser.stun = 0.52;
  mechanics(loser).breachRisk = 0.45;
  takeHit(loser, superClash ? 24 : 7, 1);
  winner.weaponDamage = Math.min(100, winner.weaponDamage + 2);
  winner.spirit = clamp(winner.spirit + (superClash ? 0 : 8), 0, 100);
  emit(w, 'clash-win', winner, loser, superClash ? 2 : 1, superClash ? 'SUPER CLASH' : 'BREAKTHROUGH');
  if (superClash) {
    loser.vy = 3.8;
    loser.y = 2.7;
    loser.vx = (dx / len) * 25;
    loser.vz = (dz / len) * 25;
    mechanics(loser).eject = true;
  }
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
      ? 0.85 * m.side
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
  const wind = p === 'tornado' || p === 'booster' || p === 'inferno' || p === 'plow' || p === 'gale';
  const area = p === 'quake' ? 5.1 : wind ? 4.4 : p === 'saw' ? 3.7 : 3.15;
  if (dist > area || o.ko || o.rim > 0 || Math.abs(f.y - o.y) > 3.8) return false;
  const nx = dx / dist,
    nz = dz / dist;
  const sweeping = p === 'multi' || p === 'saw' || p === 'inferno';
  const maxHits = sweeping ? 3 : 1;
  if (m.popups >= maxHits || m.hitUntil > w.time) return false;
  m.popups++;
  m.hitUntil = w.time + (sweeping ? 0.1 : 0.28);
  if (wind) clearMist(w, f, o);
  const braced = o.vt === 'REAR_SPIN' && (p === 'plow' || p === 'counter') && o.stun <= 0;
  let dmg = (sweeping ? 8 : 18) * f.gear.power * (braced ? 0.6 : 1);
  let forward = sweeping ? 2.6 : p === 'plow' ? 12 : p === 'gale' ? 10 : p === 'flash' ? 7.4 : 8;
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
  if (p === 'counter' && o.telegraph > 0) {
    dmg *= 1.3;
    forward *= 1.3;
  }
  if (p === 'upper' || p === 'dragon' || p === 'dive' || p === 'quake') {
    o.vy = p === 'upper' ? 7.1 : 5.1;
    o.airborne = 0.28;
    if (!braced && (p === 'upper' || p === 'dragon' || o.damage > 37)) enterFlip(w, o, f);
  }
  o.vx += (nx * forward - nz * side) / o.gear.mass;
  o.vz += (nz * forward + nx * side) / o.gear.mass;
  o.stun = Math.max(o.stun, sweeping ? 0.16 : 0.42);
  takeHit(o, dmg, -nx * Math.sin(o.yaw) - nz * Math.cos(o.yaw));
  o.spirit = clamp(o.spirit + dmg * 0.28, 0, 100);
  if (!braced) mechanics(o).breachRisk = 0.65;
  o.lastHit = m.lastImpact = mechanics(o).lastImpact = w.time;
  f.lastHit = w.time;
  emit(w, 'impact', f, o, dmg, f.signature);
  if (o.damage >= 100) defeat(w, o, 'destruction');
  return true;
}
export function updateSignature(w: World, f: GearState, dt: number) {
  if (!f.phase || f.clash > 0) return;
  const m = mechanics(f),
    o = target(w, f),
    p = m.pattern;
  if (!o) {
    f.phase = '';
    return;
  }
  // Only the held impact frame runs in wall time; all attack trajectories
  // stay in fixed simulation time, including in replays and slow motion.
  f.phaseTime -= f.phase === 'HITSTOP' ? dt / Math.max(0.08, w.scale) : dt;
  switch (f.phase) {
    case 'WINDUP':
      m.drive = 0.2;
      locate(f, o);
      if (f.phaseTime <= 0) phase(w, f, 'CALLOUT', 0.55);
      break;
    case 'CALLOUT':
      m.drive = 0;
      if (f.phaseTime <= 0) {
        locate(f, o);
        if (p === 'mist') {
          m.hidden = 1.35;
          emit(w, 'stealth', f, o, 1.35, 'MIST');
        }
        if (['dive', 'quake', 'upper', 'paw'].includes(p)) {
          f.vy = p === 'dive' ? 6.6 : 4.3;
          f.airborne = 0.2;
        }
        if (['saw', 'inferno', 'tornado', 'booster', 'multi'].includes(p)) f.spin = 28;
        phase(w, f, 'APEX', p === 'dive' ? 0.42 : 0.26);
      }
      break;
    case 'APEX':
      // Commit to the last quarter second of a charge. A well-timed
      // sidestep can now move clear before the weapon is released.
      if (p !== 'crescent' && f.phaseTime > 0.26) locate(f, o);
      m.desiredYaw = m.heading;
      m.drive = 0.52;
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
        const launch =
          p === 'booster' || p === 'flash'
            ? 22
            : p === 'plow' || p === 'pit'
              ? 17
              : p === 'dive'
                ? 19
                : 13;
        f.vx = Math.sin(m.heading) * launch;
        f.vz = Math.cos(m.heading) * launch;
        if (p === 'dive' || p === 'quake') f.vy = -5.2;
        f.yaw = m.heading;
        m.hitUntil = -1;
        phase(w, f, 'STRIKE', p === 'plow' || p === 'multi' ? 0.6 : 0.42);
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
      if (hit && (m.popups === 3 || (p !== 'multi' && p !== 'saw' && p !== 'inferno'))) {
        phase(w, f, 'HITSTOP', 0.2);
        slow(w, 0.08, 0.2);
      } else if (f.phaseTime <= 0) {
        // A missed strike still has a distinct recovery; there is no fake hit.
        if (m.popups) {
          phase(w, f, 'HITSTOP', 0.2);
          slow(w, 0.08, 0.2);
        } else {
          phase(w, f, 'HITSTOP', 0);
          m.exposedUntil = w.time + 0.85;
          emit(w, 'whiff', f, o, 0, f.signature);
        }
      }
      break;
    }
    case 'HITSTOP':
      if (f.phaseTime <= 0) phase(w, f, 'RECOVERY', p === 'quake' || p === 'plow' ? 0.7 : 0.4);
      break;
    case 'RECOVERY':
      m.drive = 0.22;
      if (f.phaseTime <= 0) {
        f.phase = '';
        f.signature = '';
        m.hidden = 0;
        m.wakeUntil = w.time + 0.4;
      }
      break;
  }
}
