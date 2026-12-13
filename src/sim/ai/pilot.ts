import type { GearState, World, Command } from '../types.ts';
import { CLASH_WINDOW, DODGE_WINDOW, cue } from '../combat/choreography.ts';
import { mechanics, target } from '../combat/state.ts';
import { clamp } from '../physics/math.ts';
import { rimDistance } from '../physics/bowlSdf.ts';
type Dispatch = (w: World, f: GearState, c: Command) => boolean;

/** Plans run at 10 Hz; motors, impulses and tactical windows run at 60 Hz.
 * Pilots select approach points, not teleports or combat result overrides. */
export function plan(w: World, f: GearState, dt: number, dispatch: Dispatch) {
  const m = mechanics(f);
  m.brainTick -= dt;
  if (m.brainTick > 1e-7) return;
  m.brainTick += 0.1;
  const enemy = target(w, f);
  if (!enemy) {
    m.drive = 0.2;
    return;
  }
  f.target = enemy.id;
  const dx = enemy.x - f.x,
    dz = enemy.z - f.z,
    dist = Math.max(0.001, Math.hypot(dx, dz));
  const nx = dx / dist,
    nz = dz / dist,
    forwardX = Math.sin(enemy.yaw),
    forwardZ = Math.cos(enemy.yaw);
  const trait = f.gear.personality,
    tier = clamp(f.tier, 1, 4);
  const enemyWeak =
    enemy.inverted > 0 ||
    enemy.stun > 0.08 ||
    enemy.rim > 0 ||
    enemy.phase === 'RECOVERY' ||
    enemy.opening > 0;
  const rim = rimDistance(f.x + f.vx * 0.28, f.z + f.vz * 0.28);
  const between = nx * forwardX + nz * forwardZ;
  const lead = tier * 0.045 + (trait === 'striker' ? 0.07 : 0);
  let tx = enemy.x + enemy.vx * lead,
    tz = enemy.z + enemy.vz * lead;
  let throttle = 1;
  f.draft = Math.max(0, f.draft - 0.08);
  // Phoenix takes a wide line against the rollers, cuts the corner at the
  // last moment, then commits head-on when an opening has been earned.
  if (f.championship && trait === 'striker' && !enemyWeak && dist > 3.8 && between < -0.5) {
    const flank = Math.min(2.8, (dist - 3.8) * (0.44 + m.style * 0.32));
    tx -= nz * flank * m.side;
    tz += nx * flank * m.side;
  } else if (trait === 'flanker' || trait === 'stealth' || trait === 'spinner' || trait === 'vault') {
    const sweep = dist > 4 ? Math.min(3.8, dist * 0.32) : 0.32;
    tx -= nz * sweep * m.side;
    tz += nx * sweep * m.side;
  } else if (trait === 'heavy') {
    throttle = dist > 4.5 ? 0.88 : 1;
  } else if (trait === 'ambush' && !enemyWeak) {
    const opening = dist < 5.4 || enemy.telegraph > 0 || Math.sin(w.time * 1.4 + f.id) > 0.55;
    if (!opening) {
      tx = f.x * 0.17;
      tz = f.z * 0.17;
      throttle = Math.hypot(f.x, f.z) < 2 ? 0.1 : 0.85;
    }
  } else if (trait === 'adaptive') {
    // Observe the opponent's tactics, carrying the filtered preference into
    // subsequent rounds. Counter rams with lateral approaches and spinning VT.
    m.adapt = clamp(m.adapt * 0.985 + (enemy.vt === 'FRONT_DASH' ? 0.024 : -0.006), 0, 1);
    tx -= nz * m.adapt * 2 * m.side;
    tz += nx * m.adapt * 2 * m.side;
  } else if (trait === 'draft' && !enemyWeak && dist > 2.4) {
    tx -= forwardX * 2.0;
    tz -= forwardZ * 2.0;
    if (dist < 6.5 && between > 0.66 && Math.hypot(enemy.vx, enemy.vz) > 3)
      f.draft = Math.min(1, f.draft + 0.28);
    if (f.draft > 0.7) {
      tx += nz * 0.9 * m.side;
      tz -= nx * 0.9 * m.side;
    }
  }
  if (
    trait === 'vault' &&
    dist < 4.5 &&
    between < -0.5 &&
    f.airborne === 0 &&
    f.stun === 0 &&
    m.wakeUntil < w.time
  ) {
    f.vy = 5.3;
    f.airborne = 0.25;
    m.wakeUntil = w.time + 4.8;
    w.events.emit('vault', f.id, enemy.id, f.x, f.z, 1, 'VAULT');
  }
  // Motors slip sideways under a sustained bind. The faster machine breaks
  // contact first to build momentum for a second pass.
  const closeBind = dist < 3.0 && !enemyWeak && !f.phase && f.clash <= 0;
  m.brake = closeBind ? m.brake + 0.1 : Math.max(0, m.brake - 0.12);
  if (m.brake > (trait === 'heavy' ? 0.92 : 0.58) && m.evasion <= 0) {
    m.brake = 0;
    m.evasion = 0.72;
    m.side *= -1;
    f.vx -= nz * m.side * 1.6;
    f.vz += nx * m.side * 1.6;
  }
  if (m.evasion > 0) {
    m.evasion -= 0.1;
    tx = f.x - nz * m.side * 4 - nx * 1.8;
    tz = f.z + nx * m.side * 4 - nz * 1.8;
  }
  if (enemyWeak) {
    tx = enemy.x;
    tz = enemy.z;
    throttle = 1;
  }
  // Stop chasing in circles. After repeated fly-bys the heavier machine
  // plants itself across the racing line and the faster one cuts inside.
  if (w.time - m.lastImpact > 2.1 && !enemyWeak && !f.phase && m.evasion <= 0) {
    const anchor =
      f.gear.mass > enemy.gear.mass ||
      (f.gear.mass === enemy.gear.mass && m.style > mechanics(enemy).style);
    const ahead = anchor ? 0.075 : 0.18;
    tx = enemy.x + enemy.vx * ahead;
    tz = enemy.z + enemy.vz * ahead;
    if (anchor && dist < 6) throttle = 0.36;
  }
  if (mechanics(enemy).hidden > 0 && dist > 3.5) {
    const arc = w.time * 1.2 + f.id;
    tx = f.x * 0.65 + Math.cos(arc) * 3;
    tz = f.z * 0.65 + Math.sin(arc) * 3;
  }
  if (rim < 1.65 && !f.rim) {
    // Off-centre approach brings the motor out along the bank, preserving speed.
    tx = f.x * 0.32 - nz * m.side;
    tz = f.z * 0.32 + nx * m.side;
    throttle = 0.85;
  }
  m.desiredYaw = Math.atan2(tx - f.x, tz - f.z);
  if (f.snap > 0) m.desiredYaw = f.aim;
  if (f.phase === 'STRIKE') m.desiredYaw = m.heading;
  m.drive = throttle;
  if (!f.ai && !f.coach) return;
  // A single seeded reaction roll per decision controls errors. The four
  // tiers obey identical timing, resource and contact rules.
  const reads = w.random() < 0.12 + tier * 0.18;
  if (f.rim > 0 || f.inverted > 0 || f.clash > 0) {
    if (reads) dispatch(w, f, 'surge');
    return;
  }
  if (f.phase || f.stun > 0) return;
  if (enemy.telegraph > 0 && !enemy.phase && dist < 4.8 && m.nextReaction <= w.time) {
    m.nextReaction = w.time + 0.52;
    const ambush = f.championship && trait === 'ambush' && between < -0.74;
    if (reads && w.random() < (ambush ? 0.34 : 0.14) + tier * 0.12 && m.snapCooldown <= 0) {
      dispatch(w, f, 'surge');
      return;
    }
  }
  if (f.coach && !f.ai) {
    if ((rim < 1.4 || enemy.phase === 'STRIKE') && reads && m.snapCooldown <= 0)
      dispatch(w, f, 'surge');
    return;
  }
  // React once, early in the committed phase. Flankers favour the sidestep,
  // while heavy pilots would rather gamble on an aerial clash.
  if (
    enemy.phase === 'APEX' &&
    (!cue(enemy) || enemy.phaseTime <= DODGE_WINDOW) &&
    dist < 8 &&
    m.nextReaction <= w.time &&
    m.slipReady <= w.time
  ) {
    m.nextReaction = w.time + 0.65;
    const agile =
      (f.championship && trait === 'striker') ||
      trait === 'flanker' ||
      trait === 'stealth' ||
      trait === 'draft';
    if (reads && w.random() < (agile ? 0.72 : trait === 'heavy' ? 0.13 : 0.36)) {
      dispatch(w, f, 'spin');
      return;
    }
  }
  // Bank a charged finisher briefly when the rival can soon answer it.
  // Keep steering and trading blows in the meantime. An exposed opponent
  // or a nearly spent chassis is a reason to take the shot immediately.
  const duel = f.championship && f.spirit >= 100 && f.damage < 81 && f.battery > 26;
  const answering =
    duel && !!enemy.phase && w.time - mechanics(enemy).lastSignature <= CLASH_WINDOW + 1e-8;
  if (
    duel &&
    !m.reserveUntil &&
    enemy.spirit >= 65 &&
    enemy.spirit < 100 &&
    !enemy.phase &&
    enemy.battery > 25 &&
    enemy.damage < 79
  ) {
    m.reserveUntil = w.time + 1.25 + 0.9 * m.style;
  }
  const banking =
    duel &&
    m.reserveUntil > w.time &&
    enemy.spirit < 100 &&
    !enemy.phase &&
    f.damage < 73 &&
    enemy.damage < 80 &&
    !enemy.inverted &&
    !enemy.opening;
  if (
    !banking &&
    f.spirit >= 100 &&
    f.damage < 81 &&
    f.battery > 26 &&
    dist < (answering ? 11 : 8) &&
    reads &&
    !f.inverted &&
    m.wakeUntil < w.time
  ) {
    // The championship pilots can answer from farther out, but they must
    // still read the activation within the same contest window as a player.
    const challenge = f.championship
      ? answering
      : Math.abs(mechanics(enemy).lastSignature - w.time) < 0.9;
    const probability = enemyWeak
      ? 0.75
      : challenge
        ? f.championship
          ? 0.48
          : 0.12
        : 0.07 + tier * 0.013 + m.style * 0.08;
    if (w.random() < probability) {
      dispatch(w, f, 'signature');
      return;
    }
  }
  m.holdPlan -= 0.1;
  if (m.holdPlan > 0 && !(f.championship && enemy.opening > 0 && f.cooldown <= 0)) return;
  m.holdPlan = 0.6 + (4 - tier) * 0.18 + w.random() * 0.42;
  const defensive =
    enemy.telegraph > 0 ||
    (trait === 'spinner' && dist < 4.5) ||
    (trait === 'adaptive' && m.adapt > 0.55 && dist < 4.8) ||
    (trait === 'heavy' && dist < 2.8) ||
    (rim < 1.5 && tier > 1);
  if (defensive) dispatch(w, f, 'spin');
  else if (enemyWeak || dist < 8 || f.vt === 'BALANCED') dispatch(w, f, 'dash');
}
