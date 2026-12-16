import type { GearState, World, Command } from '../types.ts';
import { CLASH_WINDOW, DODGE_WINDOW, cue } from '../combat/choreography.ts';
import { mechanics, target } from '../combat/state.ts';
import { clamp } from '../physics/math.ts';
import { rimDistance } from '../physics/bowlSdf.ts';
import { liningUp, navigate } from './position.ts';
export { intentLabel, manualOrder } from './position.ts';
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
  const dist = navigate(w, f, enemy);
  if (!f.ai && !f.coach) return;
  const trait = f.gear.personality,
    tier = clamp(f.tier, 1, 4);
  const between =
    ((enemy.x - f.x) * Math.sin(enemy.yaw) + (enemy.z - f.z) * Math.cos(enemy.yaw)) / dist;
  const rim = rimDistance(f.x + f.vx * 0.28, f.z + f.vz * 0.28);
  const enemyWeak =
    enemy.inverted > 0 ||
    enemy.stun > 0.08 ||
    enemy.rim > 0 ||
    enemy.phase === 'RECOVERY' ||
    enemy.opening > 0;
  // A single seeded reaction roll per decision controls errors. The four
  // tiers obey identical timing, resource and contact rules.
  const reads = w.random() < (tier === 1 ? 0.19 : 0.12 + tier * 0.18);
  if (f.rim > 0 || f.inverted > 0 || f.clash > 0) {
    // More cautious rookies try to ride out a lock without a Surge.
    if (reads && (!f.clash || tier > 1 || m.style > 0.5)) dispatch(w, f, 'surge');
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
  // Anchors make a single read per approach rather than rolling again
  // on every planning tick. A failed read still leaves the late dodge.
  if (
    enemy.phase === 'APEX' &&
    enemy.target === f.id &&
    !enemy.clash &&
    !f.airborne &&
    enemy.phaseTime > DODGE_WINDOW &&
    (trait === 'heavy' || trait === 'ambush' || rim < 1.5) &&
    m.tp >= 2 &&
    m.nextReaction <= w.time &&
    f.spirit < 100
  ) {
    m.nextReaction = w.time + enemy.phaseTime - DODGE_WINDOW;
    if (reads && dispatch(w, f, 'surge')) {
      m.nextReaction = m.blockUntil;
      return;
    }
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
  const duel = !w.lesson && f.championship && f.spirit >= 100 && f.damage < 81 && f.battery > 26;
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
    m.reserveUntil = w.time + 2 + m.style;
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
    !w.lesson && !banking &&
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
          ? 0.66
          : 0.12
        : 0.07 + tier * 0.013 + m.style * 0.08;
    if (w.random() < probability) {
      dispatch(w, f, 'signature');
      return;
    }
  }
  m.holdPlan -= 0.1;
  // Keep one point for a reversal unless this is an opening or an emergency.
  if (m.tp < 2 && !enemyWeak && !enemy.telegraph && rim > 1.5) return;
  // Rookie Gaiki commits its rollers on the way in. Give the player a
  // readable crossing and a real flank to take if the motor charge misses.
  if (
    tier === 1 &&
    m.style < 0.5 &&
    !enemy.ai &&
    f.championship &&
    trait === 'ambush' &&
    w.time < 2.3 &&
    f.vt === 'BALANCED' &&
    !enemy.telegraph
  ) {
    if (dist <= 6.9 && dist > 3.8 && !enemyWeak) {
      dispatch(w, f, 'dash');
      m.holdPlan = 1.2;
    }
    return;
  }
  // Guard the initial crossing with rollers. A forward ram is a follow-up,
  // leaving a visible window to go around the guard instead of locking noses.
  if (w.time < 2.3 && trait === 'ambush' && f.vt === 'BALANCED' && dist < 11.5) {
    dispatch(w, f, 'spin');
    m.holdPlan = 2.45 - w.time;
    return;
  }
  if (liningUp(f)) return;
  if (m.holdPlan > 0 && !(f.championship && enemy.opening > 0 && f.cooldown <= 0)) return;
  m.holdPlan = 0.6 + (4 - tier) * 0.18 + w.random() * 0.42;
  const defensive =
    (tier === 1 && dist < 4.8 && !enemyWeak) ||
    enemy.telegraph > 0 ||
    (trait === 'spinner' && dist < 4.5) ||
    (trait === 'adaptive' && m.adapt > 0.55 && dist < 4.8) ||
    (trait === 'heavy' && dist < 2.8) ||
    (rim < 1.5 && tier > 1);
  if (defensive) dispatch(w, f, 'spin');
  else if (enemyWeak || dist < 8 || f.vt === 'BALANCED') dispatch(w, f, 'dash');
}

// Offset only the agile centre release. The pilot aims through an outer
// lane on its way to centre and the anchor meets it on the inside.
export function launchHeading(f: GearState, w: World) {
  const o = target(w, f);
  if (!o || f.launch !== 'center' || f.gear.mass >= o.gear.mass) return 0;
  const { side, style } = mechanics(f);
  return -side * (0.32 + 0.25 * style);
}
