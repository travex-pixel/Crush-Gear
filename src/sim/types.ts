export type Command = 'dash' | 'spin' | 'surge' | 'signature';
export type Launch = 'center' | 'bank' | 'tornado';
export type Wheel = 'NORMAL_BALANCED' | 'HIGH_SPEED_SPIKE' | 'WIDE_GRIP';
export type VT = 'FRONT_DASH' | 'REAR_SPIN' | 'BALANCED';
export type Mode = 'singles' | 'team' | 'royale' | 'spectator' | 'coach' | 'tournament';
export interface Gear {
  id: string;
  name: string;
  code: string;
  fighter: string;
  team: string;
  chassis: string;
  weapon: string;
  rear: string;
  moves: string[];
  spirit: string;
  color: number;
  accent: number;
  speed: number;
  mass: number;
  turn: number;
  power: number;
  personality: string;
  tornado: boolean;
}
export interface Arena {
  id: string;
  name: string;
  mural: string;
  block: boolean;
}
export interface GearState {
  id: number;
  gear: Gear;
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  vy: number;
  yaw: number;
  spin: number;
  spinYaw?: number;
  battery: number;
  rpm: number;
  damage: number;
  // First fracture in gear space. Snapshotted so highlights keep the same scar.
  crackSide: number;
  crackZ: number;
  voltage: number;
  bodyDamage: number;
  wheelDamage: number;
  weaponDamage: number;
  spirit: number;
  vt: VT;
  wheel: Wheel;
  launch: Launch;
  perfect: boolean;
  inverted: number;
  rim: number;
  saveUsed: boolean;
  telegraph: number;
  opening: number;
  echo: number;
  championship: boolean;
  cooldown: number;
  counter: number;
  snap: number;
  signature: string;
  phase: string;
  phaseTime: number;
  moveIndex: number;
  clash: number;
  surgeHeld: boolean;
  ko: string;
  target: number;
  coach?: boolean;
  ai: boolean;
  tier: number;
  timer: number;
  aim: number;
  intent: number;
  stun: number;
  lastHit: number;
  draft: number;
  airborne: number;
  grip: number;
}
export interface World {
  /** Rookie Quick Battle only. Lesson two opens Surge on first contact lock. */
  lesson?: 1 | 2;
  surgeReady?: boolean;
  fighters: GearState[];
  arena: Arena;
  time: number;
  round: number;
  scale: number;
  slow: number;
  events: import('./events.ts').EventBus;
  random: () => number;
}
export interface Settings {
  motor?: 'stock' | 'torque' | 'sprint';
  frame?: 'stock' | 'light' | 'heavy';
  decal?: 'stock' | 'racing' | 'bolt';
  paint?: number;
  swap?: boolean;
  mode: Mode;
  gear: number;
  rival: number;
  arena: number;
  tier: number;
  wheel: Wheel;
  vt: VT;
  launch: Launch;
  speed: number;
  move: number;
}
