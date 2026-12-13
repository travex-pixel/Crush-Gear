export interface Hit {
  kind?: OscillatorType | 'noise';
  pitch: number;
  end?: number;
  length: number;
  level: number;
  at?: number;
  attack?: number;
  pan?: number;
  band?: number;
  fm?: number;
  index?: number;
  score?: boolean;
  hold?: number;
}

// Each profile has a tuned pitch, interval contour in semitones and a physical
// attack family. Timing is driven by the actual signature phase events.
export interface Voice {
  base: number;
  arc: readonly number[];
  type: 'steel' | 'horn' | 'spin' | 'wind' | 'spark' | 'mist';
}
export const voices: Readonly<Record<string, Voice>> = {
  'Shining Sword Breaker': { base: 247, arc: [0, 7, 12, 19], type: 'steel' },
  'Shining Crusher': { base: 185, arc: [12, 7, 0, 19], type: 'spark' },
  'Hurricane Crush': { base: 93, arc: [0, 5, 7], type: 'horn' },
  'Great Hurricane Crush': { base: 110, arc: [0, 7, 14, 19], type: 'wind' },
  'Grand Slam Hammer': { base: 87, arc: [12, 7, 0], type: 'horn' },
  'Fire Spinner': { base: 147, arc: [0, 4, 7, 11], type: 'spin' },
  'Burning Inferno': { base: 130, arc: [0, 5, 10, 15], type: 'spin' },
  'Lightning Flash': { base: 330, arc: [0, 12, 7, 15], type: 'spark' },
  'Spinning Tornado': { base: 220, arc: [7, 0, 7, 12], type: 'wind' },
  'Booster Tornado': { base: 165, arc: [0, 7, 12, 17], type: 'wind' },
  'King of the Dragon Fighters': { base: 98, arc: [0, 3, 7, 14], type: 'horn' },
  'Multi-Dragon': { base: 110, arc: [0, 7, 0, 12], type: 'spin' },
  Kougessen: { base: 294, arc: [0, 5, 12], type: 'steel' },
  'Fighting Tiger Killer Paw': { base: 123, arc: [3, 10, 15], type: 'steel' },
  'Slipstream Pit-Maneuver': { base: 147, arc: [0, 7, 12], type: 'wind' },
  'Misty Strike': { base: 392, arc: [7, 3, 0], type: 'mist' },
  'Heaven Upper': { base: 98, arc: [0, 7, 19, 24], type: 'spark' },
};
// All patches are original. Pitch, FM and cutoffs are Hz. Delay, attack,
// hold and length are in seconds and pan is relative to the active gear.
export interface Layer extends Hit {
  delay?: number;
}
export const patches = {
  ignition: [
    { kind: 'noise', pitch: 3700, end: 660, length: 0.07, level: 0.19 },
    { delay: 0.04, pitch: 160, end: 58, length: 0.12, fm: 410, index: 360, level: 0.1 },
    {
      delay: 0.1,
      kind: 'triangle',
      pitch: 49,
      end: 211,
      length: 0.48,
      attack: 0.15,
      hold: 0.12,
      level: 0.065,
    },
  ],
  incoming: [
    { pitch: 370, end: 720, length: 0.078, level: 0.053 },
    { delay: 0.068, pitch: 738, end: 770, length: 0.115, level: 0.064 },
  ],
  whiff: [
    { kind: 'noise', pitch: 2100, end: 370, length: 0.21, band: 2.1, level: 0.18 },
    { kind: 'triangle', pitch: 260, end: 96, length: 0.23, level: 0.074 },
  ],
  swordDraw: [
    {
      kind: 'noise',
      pitch: 670,
      end: 5700,
      band: 3.1,
      attack: 0.082,
      hold: 0.06,
      length: 0.25,
      level: 0.135,
    },
    { delay: 0.045, pitch: 495, end: 988, length: 0.47, fm: 1250, index: 1230, level: 0.064 },
    { delay: 0.14, pitch: 1481, end: 1474, length: 0.67, level: 0.04, pan: -0.45 },
    { delay: 0.17, pitch: 1976, end: 1980, length: 0.55, level: 0.028, pan: 0.45 },
  ],
  wing: [
    {
      kind: 'noise',
      pitch: 195,
      end: 3300,
      length: 0.34,
      attack: 0.09,
      hold: 0.036,
      level: 0.26,
      pan: -0.6,
    },
    {
      delay: 0.055,
      kind: 'noise',
      pitch: 2900,
      end: 205,
      length: 0.38,
      attack: 0.07,
      hold: 0.036,
      level: 0.18,
      pan: 0.6,
    },
    { pitch: 124, end: 51, length: 0.31, level: 0.13 },
  ],
  bird: [
    {
      pitch: 494,
      end: 1480,
      fm: 55,
      index: 85,
      length: 0.37,
      attack: 0.043,
      hold: 0.12,
      level: 0.043,
      pan: -0.4,
    },
    {
      delay: 0.153,
      pitch: 1480,
      end: 740,
      length: 0.34,
      attack: 0.035,
      hold: 0.046,
      level: 0.041,
      pan: 0.43,
    },
    { delay: 0.24, pitch: 1976, end: 1175, length: 0.29, level: 0.023, pan: 0.65 },
  ],
  swordHit: [
    { kind: 'noise', pitch: 5600, end: 840, length: 0.22, level: 0.22 },
    { pitch: 122, end: 34, length: 0.38, level: 0.18 },
    {
      delay: 0.054,
      pitch: 988,
      end: 930,
      fm: 2710,
      index: 540,
      length: 0.72,
      level: 0.055,
      pan: -0.53,
    },
    { delay: 0.13, pitch: 1480, end: 1460, length: 0.65, level: 0.036, pan: 0.53 },
  ],
  dragon: [
    { pitch: 66, end: 119, length: 0.73, attack: 0.1, hold: 0.21, fm: 32, index: 164, level: 0.13 },
    {
      delay: 0.09,
      kind: 'sawtooth',
      pitch: 152,
      end: 73,
      fm: 40,
      index: 58,
      length: 0.75,
      attack: 0.12,
      hold: 0.12,
      level: 0.043,
    },
    {
      kind: 'noise',
      pitch: 191,
      end: 1560,
      length: 0.57,
      attack: 0.12,
      hold: 0.11,
      level: 0.21,
      band: 0.63,
    },
  ],
  vortex: [
    {
      kind: 'noise',
      pitch: 330,
      end: 2300,
      length: 0.37,
      attack: 0.08,
      hold: 0.065,
      level: 0.19,
      band: 5,
    },
    { pitch: 196, end: 784, fm: 122, index: 210, length: 0.31, attack: 0.056, level: 0.054 },
  ],
  seal: [
    { pitch: 147, end: 130, fm: 217, index: 372, length: 0.65, level: 0.11 },
    { delay: 0.053, pitch: 392, end: 387, length: 0.48, level: 0.056, pan: -0.5 },
    { delay: 0.108, pitch: 589, end: 602, length: 0.36, level: 0.042, pan: 0.5 },
  ],
  dragonHit: [
    { pitch: 174, end: 32, length: 0.56, level: 0.18 },
    {
      delay: 0.04,
      kind: 'noise',
      pitch: 1280,
      end: 115,
      length: 0.53,
      level: 0.34,
      band: 0.56,
      hold: 0.043,
    },
    { delay: 0.095, pitch: 60, end: 310, length: 0.49, level: 0.093, fm: 128, index: 380 },
  ],
  airLock: [
    { pitch: 210, end: 52, length: 0.44, level: 0.19 },
    {
      delay: 0.022,
      pitch: 511,
      end: 973,
      length: 0.35,
      level: 0.081,
      fm: 1120,
      index: 1350,
      pan: -0.56,
    },
    {
      delay: 0.072,
      pitch: 980,
      end: 491,
      length: 0.33,
      level: 0.066,
      fm: 1301,
      index: 1190,
      pan: 0.56,
    },
  ],
  airBreak: [
    { pitch: 101, end: 33, length: 0.61, level: 0.22 },
    {
      delay: 0.046,
      kind: 'noise',
      pitch: 1000,
      end: 143,
      length: 0.59,
      level: 0.32,
      band: 0.54,
      pan: -0.6,
    },
    {
      delay: 0.098,
      kind: 'noise',
      pitch: 2180,
      end: 117,
      length: 0.58,
      level: 0.26,
      band: 0.65,
      pan: 0.6,
    },
  ],
} satisfies Record<string, Layer[]>;
export type Cue = keyof typeof patches;

// Populate only with cleared, trimmed one-shots. Empty in this release.
export const replacements: Partial<Record<Cue, { url: string; level: number }>> = {};

// These keys are relative to the active APEX or super-standoff phase.
// No impact sounds are scheduled here. They need confirmed contact.
export type Marker = readonly [progress: number, cue: Cue, pan: number];
export const sword: readonly Marker[] = [
  [0, 'swordDraw', 0],
  [0.26, 'wing', -0.2],
  [0.48, 'bird', 0.12],
  [0.63, 'wing', 0.25],
];
export const dragon: readonly Marker[] = [
  [0, 'dragon', 0],
  [0.21, 'vortex', -0.7],
  [0.38, 'vortex', 0.67],
  [0.52, 'vortex', -0.25],
  [0.67, 'seal', 0],
];
