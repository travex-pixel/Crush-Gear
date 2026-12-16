import type { GearState, World, Command } from '../types.ts';
import { mechanics } from '../combat/state.ts';
import { clamp } from '../physics/math.ts';
import { rimDistance } from '../physics/bowlSdf.ts';

// The numeric intent travels with the gear pose. Only the live simulation
// needs the transient route, manual override and commitment timers.
const assess = 0,
  flank = 1,
  attack = 2,
  deflect = 3,
  breakAway = 4,
  bank = 5,
  escape = 6,
  pursue = 7,
  feint = 8,
  anchor = 9,
  draft = 10,
  recover = 11,
  regroup = 12;
const labels = [
  'Reading rival',
  'Flanking',
  'Attacking',
  'Deflecting',
  'Breaking away',
  'Bank ride',
  'Escaping',
  'Intercepting',
  'Feinting',
  'Holding centre',
  'Drafting',
  'Recovering',
  'Regrouping',
];
export function intentLabel(f: GearState) {
  return labels[f.intent] ?? labels[0];
}

export function manualOrder(w: World, f: GearState, key: Command) {
  const m = mechanics(f),
    p = m.pilot;
  m.brainTick = 0;
  p.launching = false;
  p.until = p.orderUntil = w.time + (key === 'dash' ? 0.65 : 0.45);
  f.intent = key === 'spin' ? deflect : f.rim || f.inverted ? recover : attack;
  if (key === 'dash' || key === 'surge') m.evasion = 0;
}

// Store a fixed point off the racing line. Recomputing relative to the
// opponent every tick would make both gears spiral round the same axis.
function cut(
  w: World,
  f: GearState,
  nx: number,
  nz: number,
  kind: number,
  length: number,
  pull: number,
  time: number,
) {
  const m = mechanics(f),
    p = m.pilot;
  const x = f.x - nx * pull,
    z = f.z - nz * pull;
  const a = rimDistance(x - nz * length, z + nx * length);
  const b = rimDistance(x + nz * length, z - nx * length);
  if (Math.min(a, b) < 2.5) m.side = a > b ? 1 : -1;
  p.exitX = x - nz * length * m.side;
  p.exitZ = z + nx * length * m.side;
  f.intent = kind;
  p.until = w.time + time;
}

export function navigate(w: World, f: GearState, enemy: GearState) {
  const m = mechanics(f),
    p = m.pilot,
    trait = f.gear.personality;
  const dx = enemy.x - f.x,
    dz = enemy.z - f.z,
    dist = Math.max(0.001, Math.hypot(dx, dz));
  const nx = dx / dist,
    nz = dz / dist;
  const fx = Math.sin(enemy.yaw),
    fz = Math.cos(enemy.yaw);
  const between = nx * fx + nz * fz;
  const tier = clamp(f.tier, 1, 4);
  const human = !f.ai && !f.coach;
  const rookie = f.ai && tier === 1;
  // Assess the closest pass over the next 650 ms using relative velocity.
  const vx = f.vx - enemy.vx,
    vz = f.vz - enemy.vz;
  const eta = clamp((dx * vx + dz * vz) / (vx * vx + vz * vz + 0.001), 0, 0.65);
  const intercept = (dx - vx * eta) ** 2 + (dz - vz * eta) ** 2 < 9;
  // Predict the braking path rather than constantly retreating from the rim.
  // A gear already travelling back down the bank can resume the attack.
  const rim = rimDistance(f.x + f.vx * 0.22, f.z + f.vz * 0.22);
  const enemyWeak =
    enemy.inverted > 0 ||
    enemy.stun > 0.08 ||
    enemy.rim > 0 ||
    enemy.phase === 'RECOVERY' ||
    enemy.opening > 0;
  const heavy = trait === 'heavy' || trait === 'ambush';
  const hold =
    f.gear.mass > enemy.gear.mass ||
    (f.gear.mass === enemy.gear.mass && m.style > mechanics(enemy).style);
  const impact = m.lastImpact > p.seenImpact;
  p.seenImpact = m.lastImpact;
  const closeBind = dist < 3 && !enemyWeak && !f.phase && !f.clash;
  m.brake = closeBind ? m.brake + 0.1 : Math.max(0, m.brake - 0.12);
  f.draft = Math.max(0, f.draft - 0.08);
  if (trait === 'adaptive')
    m.adapt = clamp(m.adapt * 0.985 + (enemy.vt === 'FRONT_DASH' ? 0.024 : -0.006), 0, 1);
  if (trait === 'draft' && dist < 6.5 && between > 0.66 && Math.hypot(enemy.vx, enemy.vz) > 3)
    f.draft = Math.min(1, f.draft + 0.28);
  const direct = human && w.time < p.orderUntil;
  const elapsed = w.time - m.lastImpact;
  const agile = trait === 'flanker' || trait === 'spinner' || trait === 'stealth' || trait === 'vault';
  if (f.clash || f.inverted || f.rim) {
    // Try a late hub crawl. A manual recovery starts immediately and has
    // the full five seconds to reach a slope. The pilot never spends Surge.
    if (human && f.inverted > 0 && f.inverted < 2.5) m.recoveryDrive = Math.max(m.recoveryDrive, 0.2);
    f.intent = f.clash ? attack : recover;
    p.until = w.time;
    p.launching = false;
    m.drive = 0;
    return dist;
  }
  if (f.phase) {
    p.launching = false;
    f.intent = f.phase === 'RECOVERY' ? regroup : attack;
    if (f.phase === 'STRIKE') m.desiredYaw = m.heading;
    return dist;
  }
  if (f.timer < 0.04 && dist > 10 && !direct && !f.snap) {
    // The lighter gear takes an outside lane, the heavier guards the centre.
    // Leave bank and tornado release headings intact in the motor integrator.
    p.launching = true;
    if (hold) {
      f.intent = anchor;
      p.until = w.time + 0.71 + m.style * 0.4;
      p.exitX = f.x + nx * 12;
      p.exitZ = f.z + nz * 12;
    } else {
      cut(
        w,
        f,
        nx,
        nz,
        f.launch === 'center' ? flank : bank,
        3.0 + 2.2 * m.style,
        -4.9,
        0.35 + 0.17 * m.style,
      );
    }
  }
  if (impact || p.until <= w.time || dist < 3.1) p.launching = false;
  if (m.evasion > 0) {
    m.evasion -= 0.1;
    f.intent = deflect;
    p.until = w.time;
  } else if (direct || f.counter || f.snap) {
    f.intent = f.vt === 'REAR_SPIN' && !f.counter && !f.snap ? deflect : attack;
  } else if (rim < 1.25) {
    f.intent = escape;
    p.until = w.time;
    p.launching = false;
  } else if (mechanics(enemy).hidden > 0 && dist > 3.5) {
    f.intent = assess;
    p.until = w.time;
  } else if ((impact && (!enemyWeak || rookie)) || (m.brake > (heavy ? 0.92 : 0.58) && (!human || w.time - f.lastHit < 0.7))) {
    // A committed shove near the rim is worth maintaining. Else let the
    // wheels clear one another before starting a fresh run.
    m.brake = 0;
    m.side *= -1;
    if (heavy && rimDistance(enemy.x, enemy.z) < 2 && rim > 2.2) {
      f.intent = pursue;
      p.until = w.time + 0.45;
    } else cut(w, f, nx, nz, breakAway, 3.3, 1.25, 0.49 + 0.19 * m.style);
  } else if (rookie && enemy.inverted > 0) {
    f.intent = anchor;
    p.until = w.time + 0.2;
  } else if (enemyWeak) {
    f.intent = pursue;
    p.until = w.time + 0.35;
  } else if (dist > 2.8 && (elapsed > 1.9 || (elapsed > 1 && !intercept && eta > 0))) {
    // If two pilots keep missing the same pass, commit to an interception.
    // The lighter chassis cuts across the lane and its rival turns into it.
    f.intent = pursue;
    p.until = w.time;
  } else if (elapsed > 2.5 && !human) {
    f.intent = hold && dist < 6 ? anchor : pursue;
    p.until = w.time;
  } else if (w.time >= p.until) {
    const danger =
      between < -0.55 &&
      intercept &&
      dist > 3.4 &&
      (enemy.telegraph || enemy.phase === 'APEX' || enemy.vt === 'FRONT_DASH');
    if (danger && p.probeAfter <= w.time && f.vt !== 'FRONT_DASH' && (human || agile || tier > 2)) {
      cut(w, f, nx, nz, feint, 3.4, 0.4, 0.37);
      p.probeAfter = w.time + 1.7;
    } else if (
      trait === 'ambush' &&
      dist > 5.4 &&
      !enemy.telegraph &&
      Math.sin(w.time * 1.4 + f.id) <= 0.55
    ) {
      f.intent = anchor;
      p.until = w.time + 0.42;
    } else if (trait === 'draft' && dist > 2.4 && f.draft < 0.7) {
      f.intent = draft;
      p.until = w.time + 0.51;
    } else if (
      (agile || trait === 'adaptive' || trait === 'striker') &&
      dist > 4.2 &&
      between < -0.35 &&
      p.probeAfter <= w.time
    ) {
      f.intent = flank;
      p.until = w.time + 0.4;
      p.probeAfter = w.time + 1.35;
    } else {
      f.intent = attack;
      p.until = w.time + 0.4 + 0.22 * m.style;
    }
  }
  const lead =
    f.intent === pursue
      ? hold
        ? 0.10
        : Math.min(0.28, dist * 0.05)
      : human
        ? 0.08
        : tier * 0.045 + (trait === 'striker' ? 0.07 : 0);
  let tx = enemy.x + enemy.vx * lead,
    tz = enemy.z + enemy.vz * lead;
  let throttle = 1;
  if (f.snap > 0 || f.counter > 0) {
    m.desiredYaw = f.aim;
    m.drive = 1;
    return dist;
  }
  if (f.intent === anchor) {
    if (p.launching) {
      tx = p.exitX;
      tz = p.exitZ;
      throttle = 1;
    } else if (elapsed > 2.5) throttle = 0.36;
    else {
      tx = -f.x * 0.17;
      tz = f.z * 0.17;
      throttle = Math.hypot(f.x, f.z) < 2 ? 0.12 : 0.85;
    }
  } else if (f.intent === deflect && m.evasion > 0) {
    tx = f.x - nz * m.side * 4 - nx * 1.8;
    tz = f.z + nx * m.side * 4 - nz * 1.8;
  } else if (f.intent === escape) {
    tx = f.x * 0.32 - nz * m.side;
    tz = f.z * 0.32 + nx * m.side;
    throttle = 0.85;
  } else if (f.intent === assess) {
    const arc = w.time * 1.2 + f.id;
    tx = f.x * 0.65 + Math.cos(arc) * 3;
    tz = f.z * 0.65 + Math.sin(arc) * 3;
  } else if (f.intent === draft) {
    tx -= fx * 2;
    tz -= fz * 2;
  } else if (f.intent === breakAway || f.intent === feint || p.launching) {
    tx = p.exitX;
    tz = p.exitZ;
    throttle = Math.hypot(tx - f.x, tz - f.z) < 1.3 ? 0.4 : 0.91;
  } else if (f.intent === flank) {
    const sweep = clamp((dist - 3.4) * 0.48, 0, 3.3) * (trait === 'adaptive' ? m.adapt : 1);
    tx -= nz * sweep * m.side;
    tz += nx * sweep * m.side;
  } else if (trait === 'heavy' && dist > 4.5 && !direct) throttle = 0.88;
  if (
    trait === 'vault' &&
    dist < 4.5 &&
    between < -0.5 &&
    !f.airborne &&
    !f.stun &&
    m.wakeUntil < w.time &&
    !direct
  ) {
    f.vy = 5.3;
    f.airborne = 0.25;
    m.wakeUntil = w.time + 4.8;
    w.events.emit('vault', f.id, enemy.id, f.x, f.z, 1, 'VAULT');
  }
  // Brake into a tight turn before momentum carries us past an approaching
  // rival. Keep the outer fighter cutting across the inside fighter's path.
  if (!intercept && !direct && !p.launching && (f.intent === attack || f.intent === pursue)) {
    const lateral = Math.abs(f.vx * nz - f.vz * nx);
    if (lateral * lateral > 12 * dist * f.grip) {
      throttle = 0.3;
      tx -= f.vx * 0.18;
      tz -= f.vz * 0.18;
    }
  }
  // A pilot holding neutral needs more room to turn than a committed dash.
  // Brake across a missed pass and line the nose up before accelerating again.
  if (human && !direct && !p.launching && elapsed > 1.9 && (f.intent === attack || f.intent === pursue)) {
    const lateral = f.vx * nz - f.vz * nx;
    if (lateral * lateral > 4 * dist * f.grip) {
      tx -= lateral * nz * 0.25;
      tz += lateral * nx * 0.25;
      throttle = 0.15;
    }
  }
  m.desiredYaw = Math.atan2(tx - f.x, tz - f.z);
  // A rookie hesitates on approach but still exploits exposed flanks.
  // Limit only its requested throttle, leaving grip and impulses untouched.
  m.drive =
    rookie && f.intent !== escape && !p.launching
      ? throttle * (enemyWeak || f.intent === pursue ? 0.92 : 0.68)
      : throttle;
  return dist;
}

export function liningUp(f: GearState) {
  return (
    mechanics(f).pilot.launching || f.intent === breakAway || f.intent === feint || f.intent === escape
  );
}
