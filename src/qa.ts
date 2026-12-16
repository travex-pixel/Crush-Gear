import { suggestion } from './sim/game/guidance.ts';
import { DT, type Session } from './sim/game/session.ts';
import { defaults } from './sim/game/tournament.ts';
import { defeat } from './sim/combat/state.ts';
import { drive } from './sim/physics/drive.ts';
import { beginSignature, startClash, updateSignature } from './sim/combat/signatures.ts';
import { updateVoltage } from './sim/combat/wear.ts';
import type { World } from './sim/types.ts';
import type { Actions } from './ui/actions.ts';

// These end cards come from two actual quick battles on the same seed. Keeping
// the whole simulation intact lets QA immediately play either winning replay.
function playRound(s: Session, engage: boolean) {
  for (let i = 0; i < 10000 && s.screen !== 'results'; i++) {
    if (engage && s.screen === 'launch' && s.remaining < 0.3) s.perfect();
    if (engage && s.screen === 'fight' && i % 12 === 0) {
      // Take the actual offered action, leaving the pilot alone between plays.
      const action = suggestion(s.world);
      s.input('surge', false);
      if (action) s.input(action.key, true);
    }
    s.advance(DT);
  }
}

/** Invoked once by the explicit QA route. True holds simulation time so the
 * selected instant can be inspected. Unknown names leave the game untouched. */
export function fixture(name: string, s: Session, a: Actions, sync: (w: World) => void): boolean {
  if (
    ![
      'perfect',
      'lock',
      'signature',
      'zenith',
      'spectator',
      'journey',
      'victory',
      'defeat',
      'phoenix',
      'gaiki',
      'showdown',
      'block',
      'crack',
      'rim',
      'duel',
      'intro',
      'sword',
      'dragon',
      'converge',
    ].includes(name)
  )
    return false;
  s.seed = 1777;
  const spectator = name === 'spectator';
  const arena = name === 'lock' ? 1 : name === 'zenith' || spectator ? 4 : 0;
  const flagship = !['journey', 'victory', 'defeat', 'signature'].includes(name);
  s.configure({
    ...defaults,
    arena: flagship && arena === 0 && name !== 'crack' ? 1 : arena,
    gear: flagship ? 1 : 0,
    tier: name === 'victory' || name === 'defeat' ? 1 : defaults.tier,
  });
  if (name === 'journey') {
    s.configure({ tier: 1 });
    return false;
  }
  a.start(spectator ? 'spectator' : 'singles', !spectator, name !== 'intro');
  const w = s.world;
  sync(w);
  if (name === 'victory' || name === 'defeat') {
    playRound(s, name === 'victory');
    return false;
  }
  if (name === 'duel' || name === 'intro') return false;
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
  const dragon = name === 'gaiki' || name === 'dragon';
  const dual = name === 'showdown' || name === 'converge';
  if (name === 'phoenix' || name === 'sword' || dragon || dual) {
    // Trigger the normal costs, phase events and super-clash handshake.
    // The pose is sampled from actual fixed ticks, never a hand-set phase.
    p.x = -3.5;
    r.x = 3.5;
    p.z = r.z = 0;
    p.spirit = r.spirit = 100;
    p.moveIndex = r.moveIndex = 0;
    const lead = dragon ? r : p;
    const ai = r.ai;
    r.ai = false;
    if (!dual) (lead === p ? r : p).spirit = 35;
    beginSignature(w, lead);
    if (dual) beginSignature(w, r);
    const frames =
      name === 'showdown'
        ? 94
        : name === 'converge'
          ? 74
          : name === 'gaiki'
            ? 116
            : name === 'dragon'
              ? 82
              : name === 'sword'
                ? 58
                : 96;
    for (let i = 0; i < frames; i++) s.advance(DT);
    r.ai = ai;
  } else if (name === 'block') {
    p.x = -2.6;
    r.x = 2.6;
    r.spirit = 100;
    r.moveIndex = 0;
    beginSignature(w, r);
    for (let i = 0; i < 145 && r.phase !== 'APEX'; i++) s.advance(DT);
  } else if (name === 'crack') {
    Object.assign(p, { x: -1.7, z: 0.1, yaw: Math.PI / 2, damage: 91, spirit: 100 });
    Object.assign(r, { x: 1.7, z: 0, yaw: -Math.PI / 2, damage: 54 });
  } else if (name === 'rim') {
    Object.assign(p, { x: 13.23, z: 0, y: 1.25, vx: 5, vy: 1, airborne: 0.16 });
    r.x = 8;
    drive(w, p, DT);
  } else if (name === 'lock') {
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
