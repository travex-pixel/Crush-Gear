// TP is our interpretation of the command gauge in the supplied play sheets.
// It belongs to the motor, not the UI. Both pilots get the same budget.
import type { Command, GearState, World } from '../types.ts';
import { mechanics, target } from './state.ts';

export const TP_MAX = 3;
export const TP_SECONDS = 2.1;
export const COMMIT = 0.44;

export function cost(f: GearState, key: Command) {
  if (key === 'signature') return 0;
  if (key === 'surge') return f.inverted || f.rim || f.clash ? 0 : 2;
  return 1;
}

export function waitFor(w: World, f: GearState, key: Command): number {
  const fee = cost(f, key);
  if (!fee) return 0;
  const m = mechanics(f);
  // An actual sidestep earns a follow-up window. Charging blindly doesn't.
  const chain = key === 'dash' && m.returnUntil > w.time && !f.cooldown;
  if (chain) return 0;
  const cooldown = key === 'dash' ? f.cooldown : key === 'surge' ? m.snapCooldown : 0;
  return Math.max(
    0,
    cooldown,
    m.blockUntil - w.time,
    key === 'spin' && f.telegraph ? 0 : m.committedUntil - w.time,
    (fee - m.tp) * TP_SECONDS,
  );
}

export function spend(w: World, f: GearState, key: Command) {
  const m = mechanics(f);
  if (key === 'dash' && m.returnRam > w.time) return;
  m.tp = Math.max(0, m.tp - cost(f, key));
  if (m.tp < 1) {
    const rival = target(w, f);
    const response =
      rival &&
      (key === 'dash'
        ? rival.opening || rival.phase === 'RECOVERY'
        : rival.telegraph ||
          rival.phase === 'APEX' ||
          rival.phase === 'CALLOUT' ||
          w.time - f.lastHit < 0.75);
    if (!response) {
      m.overrun = Math.min(0.95, (1 - m.tp) * TP_SECONDS);
      f.opening = Math.max(f.opening, m.overrun);
    }
  }
  m.committedUntil = w.time + COMMIT;
}

export function recharge(f: GearState, dt: number) {
  const m = mechanics(f);
  if (m.overrun > 0) {
    m.overrun = Math.max(0, m.overrun - dt);
  }
  if (m.tp < TP_MAX && !f.phase && !f.clash) m.tp = Math.min(TP_MAX, m.tp + dt / TP_SECONDS);
}

export function rewardRead(f: GearState) {
  const m = mechanics(f);
  m.tp = Math.min(TP_MAX, m.tp + 1);
}
