import { Vector3 } from 'three';
import type { GearState } from '../sim/types.ts';
import { phaseProgress, showdownProgress } from '../sim/combat/choreography.ts';
import { rimDistance } from '../sim/physics/bowlSdf.ts';

// Fractions of authoritative phases. Cut timing can be moved without moving
// any actual impact, altering a counter window, or reading the gameplay RNG.
const cuts = {
  sword: { release: 0.55 },
  dragon: { release: 0.43 },
  showdown: { reverse: 0.19, converge: 0.37, push: 0.63 },
};

type Beat =
  | 'ignition'
  | 'reveal'
  | 'wings'
  | 'coil'
  | 'seal'
  | 'intercept'
  | 'contact'
  | 'first'
  | 'reverse'
  | 'converge'
  | 'contest';

const ease = (u: number) => u * u * (3 - 2 * u);

/** Lock the shooting axis at each cut. Following the motor's instantaneous
 * heading during a cyclone would rotate the horizon several times a second. */
export class ChampionshipRig {
  beat: Beat | '' = '';
  cut = false;
  pair = false;
  lens = 52;
  private angle = 0;
  private side = 1;
  private bias = 1;

  frame(
    eye: Vector3,
    aim: Vector3,
    previous: Vector3,
    aspect: number,
    a: GearState,
    b: GearState,
    duel: boolean,
    force: boolean,
  ) {
    const dragon = a.gear.id === 'gaiki';
    const release = dragon ? cuts.dragon.release : cuts.sword.release;
    const s = cuts.showdown;
    const u = duel ? Math.max(0, showdownProgress(a)) : phaseProgress(a);
    const beat: Beat = duel
      ? u < s.reverse
        ? 'first'
        : u < s.converge
          ? 'reverse'
          : u < s.push
            ? 'converge'
            : 'contest'
      : a.phase === 'WINDUP'
        ? 'ignition'
        : a.phase === 'CALLOUT'
          ? 'reveal'
          : a.phase === 'APEX'
            ? u < release
              ? dragon
                ? 'coil'
                : 'wings'
              : dragon
                ? 'seal'
                : 'intercept'
            : 'contact';

    this.cut = force || beat !== this.beat;
    this.beat = beat;
    const actor = beat === 'reverse' ? b : a;
    const rival = actor === a ? b : a;
    const dx = b.x - a.x,
      dz = b.z - a.z,
      distance = Math.hypot(dx, dz);
    const x = (a.x + b.x) * 0.5,
      z = (a.z + b.z) * 0.5,
      y = (a.y + b.y) * 0.5;
    if (this.cut) {
      const axis = distance > 0.01 ? Math.atan2(dx, dz) : a.yaw;
      // Stay on the same side of the line of action, except when a low
      // shot from that side would place the camera outside the bowl.
      const rx = Math.cos(axis),
        rz = -Math.sin(axis);
      this.side = (previous.x - x) * rx + (previous.z - z) * rz >= 0 ? 1 : -1;
      if (
        rimDistance(x + rx * this.side * 5, z + rz * this.side * 5) < 0 &&
        rimDistance(x - rx * this.side * 5, z - rz * this.side * 5) > 0
      )
        this.side *= -1;
      this.angle = axis + this.side * Math.PI * 0.5;
      // Score both shoulders, penalising a sightline through the other
      // fighter even when the target has spun away from the engagement.
      const yaw = duel ? axis + (actor === b ? Math.PI : 0) : actor.yaw;
      let best = -Infinity;
      const offset = beat === 'ignition' ? 1.14 : beat === 'wings' || beat === 'coil' ? 0.83 : 0.62;
      for (let i = -1; i <= 1; i += 2) {
        const ex = Math.sin(yaw + i * offset),
          ez = Math.cos(yaw + i * offset);
        const ox = rival.x - actor.x,
          oz = rival.z - actor.z;
        const blocked = ox * ex + oz * ez > 0 ? Math.max(0, 1.9 - Math.abs(ox * ez - oz * ex)) : 0;
        const score =
          this.side * (rx * ex + rz * ez) -
          3 * blocked +
          0.5 * Math.min(0, rimDistance(actor.x + ex * 5, actor.z + ez * 5));
        if (score > best) {
          best = score;
          this.bias = i;
        }
      }
      if (
        beat === 'ignition' ||
        beat === 'reveal' ||
        beat === 'wings' ||
        beat === 'coil' ||
        beat === 'first' ||
        beat === 'reverse'
      )
        this.angle = yaw + this.bias * offset;
    }

    const portrait = aspect < 0.92;
    const safe = Math.min(1, aspect);
    this.pair = false;
    this.lens = 52;
    let angle = this.angle;
    let pull: number;
    let height: number;
    switch (beat) {
      case 'ignition':
        // Rack across the front weapon and tyre as the motor bites.
        angle += this.bias * 0.16 * ease(u);
        pull = Math.max(3.1, 3.8 / safe) - 0.48 * u;
        height = actor.y + 0.48 + 0.26 * (1 - u);
        aim.set(
          actor.x + Math.sin(actor.yaw) * 0.46,
          actor.y + 0.43,
          actor.z + Math.cos(actor.yaw) * 0.46,
        );
        break;
      case 'reveal':
      case 'wings':
      case 'coil':
      case 'first':
      case 'reverse': {
        const reveal = beat === 'reveal';
        const gold = actor.gear.id === 'phoenix';
        const pan = duel
          ? beat === 'first'
            ? u / s.reverse
            : (u - s.reverse) / (s.converge - s.reverse)
          : reveal
            ? u
            : u / release;
        angle += this.bias * (duel ? 0.3 : 0.18) * ease(pan);
        // Place the blade just right of the diagonal callout. Preserve
        // vertical headroom for the plume on a landscape phone.
        const spread = reveal && !portrait && aspect > 1.4 ? -0.14 * aspect : 0;
        const altitude = reveal && gold ? 2.55 : gold ? 1.8 : 1.56;
        this.lens = 53;
        pull = Math.max((altitude + 0.68) * 2.72, (reveal ? 3.4 : 5.6) / safe) + (1 - pan) * 0.55;
        height = actor.y + (gold ? 0.44 : 1.03) + pan * 0.46;
        aim.set(
          actor.x + Math.cos(angle) * spread * pull,
          actor.y + altitude,
          actor.z - Math.sin(angle) * spread * pull,
        );
        break;
      }
      case 'seal': {
        // Read the diagram front-on before returning below the machines.
        this.pair = true;
        const pan = (u - release) / (1 - release);
        this.lens = 51;
        angle += this.side * 0.19 * pan;
        pull = 1.2 + 1.8 * pan;
        height = a.y + Math.max(10.4, 7.7 / safe) - pan * 0.75;
        aim.set(a.x + dx * 0.22, a.y + 0.35, a.z + dz * 0.22);
        break;
      }
      case 'intercept':
      case 'contact':
      case 'converge':
      case 'contest': {
        this.pair = true;
        const approach = beat === 'intercept';
        const tension = beat === 'contest' ? (u - s.push) / (1 - s.push) : 0;
        angle += this.side * (portrait ? 0.64 : 0.16);
        if (duel)
          angle += this.side * (beat === 'converge' ? -0.29 + 0.6 * (u - s.converge) : 0.52 * tension);
        const lift = duel ? 1.6 - 1.02 * tension : approach ? 1.52 : 0.72;
        aim.set(x, y + lift, z);
        pull = duel ? 7.9 - 3.25 * ease(tension) : approach ? 7.5 : 4.55;
        height = y + (duel ? 0.24 + 1.3 * tension : approach ? 1.28 : 0.82);
        if (portrait) height += 1 + distance * 0.4;
        this.lens = duel ? 55 : 54;
        break;
      }
    }
    eye.set(aim.x + Math.sin(angle) * pull, height, aim.z + Math.cos(angle) * pull);
  }
}
