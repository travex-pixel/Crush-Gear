import type { EventKind } from '../events.ts';
import type { GearState, World } from '../types.ts';

export interface PilotIntent {
  until: number;
  orderUntil: number;
  exitX: number;
  exitZ: number;
  seenImpact: number;
  probeAfter: number;
  launching: boolean;
}

export interface MotorState {
  pilot: PilotIntent;
  desiredYaw: number;
  drive: number;
  thrust: number;
  steerBoost: number;
  side: number;
  brainTick: number;
  holdPlan: number;
  brake: number;
  ram: number;
  baitedUntil: number;
  evasion: number;
  dodgeTarget: number;
  returnUntil: number;
  returnRam: number;
  hitUntil: number;
  hazardUntil: number;
  lastSignature: number;
  reserveUntil: number;
  lastEcho: number;
  wakeUntil: number;
  clashEnemy: number;
  clashScore: number;
  clashTime: number;
  superClash: boolean;
  committedUntil: number;
  tp: number;
  overrun: number;
  blockTarget: number;
  blockUntil: number;
  tapLock: number;
  recoveryDrive: number;
  recoveryHeld: boolean;
  flipGuard: number;
  hidden: number;
  move: string;
  pattern: string;
  strikeDone: boolean;
  heading: number;
  goalX: number;
  goalZ: number;
  popups: number;
  adapt: number;
  round: number;
  initialVT: string;
  snapCooldown: number;
  startX: number;
  startZ: number;
  startY: number;
  beatHit: boolean;
  impulse: number;
  awakened: boolean;
  breachRisk: number;
  nextReaction: number;
  style: number;
  lastClash: number;
  lastImpact: number;
  braceUntil: number;
  slipReady: number;
}
const states = new WeakMap<GearState, MotorState>();
export function mechanics(f: GearState): MotorState {
  const state = states.get(f);
  if (!state) throw new Error('resetCombat must initialise gear mechanics before a round');
  return state;
}
export function resetMechanics(w: World, f: GearState) {
  const previous = states.get(f);
  f.intent = 0;
  const state: MotorState = {
    pilot: {
      until: 0,
      orderUntil: 0,
      exitX: 0,
      exitZ: 0,
      seenImpact: 0,
      probeAfter: 0,
      launching: false,
    },
    desiredYaw: f.yaw,
    drive: 1,
    thrust: 0,
    steerBoost: 0,
    side: w.random() < 0.5 ? -1 : 1,
    brainTick: 0,
    holdPlan: 0,
    brake: 0,
    ram: 0,
    baitedUntil: 0,
    evasion: 0,
    dodgeTarget: -1,
    returnUntil: 0,
    returnRam: 0,
    hitUntil: -99,
    hazardUntil: -99,
    lastSignature: -99,
    reserveUntil: 0,
    lastEcho: -99,
    wakeUntil: 0,
    clashEnemy: -1,
    clashScore: 0,
    clashTime: 0,
    superClash: false,
    committedUntil: 0,
    tp: 3,
    overrun: 0,
    blockTarget: -1,
    blockUntil: 0,
    tapLock: 0,
    recoveryDrive: 0,
    recoveryHeld: false,
    flipGuard: 0,
    hidden: 0,
    move: '',
    pattern: '',
    strikeDone: false,
    heading: f.yaw,
    goalX: 0,
    goalZ: 0,
    popups: 0,
    adapt: previous?.adapt || 0,
    round: w.round,
    initialVT: f.vt,
    snapCooldown: 0,
    startX: 0,
    startZ: 0,
    startY: 0,
    beatHit: false,
    impulse: 0,
    awakened: false,
    breachRisk: 0,
    nextReaction: 0,
    style: w.random(),
    lastClash: -99,
    lastImpact: 0,
    braceUntil: 0,
    slipReady: 0,
  };
  states.set(f, state);
  return state;
}
export function emit(
  w: World,
  type: EventKind,
  f: GearState,
  opponent?: GearState,
  value = 0,
  text = '',
) {
  w.events.emit(type, f.id, opponent?.id ?? -1, f.x, f.z, value, text);
}
export const ECHO_SECONDS = 0.82;
// A short spirit response to a confirmed contact, independent of charge,
// damage and pilot decisions. Record it on the pose so highlights agree.
export function earnEcho(
  w: World,
  f: GearState,
  other: GearState,
  text: 'COUNTER RAM' | 'HEAVY HIT' | 'LOCK BREAK',
  x = (f.x + other.x) * 0.5,
  z = (f.z + other.z) * 0.5,
) {
  if ((f.gear.id !== 'phoenix' && f.gear.id !== 'gaiki') || f.ko || f.inverted || f.rim || other.ko)
    return;
  const m = mechanics(f);
  if (w.time - m.lastEcho < 5.2) return;
  for (const o of w.fighters) {
    if (o.phase || o.clash || w.time - mechanics(o).lastEcho < 2.4) return;
  }
  f.echo = ECHO_SECONDS;
  m.lastEcho = w.time;
  w.events.emit('echo', f.id, other.id, x, z, f.echo, text);
}
export function slow(w: World, scale: number, seconds: number) {
  if (w.slow <= 0 || scale <= w.scale) {
    w.scale = scale;
    w.slow = Math.max(w.slow, seconds);
  }
}
export function target(w: World, f: GearState): GearState | undefined {
  let closest: GearState | undefined;
  let best = Infinity;
  for (const o of w.fighters) {
    if (o === f || o.ko) continue;
    const dist = (o.x - f.x) ** 2 + (o.z - f.z) ** 2;
    const score = dist * (o.id === f.target ? 0.86 : 1);
    if (score < best) {
      best = score;
      closest = o;
    }
  }
  return closest;
}
export function defeat(w: World, f: GearState, reason: string) {
  if (f.ko) return;
  f.ko = reason;
  f.echo = 0;
  f.rpm = 0;
  f.phase = '';
  f.clash = 0;
  f.telegraph = 0;
  f.vx *= 0.45;
  f.vz *= 0.45;
  emit(w, 'ko', f, undefined, 1, reason);
}

export const canRimSave = (f: GearState) =>
  f.gear.rear === 'REAR_WING_BLADE' || f.gear.rear === 'REAR_TIGER_TAIL';
