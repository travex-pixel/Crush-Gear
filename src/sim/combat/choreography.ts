import type { GearState } from '../types.ts';
import { clamp } from '../physics/math.ts';

// Clock and cue sheet shared with presentation. The sampled stills establish
// the order of the motifs, not canonical move ownership or frame timing.
// All timings below are game tuning in seconds. Durations bound a phase:
// contact can advance STRIKE to HITSTOP early, and a miss skips the freeze.
const sword = {
  gear: 'phoenix',
  move: 'Shining Sword Breaker',
  reference: 'B 0:12–0:45, 6:32–7:10',
  mechanism: 'trident',
  path: 'dive',
  spirit: 'sword / wings / gold bird',
  camera: ['weapon', 'low blade', 'wings', 'chase', 'contact', 'fall'],
  sound: ['rev', 'call', 'feathers', 'slash', 'impact', 'fall'],
  WINDUP: 0.48,
  CALLOUT: 0.55,
  APEX: 1.24,
  STRIKE: 0.55,
  HITSTOP: 0.2,
  RECOVERY: 0.65,
  speed: 21,
  contactArc: 0.52,
  height: 1.38,
  lockLead: 0.3,
} as const;
const dragon = {
  gear: 'gaiki',
  move: 'King of the Dragon Fighters',
  reference: 'B 2:33–3:20',
  mechanism: 'wedge rollers',
  path: 'coil',
  spirit: 'ice dragon / vortex / gold seal / beam',
  camera: ['weapon', 'low sweep', 'overhead', 'release', 'lift', 'fall'],
  sound: ['rev', 'call', 'vortex', 'release', 'impact', 'fall'],
  WINDUP: 0.48,
  CALLOUT: 0.55,
  APEX: 1.55,
  STRIKE: 0.55,
  HITSTOP: 0.2,
  RECOVERY: 0.65,
  speed: 16,
  contactArc: 0.2,
  height: 1.45,
  lockLead: 0.26,
} as const;
export const choreography = [
  sword,
  dragon,
  { ...dragon, move: 'Multi-Dragon', path: 'sweep', speed: 15 },
] as const;
export function cue(f: GearState) {
  if (f.gear.id === sword.gear && f.signature === sword.move) return sword;
  if (f.gear.id === dragon.gear) {
    if (f.signature === dragon.move) return dragon;
    if (f.signature === choreography[2].move) return choreography[2];
  }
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
  const timing = cue(f);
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
