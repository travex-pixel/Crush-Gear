import type { Mode } from '../sim/types.ts';

export const modes: Record<Mode, string> = {
  singles: 'Best of three',
  royale: 'Battle royale',
  coach: 'Coach',
  team: 'Club team',
  spectator: 'Spectator',
  tournament: 'Championship',
};
export const wheels = {
  NORMAL_BALANCED: 'Balanced',
  HIGH_SPEED_SPIKE: 'Speed spike',
  WIDE_GRIP: 'Wide grip',
};
export const biases = { BALANCED: 'Balanced', FRONT_DASH: 'Dash', REAR_SPIN: 'Spin' };
export const level = ['Rookie', 'Club', 'Champion', 'World class'];
export const countLabel = (n: number, noun: string) => n + ' ' + noun + (n === 1 ? '' : 's');
export const btn = (action: string, label: string, cls = 'metal') =>
  `<button class="${cls}" data-do="${action}">${label}</button>`;
export function choices<T extends string>(type: string, labels: Record<T, string>, chosen: T) {
  return (Object.keys(labels) as T[])
    .map((k) => `<button aria-pressed="${k === chosen}" data-do="${type}:${k}">${labels[k]}</button>`)
    .join('');
}
