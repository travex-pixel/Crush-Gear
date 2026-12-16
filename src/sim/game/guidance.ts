import { waitFor } from '../combat/tactics.ts';
import type { Command, World } from '../types.ts';
import { canSidestep, surgeLabel } from '../combatResolver.ts';
import { challengeRemaining, signatureCanDuel } from '../combat/challenge.ts';
import { CLASH_WINDOW, DODGE_WINDOW, showdownProgress } from '../combat/choreography.ts';
import { rimDistance } from '../physics/bowlSdf.ts';
import { mechanics } from '../combat/state.ts';

export interface Suggestion {
  id: string;
  line: string;
  key: Command;
  seconds: number;
  duration: number;
  hold: boolean;
}

// Reused scratch per world. Consume immediately and store only the id across ticks.
const cache = new WeakMap<World, Suggestion>();
function offer(
  w: World,
  id: string,
  key: Command,
  line: string,
  seconds = 0,
  duration = 0,
  hold = false,
) {
  let cue = cache.get(w);
  if (!cue) {
    cue = { id, line, key, seconds, duration, hold };
    cache.set(w, cue);
  } else {
    cue.id = id;
    cue.line = line;
    cue.key = key;
    cue.seconds = seconds;
    cue.duration = duration;
    cue.hold = hold;
  }
  return cue;
}

/** One legal response, shared by the beginner HUD, its clock and headless tests.
 * Rescue takes precedence over offense. Never suggest a lethal or stalled cast. */
export function suggestion(w: World): Suggestion | undefined {
  const f = w.fighters[0];
  if (f.ai || f.ko || f.coach) return;
  const context = surgeLabel(f, w);
  const surge = !w.lesson || w.surgeReady;
  if (!surge && (f.rim || f.inverted || f.clash)) return;
  if (context === 'RIM SAVE!')
    return offer(w, 'hook', 'surge', 'Tap Surge to catch the rim!', f.rim, 0.45);
  if (context === 'RECOVER!')
    return offer(w, 'recover', 'surge', 'Hold Surge to flip back!', f.inverted, 5, true);
  if (context === 'CLASH!')
    return offer(
      w,
      showdownProgress(f) >= 0 ? 'beat' : 'lock',
      'surge',
      'Hold Surge to win the lock!',
      f.clash,
      mechanics(f).clashTime,
      true,
    );
  if (f.phase || f.rim || f.stun > 0.28 || f.airborne) return;
  const rival = w.fighters[f.target];
  if (!rival || rival.ko) return;
  const challenge = challengeRemaining(w, f);
  if (challenge)
    return offer(w, 'duel', 'signature', 'Tap Signature to duel!', challenge, CLASH_WINDOW);
  if (context === 'BLOCK!') {
    // An agile machine with a clear escape lane can gamble on the late dodge.
    // At the bank or with heavy running gear, plant the wheels early instead.
    if (
      f.gear.mass >= 1.15 ||
      rimDistance(f.x, f.z) < 2.2 ||
      mechanics(f).slipReady > w.time + rival.phaseTime
    )
      return offer(
        w,
        'block',
        'surge',
        'Surge to block the hit!',
        rival.phaseTime - DODGE_WINDOW,
        1.15,
      );
    return;
  }
  if (mechanics(f).blockUntil > w.time) return;
  if (f.counter > 0 || mechanics(f).evasion > 0) return;
  if (canSidestep(w, f, rival))
    return offer(
      w,
      'evade',
      'spin',
      'Tap Spin to dodge!',
      rival.phase ? rival.phaseTime : rival.telegraph,
      rival.phase ? DODGE_WINDOW : 0.32,
    );
  if (surge && context === 'COUNTER!')
    return offer(w, 'counter', 'surge', 'Tap Surge to counter!', rival.telegraph, 0.32);
  if (f.stun) return;
  if (
    !waitFor(w, f, 'spin') &&
    rival.telegraph &&
    !rival.phase &&
    rival.target === f.id &&
    f.vt !== 'REAR_SPIN'
  )
    return offer(w, 'guard', 'spin', 'Tap Spin to deflect!', rival.telegraph, 0.32);
  const dx = rival.x - f.x,
    dz = rival.z - f.z;
  const distance = Math.hypot(dx, dz);
  if (!w.lesson && signatureCanDuel(f) && distance < 7.5)
    return offer(w, 'finish', 'signature', 'Spirit full · Tap Signature!');
  if (waitFor(w, f, 'dash') > 0) return;
  const opening = Math.max(rival.opening, rival.phase === 'RECOVERY' ? rival.phaseTime : 0);
  if (opening && !f.cooldown)
    return offer(w, 'punish', 'dash', 'Rival exposed · Tap Dash!', opening, 0.65);
  // A clear flank during the opening is a chance to attack even if neither
  // gear has revealed a move yet. Never steer the player off the bank.
  if (
    w.time > 1 &&
    w.time < 8 &&
    !f.cooldown &&
    !rival.phase &&
    !rival.telegraph &&
    rival.vt !== 'REAR_SPIN' &&
    distance > 3 &&
    distance < 7.5 &&
    dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw) > distance * 0.58 &&
    dx * Math.sin(rival.yaw) + dz * Math.cos(rival.yaw) > -distance * 0.35 &&
    rimDistance(rival.x, rival.z) > 1.6
  )
    return offer(w, 'flank', 'dash', 'Side exposed · Tap Dash!');
}
