import { DT, type Session } from './sim/game/session.ts';
import { defaults } from './sim/game/tournament.ts';
import { defeat } from './sim/combat/state.ts';
import { startClash, updateSignature } from './sim/combat/signatures.ts';
import { updateVoltage } from './sim/combat/wear.ts';
import type { World } from './sim/types.ts';
import type { Actions } from './ui/actions.ts';

// These end cards come from two actual quick battles on the same seed. Keeping
// the whole simulation intact lets QA immediately play either winning replay.
function playRound(s: Session, engage: boolean) {
  for (let i = 0; i < 10000 && s.screen !== 'results'; i++) {
    if (engage && s.screen === 'launch' && s.remaining < 0.3) s.perfect();
    if (engage && s.screen === 'fight' && i % 12 === 0) {
      const [player, rival] = s.world.fighters;
      s.input('surge', false);
      s.input(
        player.clash || player.inverted || rival.telegraph
          ? 'surge'
          : player.spirit === 100
            ? 'signature'
            : rival.vt === 'FRONT_DASH'
              ? 'spin'
              : 'dash',
        true,
      );
    }
    s.advance(DT);
  }
}

/** Invoked once by the explicit QA route. True holds simulation time so the
 * selected instant can be inspected. Unknown names leave the game untouched. */
export function fixture(name: string, s: Session, a: Actions, sync: (w: World) => void): boolean {
  if (
    !['perfect', 'lock', 'signature', 'zenith', 'spectator', 'journey', 'victory', 'defeat'].includes(
      name,
    )
  )
    return false;
  s.seed = 1777;
  const spectator = name === 'spectator';
  const arena = name === 'lock' ? 1 : name === 'zenith' || spectator ? 4 : 0;
  s.configure({ ...defaults, arena });
  if (name === 'journey') return false;
  a.start(spectator ? 'spectator' : 'singles', !spectator, true);
  const w = s.world;
  sync(w);
  if (name === 'victory' || name === 'defeat') {
    playRound(s, name === 'victory');
    return false;
  }
  if (spectator) {
    // Go directly to the live broadcast. Speed controls and cameras stay live.
    for (let i = 0; i < 180 && s.screen === 'launch'; i++) s.advance(DT);
    return false;
  }
  if (name === 'perfect') {
    // Use the actual release window and the ordinary perfect-launch handler.
    for (let i = 0; i < 156; i++) s.advance(DT);
    s.perfect();
    return true;
  }

  // Targeted presentation fixtures. Skip the countdown events, which would
  // otherwise put a second, unrelated GO! overlay on top of the inspection.
  const [p, r] = w.fighters;
  s.screen = 'fight';
  s.remaining = 0;
  w.time = 8;
  s.clock = 90 - w.time;
  for (const f of w.fighters) {
    f.timer = w.time;
    f.rpm = 18400;
    f.spin = 5;
    f.spirit = 64;
  }
  if (name === 'lock') {
    p.x = -1.43;
    r.x = 1.43;
    startClash(w, p, r);
  } else if (name === 'signature') {
    p.x = -2.6;
    r.x = 2.6;
    p.spirit = 100;
    s.input('signature', true);
    for (let i = 0; i < 15; i++) updateSignature(w, p, DT);
  } else {
    Object.assign(p, { x: 10.1, z: 0.5, vx: 4 });
    Object.assign(r, { x: 13.1, z: 0, y: 2.25, vx: 13, vy: 4.8, airborne: 0.36 });
    w.events.emit('impact', 0, 1, r.x, r.z, 22, 'Shining Sword Breaker');
    defeat(w, r, 'ring-out');
    // Let the session detect the last survivor, issue win and enter finish.
    s.advance(DT);
  }
  for (const f of w.fighters) updateVoltage(f, 1);
  return true;
}
