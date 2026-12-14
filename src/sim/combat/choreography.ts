import type { GearState } from '../types.ts';
import { clamp } from '../physics/math.ts';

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
type Phase = 'WINDUP' | 'CALLOUT' | 'APEX' | 'STRIKE' | 'HITSTOP' | 'RECOVERY';
type Cues = readonly [string, string, string, string, string, string];
export interface SignatureDefinition extends Record<Phase, number> {
  gear: string;
  move: string;
  pattern: Pattern;
  reference: string;
  mechanism: string;
  path: string;
  spirit: string;
  camera: Cues;
  sound: Cues;
  speed: number;
  contactArc: number; // minimum cosine of the angle from the attacker's heading
  height: number;
  lockLead: number; // final seconds of APEX committed to one line
  hits: number;
  battery: number;
  wear: number;
  counterplay: string;
  cancel: string;
}

// Stills establish motif order only. B indicates the supplied PS1 contact
// sheets, "brief" indicates user-provided episode notes. They do not establish
// exact timings, move ownership, or model identities. All timings here are
// gameplay tuning. A hit ends STRIKE early, a miss skips the freeze.
const sword: SignatureDefinition = {
  gear: 'phoenix',
  move: 'Shining Sword Breaker',
  pattern: 'dive',
  reference: 'B 0:12–0:45, 6:32–7:10',
  mechanism: 'trident',
  path: 'dive',
  spirit: 'sword / wings / gold bird',
  camera: ['weapon', 'low blade', 'wings', 'chase', 'contact', 'fall'],
  sound: ['rev', 'call', 'feathers', 'slash', 'impact', 'fall'],
  WINDUP: 0.48,
  CALLOUT: 0.55,
  APEX: 1.4,
  STRIKE: 0.55,
  HITSTOP: 0.2,
  RECOVERY: 0.65,
  speed: 21,
  contactArc: 0.52,
  height: 1.38,
  lockLead: 0.3,
  hits: 1,
  battery: 22,
  wear: 18,
  counterplay: 'Dodge after takeoff or brace to absorb lift',
  cancel: 'KO, loss of target or aerial clash',
};
const dragon: SignatureDefinition = {
  ...sword,
  gear: 'gaiki',
  move: 'King of the Dragon Fighters',
  pattern: 'dragon',
  reference: 'B 2:33–3:20',
  mechanism: 'wedge rollers',
  path: 'coil',
  spirit: 'ice dragon / vortex / gold seal / beam',
  camera: ['weapon', 'low sweep', 'overhead', 'release', 'lift', 'fall'],
  sound: ['rev', 'call', 'vortex', 'release', 'impact', 'fall'],
  APEX: 1.55,
  speed: 16,
  contactArc: 0.2,
  height: 1.45,
  lockLead: 0.26,
  counterplay: 'Cut inside the coil or brace to keep wheels down',
};
function move(
  gear: string,
  move: string,
  pattern: Pattern,
  mechanism: string,
  spirit: string,
  speed: number,
  apex: number,
  options: Partial<SignatureDefinition>,
): SignatureDefinition {
  const path = options.path ?? pattern;
  return {
    gear,
    move,
    pattern,
    mechanism,
    spirit,
    speed,
    path,
    reference: 'Game interpretation',
    WINDUP: 0.27,
    CALLOUT: 0.55,
    APEX: apex,
    STRIKE: 0.5,
    HITSTOP: 0.2,
    RECOVERY: 0.48,
    height: 1.05,
    lockLead: 0.26,
    contactArc: 0.35,
    hits: 1,
    battery: 22,
    wear: 18,
    camera: ['weapon', 'profile', path, 'chase', 'contact', 'fall'],
    sound: ['rev', 'call', mechanism, pattern, 'impact', 'fall'],
    cancel: sword.cancel,
    counterplay: 'Sidestep after line lock or brace with Spin',
    ...options,
  };
}
const hammer = move('bull', 'Grand Slam Hammer', 'quake', 'horn drop', 'ground fissures', 14, 0.67, {
  battery: 28,
  wear: 22,
  RECOVERY: 0.7,
  height: 1.25,
  lockLead: 0.36,
  counterplay: 'Dodge on ascent, punish the landing',
});
const flash = move('mirage', 'Lightning Flash', 'flash', 'drill', 'electric afterimages', 22, 0.46, {
  reference: 'B 9:20–9:45 (electric motif only)',
  battery: 18,
  contactArc: 0.52,
  STRIKE: 0.42,
  lockLead: 0.19,
});
const gale = move(
  'bullet',
  'Great Hurricane Crush',
  'gale',
  'quake horn',
  'crosswind funnel',
  16,
  0.65,
  {
    reference: 'B 0:50–1:20 (wind motif only)',
    contactArc: 0.2,
    RECOVERY: 0.62,
    counterplay: 'Stay outside the spiral and cut across the rush',
  },
);
export const choreography: readonly SignatureDefinition[] = [
  sword,
  dragon,
  {
    ...dragon,
    move: 'Multi-Dragon',
    pattern: 'multi',
    path: 'sweep',
    speed: 15,
    hits: 3,
    reference: 'Brief Ep 67–68',
    spirit: 'three-headed spiral',
    APEX: 1.36,
    STRIKE: 0.72,
    contactArc: -0.15,
    counterplay: 'Slip inside before the first sweep',
  },
  {
    ...sword,
    gear: 'eagle',
    mechanism: 'beak sword',
    spirit: 'sky blade / blue wings',
    speed: 19,
    APEX: 1.06,
    height: 1.15,
  },
  {
    ...sword,
    gear: 'black',
    mechanism: 'beak sword',
    spirit: 'pale bird / rose blade',
    speed: 20,
    APEX: 1.17,
    lockLead: 0.23,
    reference: 'Brief Ep 63–64, B 3:55–4:35 (colour motif only)',
  },
  move('phoenix', 'Shining Crusher', 'counter', 'trident recoil', 'kinetic shock rings', 17, 0.43, {
    reference: 'Brief Ep 67–68',
    counterplay: 'Brake or veer away to deny the return of momentum',
    lockLead: 0.18,
    contactArc: 0.5,
  }),
  move('bull', 'Hurricane Crush', 'plow', 'horn thrust', 'wind tunnel', 17, 0.55, {
    reference: 'B 0:50–1:20 (wind motif only)',
    STRIKE: 0.6,
    RECOVERY: 0.7,
    wear: 22,
    contactArc: 0.26,
  }),
  hammer,
  gale,
  { ...hammer, gear: 'bullet', mechanism: 'quake horn drop', APEX: 0.58, speed: 15 },
  move('spartan', 'Fire Spinner', 'saw', 'spin saw', 'fire rings', 14, 0.5, {
    reference: 'B 1:25–1:55',
    contactArc: -0.3,
    hits: 3,
    STRIKE: 0.65,
  }),
  move('phalanx', 'Burning Inferno', 'inferno', 'twin saws', 'twin flame columns', 15, 0.69, {
    reference: 'B 1:25–1:55 (fire motif only)',
    contactArc: -0.5,
    hits: 3,
    STRIKE: 0.74,
    battery: 28,
  }),
  flash,
  move('mirage', 'Spinning Tornado', 'tornado', 'drill spin', 'spiral vortex', 15, 0.64, {
    reference: 'B 2:00–2:20',
    contactArc: 0.12,
  }),
  move('phantom', 'Booster Tornado', 'booster', 'rear booster', 'twin jets / corkscrew', 23, 0.5, {
    contactArc: 0.53,
    STRIKE: 0.4,
    RECOVERY: 0.61,
  }),
  { ...flash, gear: 'phantom', mechanism: 'boosted drill', speed: 23, APEX: 0.4 },
  move('gougetsu', 'Kougessen', 'crescent', 'tenshougeki', 'locked vector grid', 18, 0.49, {
    lockLead: 0.49,
    counterplay: 'Break the locked lane as soon as the grid forms',
  }),
  move('tigeraid', 'Fighting Tiger Killer Paw', 'paw', 'claw hook', 'three claw rakes', 17, 0.56, {
    height: 1.32,
    contactArc: 0.14,
  }),
  move('mach', 'Slipstream Pit-Maneuver', 'pit', 'draft wedge', 'Mach cones', 19, 0.53, {
    reference: 'Brief Ep 26',
    wear: 15,
    battery: 18,
    contactArc: 0.18,
    counterplay: 'Turn into the wedge to avoid exposing the rear axle',
  }),
  {
    ...gale,
    gear: 'black',
    mechanism: 'blade sweep',
    spirit: 'blue awakening',
    reference: 'Game interpretation',
    speed: 18,
    APEX: 0.54,
  },
  move('jiraiya', 'Misty Strike', 'mist', 'single saw', 'vanishing mist', 16, 0.47, {
    wear: 15,
    cancel: 'Wind dispels active cloak, KO, loss of target or aerial clash',
    counterplay: 'Use a wind signature to clear the mist',
  }),
  move('fenrer', 'Heaven Upper', 'upper', 'vibration shield', 'updraft', 14, 0.59, {
    height: 1.22,
    contactArc: 0.22,
    counterplay: 'Brace against the shield lift',
  }),
  // Circuit guests reuse tested approach and impact behaviours. These are
  // adaptations of sampled motifs, with source confidence in ROSTER.md.
  {
    ...sword,
    gear: 'yuuya',
    reference: 'B 6:30–7:10 (alternate sword sequence)',
    mechanism: 'beak sword',
    spirit: 'gold eagle / blue slipstream',
    speed: 22,
    APEX: 1.18,
    lockLead: 0.36,
    contactArc: 0.61,
    RECOVERY: 0.72,
    counterplay: 'Dodge as the wings spread, then punish the long landing',
  },
  move('suzaku', 'Dead Attack', 'saw', 'twin blade', 'crossed fire trails', 15, 0.53, {
    reference: 'B 5:25–5:55',
    hits: 3,
    contactArc: -0.16,
    STRIKE: 0.66,
    RECOVERY: 0.6,
    battery: 25,
    counterplay: 'Leave the sweep before the blades start crossing',
  }),
  move('tentacle', 'Eightfold Tide', 'tornado', 'octo whip', 'green current', 14, 0.71, {
    reference: 'B 6:00–6:25 (colour motif only)',
    contactArc: 0.04,
    lockLead: 0.31,
    battery: 19,
    wear: 16,
    counterplay: 'Stay outside the pull and attack after the lash',
  }),
  move('stag', 'Super Straight Dash', 'upper', 'crusher lift', 'rising comet', 23, 0.45, {
    reference: 'B 7:15–7:40',
    lockLead: 0.3,
    STRIKE: 0.4,
    RECOVERY: 0.64,
    contactArc: 0.68,
    counterplay: 'Sidestep the long straight run or Spin against the lift',
  }),
  move('griffon', 'Griffon Fang', 'paw', 'crusher hook', 'claw streak', 20, 0.48, {
    reference: 'B 7:45–8:15',
    height: 1.28,
    contactArc: 0.29,
    lockLead: 0.2,
    counterplay: 'Keep your flank clear of the rail',
  }),
  move('zebra', 'Beauty Crush', 'quake', 'cutter vault', 'orange arc', 18, 0.52, {
    reference: 'B 8:20–8:45',
    contactArc: 0.46,
    height: 1.27,
    battery: 19,
    wear: 16,
    counterplay: 'Brace under the vault to stay grounded',
  }),
  move('tiger', 'Beauty Break', 'gale', 'cutter sweep', 'expanding spiral', 18, 0.64, {
    reference: 'B 8:50–9:15',
    contactArc: 0.06,
    battery: 20,
    wear: 16,
    STRIKE: 0.56,
    counterplay: 'Exit the spiral before the forward rush',
  }),
  move('aero', 'Spin Trick Screw', 'flash', 'blade feint', 'forked lightning', 18, 0.57, {
    reference: 'B 9:20–9:45',
    lockLead: 0.21,
    contactArc: 0.2,
    hits: 2,
    STRIKE: 0.6,
    counterplay: 'Wait through the feint, then cut across its return',
  }),
  move('shoukou', 'Crimson Uplift', 'upper', 'blade lift', 'updraft', 16, 0.62, {
    reference: 'B 9:50–10:20 (knock-up motif)',
    contactArc: 0.31,
    lockLead: 0.34,
    battery: 25,
    wear: 20,
    RECOVERY: 0.69,
    counterplay: 'Spin to absorb the lift and attack during recovery',
  }),
  move('breakburn', 'Big Viper Attack', 'crescent', 'blade rake', 'angled seal', 17, 0.63, {
    reference: 'B 10:25–10:50',
    lockLead: 0.42,
    contactArc: 0.16,
    RECOVERY: 0.58,
    counterplay: 'Break the lane as the seal takes shape',
  }),
  move('kaiser', 'Turbo Inferno', 'inferno', 'blade spin', 'twin fire spirals', 16, 0.59, {
    reference: 'B 10:55–11:25',
    contactArc: -0.18,
    hits: 3,
    STRIKE: 0.72,
    RECOVERY: 0.71,
    battery: 28,
    wear: 22,
    counterplay: 'Retreat from the first pass and exploit the cooldown',
  }),
  move('blitz', 'Meteor Beak', 'booster', 'beak thrust', 'white comet', 24, 0.43, {
    reference: 'B 3:25–3:50 (luminous rush motif)',
    contactArc: 0.64,
    lockLead: 0.36,
    STRIKE: 0.36,
    RECOVERY: 0.69,
    counterplay: 'Move across the lane to expose the rear wheels',
  }),
];
// Never infer an active move from the garage choice. Replay snapshots retain
// the actual name, even when the player has since switched variants.
const byGear = new Map<string, Map<string, SignatureDefinition>>();
for (const def of choreography) {
  let moves = byGear.get(def.gear);
  if (!moves) byGear.set(def.gear, (moves = new Map()));
  moves.set(def.move, def);
}
export function selectedDefinition(f: GearState) {
  return byGear.get(f.gear.id)?.get(f.gear.moves[f.moveIndex] || f.gear.moves[0]);
}
export function signatureDefinition(f: GearState) {
  return byGear.get(f.gear.id)?.get(f.signature);
}
// Only these productions have the dedicated championship camera and score.
export function cue(f: GearState) {
  const def = signatureDefinition(f);
  if (def === sword || def?.gear === 'gaiki') return def;
}
export const SHOWDOWN_SECONDS = 3.2;
export const CLASH_WINDOW = 0.85;
export const DODGE_WINDOW = 0.4;
export const showdownProgress = (f: GearState) =>
  f.clash > 0 && f.phase === 'APEX' ? clamp(1 - f.clash / SHOWDOWN_SECONDS, 0, 1) : -1;
export const onBeat = (f: GearState) => {
  const beat = showdownProgress(f);
  return beat >= 0.43 && beat <= 0.61;
};
export function phaseProgress(f: GearState) {
  if (!f.phase) return 0;
  if (f.clash > 0) return Math.max(0, showdownProgress(f));
  const timing = signatureDefinition(f);
  const duration =
    timing?.[f.phase as 'WINDUP' | 'CALLOUT' | 'APEX' | 'STRIKE' | 'HITSTOP' | 'RECOVERY'];
  const fallback =
    f.phase === 'WINDUP'
      ? 0.24
      : f.phase === 'CALLOUT'
        ? 0.55
        : f.phase === 'HITSTOP'
          ? 0.2
          : f.phase === 'RECOVERY'
            ? 0.4
            : 0.42;
  return clamp(1 - f.phaseTime / (duration || fallback), 0, 1);
}
// Stable phase landmarks for rendering. A short strike jumps to impact on
// actual contact. Reading only recorded pose fields also supports replays.
export function signatureProgress(f: GearState) {
  if (f.clash > 0) return Math.max(0, showdownProgress(f));
  const t = phaseProgress(f);
  switch (f.phase) {
    case 'WINDUP':
      return t * 0.14;
    case 'CALLOUT':
      return 0.14 + t * 0.16;
    case 'APEX':
      return 0.3 + t * 0.38;
    case 'STRIKE':
      return 0.68 + t * 0.14;
    case 'HITSTOP':
      return 0.82 + t * 0.06;
    case 'RECOVERY':
      return 0.88 + t * 0.12;
    default:
      return 0;
  }
}
