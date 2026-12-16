import { gears } from '../data/gears.ts';
import { arenas } from '../data/arenas.ts';
import { EventBus } from '../events.ts';
import type { World, GearState } from '../types.ts';

export function createWorld(ids: number[], arenaIndex = 0, seed = 1): World {
  // The head-to-head rivalry runs its longer championship rules in either
  // order. Keep the shorter standard format for other pairings and royales.
  const championship =
    ids.length === 2 &&
    ids.some((i) => gears[i].id === 'phoenix') &&
    ids.some((i) => gears[i].id === 'gaiki');
  const fighters = ids.map((index, id): GearState => {
    const angle = Math.PI / 2 + (Math.PI * 2 * id) / ids.length;
    return {
      id,
      gear: gears[index],
      x: -Math.sin(angle) * 7,
      z: -Math.cos(angle) * 6,
      y: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: angle,
      spin: 0,
      spinYaw: 0,
      battery: 100,
      rpm: 0,
      damage: 0,
      crackSide: id % 2 ? -1 : 1,
      crackZ: 0.12,
      voltage: 3.2,
      bodyDamage: 0,
      wheelDamage: 0,
      weaponDamage: 0,
      spirit: 0,
      vt: 'BALANCED',
      wheel: 'NORMAL_BALANCED',
      launch: 'center',
      perfect: false,
      inverted: 0,
      rim: 0,
      saveUsed: false,
      telegraph: 0,
      opening: 0,
      echo: 0,
      championship,
      cooldown: 0,
      counter: 0,
      snap: 0,
      signature: '',
      phase: '',
      phaseTime: 0,
      moveIndex: 0,
      clash: 0,
      surgeHeld: false,
      ko: '',
      target: (id + 1) % ids.length,
      ai: true,
      tier: 2,
      timer: 0,
      aim: angle,
      intent: 0,
      stun: 0,
      lastHit: -100,
      draft: 0,
      airborne: 0,
      grip: 1,
    };
  });
  return {
    fighters,
    arena: arenas[arenaIndex],
    time: 0,
    round: 1,
    scale: 1,
    slow: 0,
    events: new EventBus(),
    random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    },
  };
}
