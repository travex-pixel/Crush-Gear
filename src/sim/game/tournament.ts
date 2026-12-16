import { canSwap } from './workshop.ts';
import { gears } from '../data/gears.ts';
import { arenas } from '../data/arenas.ts';
import type { Settings } from '../types.ts';

export const stages = [
  { name: 'Tobita Club Qualifiers', rival: 2, arena: 0 },
  { name: 'Regional Grand Prix Cups', rival: 8, arena: 1 },
  { name: 'Asia Cup Championship', rival: 10, arena: 3 },
  { name: 'World Cup Finals', rival: 14, arena: 4 },
];
export class Ladder {
  points = 0;
  get tier() {
    return Math.min(4, 1 + this.points / 10);
  }
  get stage() {
    return stages[this.tier - 1];
  }
  get champion() {
    return this.points === 40;
  }
  get rival() {
    return this.stage.rival;
  }
  restore(points: number) {
    if (Number.isInteger(points) && points >= 0 && points <= 40 && points % 10 === 0)
      this.points = points;
  }
  win() {
    this.restore(this.points + 10);
  }
}

export const defaults: Settings = {
  gear: 0,
  swap: false,
  paint: 0,
  motor: 'stock',
  frame: 'stock',
  decal: 'stock',
  rival: 8,
  mode: 'singles',
  arena: 0,
  tier: 2,
  launch: 'center',
  wheel: 'NORMAL_BALANCED',
  vt: 'BALANCED',
  speed: 1,
  move: 0,
};
export function validBuild(s: Settings) {
  return (
    s &&
    (s.motor === undefined || ['stock', 'torque', 'sprint'].includes(s.motor)) &&
    (s.frame === undefined || ['stock', 'light', 'heavy'].includes(s.frame)) &&
    (s.decal === undefined || ['stock', 'racing', 'bolt'].includes(s.decal)) &&
    Number.isInteger(s.gear) &&
    !!gears[s.gear] &&
    (s.paint === undefined || [0, 1, 2, 3].includes(s.paint)) &&
    (s.swap === undefined || s.swap === false || (s.swap === true && canSwap(gears[s.gear]))) &&
    Number.isInteger(s.rival) &&
    !!gears[s.rival] &&
    Number.isInteger(s.arena) &&
    !!arenas[s.arena] &&
    Number.isInteger(s.move) &&
    !!gears[s.gear].moves[s.move] &&
    [1, 2, 3, 4].includes(s.tier) &&
    [0.5, 1, 2].includes(s.speed) &&
    ['center', 'bank', 'tornado'].includes(s.launch) &&
    (s.launch !== 'tornado' || gears[s.gear].tornado) &&
    ['NORMAL_BALANCED', 'HIGH_SPEED_SPIKE', 'WIDE_GRIP'].includes(s.wheel) &&
    ['BALANCED', 'FRONT_DASH', 'REAR_SPIN'].includes(s.vt) &&
    ['singles', 'team', 'royale', 'spectator', 'coach', 'tournament'].includes(s.mode)
  );
}
export function roster(s: Settings, round: number) {
  const home = s.gear,
    away = s.rival;
  if (s.mode === 'team' && round > 1) {
    const club = [0, 2, 4, 6].filter((i) => gears[i].fighter !== gears[home].fighter);
    const rivals = [8, 9, 12, 10].filter((i) => i !== away);
    return [club[round - 2], rivals[round - 2]];
  }
  const ids = [home, away];
  if (s.mode === 'royale')
    for (const i of [10, 2, 11, 6]) if (ids.length < 4 && !ids.includes(i)) ids.push(i);
  return ids;
}
