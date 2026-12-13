import { challengeRemaining } from '../combat/challenge.ts';
import type { Gear, World } from '../types.ts';
import { gears } from '../data/gears.ts';
import { DODGE_WINDOW } from '../combat/choreography.ts';

// An experimental paired front + rear kit. Preserve chassis, motor, pilot,
// move ownership and stock objects. Reuse identities across rounds/replays.
const hybrids = new Map<Gear, Gear>();
export function canSwap(stock: Gear) {
  return stock.id === 'phoenix' || stock.id === 'gaiki';
}
export function customGear(stock: Gear, swap = false): Gear {
  if (!swap || !canSwap(stock)) return stock;
  const cached = hybrids.get(stock);
  if (cached) return cached;
  const heavy = stock.id === 'phoenix';
  const pair = gears.find((g) => g.id === (heavy ? 'gaiki' : 'phoenix'))!;
  const gear = {
    ...stock,
    weapon: pair.weapon,
    rear: pair.rear,
    power: stock.power * (heavy ? 1.09 : 0.91),
    speed: stock.speed * (heavy ? 0.91 : 1.09),
    mass: stock.mass + (heavy ? 0.13 : -0.13),
    turn: stock.turn * (heavy ? 0.94 : 1.06),
  };
  hybrids.set(stock, gear);
  return gear;
}

// Optional input assist changes only how fast both sides' fixed steps are
// presented. Never slow a replay, a spectator feed, or an existing hit-stop.
export function decisionRate(w: World) {
  const p = w.fighters[0];
  if (p.ai || p.ko || p.clash || p.rim || p.inverted || p.phase || w.scale !== 1) return 1;
  if (challengeRemaining(w, p)) return 0.66;
  if (p.stun) return 1;
  for (const o of w.fighters) {
    if (o === p || o.ko || o.clash) continue;
    const distance = (o.x - p.x) ** 2 + (o.z - p.z) ** 2;
    if (o.phase === 'APEX' && o.phaseTime <= DODGE_WINDOW && distance < 64) return 0.55;
    if (!o.phase && o.telegraph > 0 && distance < 31.36) return 0.62;
  }
  return 1;
}
