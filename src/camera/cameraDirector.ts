import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { GearState, World } from '../sim/types.ts';
import type { SimEvent } from '../sim/events.ts';
import { rimDistance } from '../sim/physics/bowlSdf.ts';
import { clearSightline } from './sightline.ts';
import type { ZenithCue } from '../vfx/zenith.ts';
import { ChampionshipRig } from './championship.ts';
import { cue, signatureDefinition, showdownProgress } from '../sim/combat/choreography.ts';
import { fitSubjects } from './framing.ts';
import { ReplayLens, winnerAngle } from './replayLens.ts';

import { contactProfile, contactYaw } from '../sim/physics/contact.ts';

// How far the actual build projects toward the other machine. A long tip
// arrives earlier than a sideways chassis, so release the close-up sooner.
function reach(f: GearState, x: number, z: number) {
  const yaw = contactYaw(f),
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const dx = c * x - s * z,
    dz = s * x + c * z;
  let r = 0;
  for (const part of contactProfile(f).parts) r = Math.max(r, part.x * dx + part.z * dz + part.r);
  return r;
}
function gap(a: GearState, b: GearState, x: number, z: number, d: number) {
  return d - reach(a, x / d, z / d) - reach(b, -x / d, -z / d);
}

export type DirectionMode = 'FULL' | 'LITE' | 'TACTICAL';
export type Shot =
  | 'ZENITH_FLOODLIGHT_KO'
  | 'VICTORY_HERO_SKID'
  | 'SUPER_CLASH_AERIAL'
  | 'FINISHER_CINEMATIC'
  | 'CLASH_ORBIT'
  | 'RIM_CLAW_SAVE_CAM'
  | 'MODE_MACRO'
  | 'LAUNCH_TUNNEL'
  | 'ANT_EYE_CHASE'
  | 'TACTICAL_FOLLOW'
  | 'BROADCAST_ESTABLISH';
const priority: Record<Shot, number> = {
  ZENITH_FLOODLIGHT_KO: 10,
  VICTORY_HERO_SKID: 9,
  SUPER_CLASH_AERIAL: 8,
  FINISHER_CINEMATIC: 7,
  RIM_CLAW_SAVE_CAM: 6,
  CLASH_ORBIT: 5,
  LAUNCH_TUNNEL: 4,
  MODE_MACRO: 3,
  ANT_EYE_CHASE: 2,
  BROADCAST_ESTABLISH: 1,
  TACTICAL_FOLLOW: 0,
};
const { clamp, lerp } = MathUtils;
const KO_HOLD = 0.71;
const clamp01 = (n: number) => clamp(n, 0, 1);

/** The director receives committed physics events. Editing its state cannot alter a fighter or consume the sim RNG. */
export class CameraDirector {
  mode: DirectionMode = 'FULL';
  shot: Shot = 'BROADCAST_ESTABLISH';
  reducedMotion = false;
  private readonly camera: PerspectiveCamera;
  private position = new Vector3();
  private target = new Vector3();
  private base = new Vector3();
  private look = new Vector3();
  private impulse = new Vector3();
  private focus = -1;
  private rival = -1;
  private winner = -1;
  private draw = false;
  private hold = 0.65;
  private age = 0;
  private clock = 0;
  private earliestChase = 1.5;
  private macroAfter = 1.5;
  private cut = true;
  private lens = 48;
  private orbit = 0;
  private detailSide = 1;
  private koAngle = 0;
  private heroAngle = 0;
  private readonly replayLens = new ReplayLens();
  private reverseShot = false;
  private replaying = false;
  private readonly cue: ZenithCue = { x: 0, y: 0, z: 0, u: 0 };
  private readonly finishUntil = new Float64Array(4);
  private pendingCut = false;
  private lensImpulse = 0;
  private round = -1;
  private pair: GearState[] = [];
  private active: GearState[] = [];
  private readonly rig = new ChampionshipRig();
  private launchLead = false;
  private stage: string = '';
  private lastMode: DirectionMode = 'FULL';
  private lastWorld: World | null = null;

  constructor(camera: PerspectiveCamera) {
    this.camera = camera;
  }
  get zenith() {
    return !this.replaying &&
      this.mode === 'FULL' &&
      !this.reducedMotion &&
      this.shot === 'ZENITH_FLOODLIGHT_KO'
      ? this.cue
      : null;
  }
  get timeScale() {
    return this.zenith ? 0.25 : 1;
  }

  private take(shot: Shot, hold: number, actor = -1, target = -1, force = false) {
    if (this.mode === 'TACTICAL' && shot !== 'TACTICAL_FOLLOW' && shot !== 'BROADCAST_ESTABLISH') return;
    if (
      this.mode === 'LITE' &&
      ['ANT_EYE_CHASE', 'MODE_MACRO', 'CLASH_ORBIT', 'ZENITH_FLOODLIGHT_KO'].includes(shot)
    )
      return;
    if (!force && this.hold > 0 && priority[this.shot] > priority[shot]) return;
    if (shot !== this.shot || actor !== this.focus) {
      this.age = 0;
      this.cut = true;
      this.orbit = Math.atan2(this.position.x - this.look.x, this.position.z - this.look.z);
    }
    this.shot = shot;
    this.hold = hold;
    this.focus = actor;
    this.rival = target;
  }
  reset() {
    this.shot = 'BROADCAST_ESTABLISH';
    this.hold = 0.65;
    this.focus = this.rival = this.winner = -1;
    this.draw = false;
    this.age = 0;
    this.clock = 0;
    this.earliestChase = this.macroAfter = 1.5;
    this.cut = true;
    this.finishUntil.fill(0);
    this.stage = '';
    this.launchLead = false;
    this.rig.beat = '';
    this.replayLens.reset();
    this.reverseShot = this.replaying = false;
    this.pendingCut = false;
    this.lensImpulse = 0;
    this.impulse.set(0, 0, 0);
  }
  event(e: SimEvent) {
    switch (e.type) {
      case 'launch':
        this.reset();
        this.take('LAUNCH_TUNNEL', 3.2, e.actor, e.target, true);
        break;
      case 'setup':
      case 'ready':
        if (this.shot === 'LAUNCH_TUNNEL' && this.mode === 'FULL' && !this.reducedMotion) {
          this.stage = e.type;
          this.age = 0;
          this.cut = true;
        }
        break;
      case 'perfect':
        this.take('LAUNCH_TUNNEL', 0.85, e.actor, e.target, true);
        break;
      case 'go':
        this.clock = 0;
        this.launchLead = true;
        this.earliestChase = this.macroAfter = 1.5;
        this.take('TACTICAL_FOLLOW', 0.7, 0, -1, true);
        break;
      case 'vt': {
        // The controls still acknowledge every shift. Reserve the macro for
        // a gap in the exchange, with at least six wall seconds between inserts.
        if (this.reducedMotion || this.clock < this.macroAfter || (this.lastWorld?.time ?? 0) < 1.5)
          break;
        const subject = this.lastWorld?.fighters.find((f) => f.id === e.actor);
        const other = this.lastWorld?.fighters.find((f) => f.id === subject?.target);
        if (subject && other) {
          const x = other.x - subject.x,
            z = other.z - subject.z,
            d = Math.hypot(x, z) || 1;
          const closing = ((subject.vx - other.vx) * x + (subject.vz - other.vz) * z) / d;
          if (
            subject.telegraph ||
            other.telegraph ||
            subject.opening ||
            other.opening ||
            (closing > 2 && gap(subject, other, x, z, d) / closing < 0.72) ||
            (this.camera.aspect < 0.93 && d > 4.5)
          )
            break;
        }
        this.take('MODE_MACRO', this.camera.aspect < 0.93 ? 0.42 : 0.56, e.actor, e.target);
        if (this.shot === 'MODE_MACRO') this.macroAfter = this.clock + 6;
        break;
      }
      case 'clash':
        this.take('CLASH_ORBIT', 1.45, e.actor, e.target);
        break;
      case 'signature':
        this.stage = 'WINDUP';
        this.take('FINISHER_CINEMATIC', 2.4, e.actor, e.target);
        break;
      case 'phase':
        if (e.actor === this.focus && this.shot === 'FINISHER_CINEMATIC') {
          this.stage = e.text;
          if (this.stage === 'APEX' && this.mode === 'FULL' && !this.reducedMotion) this.cut = true;
          this.hold = this.stage === 'RECOVERY' ? 0.38 : 0.95;
        }
        break;
      case 'impact':
        // Signature impacts carry the move name and damage. Contact impulses
        // use standardized tags, even when they reach the same magnitude.
        if (
          e.target >= 0 &&
          e.value >= 18 &&
          e.text &&
          e.text !== 'DIRECT HIT' &&
          e.text !== 'SIDE SHRED'
        ) {
          this.finishUntil[e.target] = this.clock + 1.25;
        }
        break;
      case 'clash-win':
        if (e.text === 'SUPER CLASH') {
          this.finishUntil[e.target] = this.clock + 1.25;
          if (this.shot === 'SUPER_CLASH_AERIAL') {
            this.hold = 0.53;
            this.cut = true;
          }
        }
        break;
      case 'super-clash':
        this.finishUntil[e.actor] = this.finishUntil[e.target] = this.clock + e.value + 1.2;
        this.take('SUPER_CLASH_AERIAL', 1.72, e.actor, e.target);
        break;
      case 'rim':
      case 'save':
        this.take('RIM_CLAW_SAVE_CAM', 1.02, e.actor, e.target);
        break;
      case 'ko': {
        let survivors = 0;
        if (this.lastWorld)
          for (const f of this.lastWorld.fighters) if (!f.ko && f.id !== e.actor) survivors++;
        const decisive =
          survivors <= 1 &&
          this.finishUntil[e.actor] > this.clock &&
          (e.text === 'ring-out' || e.text === 'destruction');
        if (decisive && this.mode === 'FULL' && !this.reducedMotion)
          this.take('ZENITH_FLOODLIGHT_KO', KO_HOLD, e.actor, e.target, true);
        else if (this.mode !== 'TACTICAL')
          this.take('BROADCAST_ESTABLISH', 1.05, e.actor, e.target, true);
        break;
      }
      case 'win':
        // The event bus uses actor zero as a placeholder on a draw.
        this.draw = e.text === 'Draw' || e.actor < 0;
        this.winner = this.draw ? -1 : e.actor;
        if (this.winner < 0) this.take('BROADCAST_ESTABLISH', 2, -1, -1, true);
        else if (this.shot !== 'ZENITH_FLOODLIGHT_KO')
          this.take('VICTORY_HERO_SKID', 2, this.winner, -1, true);
        break;
    }
    this.pendingCut = this.pendingCut || this.cut;
    if (['impact', 'counter', 'clash-win', 'ko'].includes(e.type)) {
      // Kick away from the actual contact on the camera plane. A smooth, damped
      // return keeps minor taps readable without turning the lens into noise.
      const amplitude = clamp(e.value * 0.035, e.type === 'impact' ? 0.025 : 0.11, 0.28);
      // Briefly tighten the lens on a heavy hit, then release with recoil.
      if (e.value >= 12) this.lensImpulse = Math.min(2.2, e.value * 0.1);
      this.impulse
        .set(this.look.x - e.x, 0.46, this.look.z - e.z)
        .normalize()
        .multiplyScalar(amplitude);
    }
  }
  private lastAspect = 0;
  update(w: World, dt: number, replay = false, splitDecision = false) {
    const recompose = Math.abs(this.camera.aspect - this.lastAspect) > 0.05;
    if (recompose) this.cut = true;
    this.lastAspect = this.camera.aspect;
    if (!w.fighters.length) return;
    if (this.lastWorld !== w || this.round !== w.round) {
      if (!this.pendingCut) this.reset();
      this.lastWorld = w;
      this.round = w.round;
    }
    if (this.replaying !== replay) {
      this.replayLens.reset();
      this.replaying = replay;
      this.cut = true;
    }
    this.pendingCut = false;
    if (this.lastMode !== this.mode) {
      this.take('TACTICAL_FOLLOW', 0.65, 0, -1, true);
      this.lastMode = this.mode;
    }
    dt = clamp(dt, 0, 0.12);
    this.age += dt;
    this.clock += dt;
    this.hold -= dt;
    this.active.length = 0;
    for (const f of w.fighters) if (!f.ko) this.active.push(f);
    const owner = this.active.find((f) => f.id === 0) ?? this.active[0] ?? w.fighters[0];
    // A team may win on points despite losing this bout. Keep the deciding
    // contact visible, without celebrating the last surviving opponent.
    const neutral = this.draw || (splitDecision && (!replay || this.winner >= 0));
    if (neutral && this.mode !== 'TACTICAL') this.take('BROADCAST_ESTABLISH', 2, -1, -1, true);
    // Recorded highlights can start after the original 'signature' event.
    // Restore a running sequence from its snapshot without triggering effects.
    if (!neutral && this.mode !== 'TACTICAL' && priority[this.shot] < priority.FINISHER_CINEMATIC) {
      for (const f of this.active)
        if (f.phase && f.phase !== 'RECOVERY' && cue(f)) {
          this.stage = f.phase;
          this.take(
            showdownProgress(f) >= 0 ? 'SUPER_CLASH_AERIAL' : 'FINISHER_CINEMATIC',
            0.4,
            f.id,
            f.target,
          );
          break;
        }
    }
    const focus = w.fighters.find((f) => f.id === this.focus) ?? owner;
    const rival =
      w.fighters.find((f) => f.id === (this.rival >= 0 ? this.rival : focus.target) && f !== focus) ??
      this.active.find((f) => f !== focus) ??
      w.fighters.find((f) => f !== focus) ??
      focus;
    // Never cut away early at 0.5x playback, or stay on a cancelled special.
    if (this.shot === 'SUPER_CLASH_AERIAL' && showdownProgress(focus) >= 0) this.hold = 0.4;
    if (this.shot === 'FINISHER_CINEMATIC' && focus.phase !== undefined) {
      this.hold = focus.phase ? 0.16 : 0;
    }
    if (this.hold <= 0) {
      if (this.shot === 'ZENITH_FLOODLIGHT_KO')
        this.take('VICTORY_HERO_SKID', 1.4, this.winner >= 0 ? this.winner : owner.id, -1, true);
      else if (this.shot === 'VICTORY_HERO_SKID' && this.active.length <= 1) this.hold = 0.8;
      else if (this.shot !== 'TACTICAL_FOLLOW') {
        this.take('TACTICAL_FOLLOW', 1.1, owner.id, -1, true);
        this.earliestChase = this.clock + 3;
      } else if (
        this.mode === 'FULL' &&
        !this.reducedMotion &&
        this.camera.aspect >= 0.93 &&
        this.clock >= this.earliestChase &&
        this.active.length <= 2
      ) {
        const x = rival.x - owner.x,
          z = rival.z - owner.z,
          d = Math.hypot(x, z) || 1;
        const closing = ((owner.vx - rival.vx) * x + (owner.vz - rival.vz) * z) / d;
        const eta = gap(owner, rival, x, z, d) / Math.max(0.01, closing);
        const lateral = ((owner.vx - rival.vx) * z - (owner.vz - rival.vz) * x) / d;
        const aligned = (x * Math.sin(owner.yaw) + z * Math.cos(owner.yaw)) / d;
        if (
          d > 3.2 &&
          closing > 3 &&
          eta > 0.24 &&
          eta < 1.25 &&
          Math.abs(lateral * eta) < 2.1 &&
          aligned > 0.86 &&
          !owner.inverted
        ) {
          this.take('ANT_EYE_CHASE', 0.9, owner.id, rival.id);
          this.earliestChase = this.clock + 5;
        }
      }
    }
    const a = w.fighters.find((f) => f.id === this.focus) ?? owner;
    const b =
      w.fighters.find((f) => f.id === this.rival && f !== a) ??
      w.fighters.find((f) => f.id === a.target && f !== a && !f.ko) ??
      this.active.find((f) => f !== a) ??
      rival;
    this.pair.length = 0;
    this.pair.push(a, b);
    const wide = this.shot === 'TACTICAL_FOLLOW' || this.shot === 'BROADCAST_ESTABLISH';
    if (replay) this.replayLens.track(w, dt);
    // A ring-out can keep falling for the full 1.85s hold. Stop pulling
    // the camera away from the deck after the machine drops out of view.
    const showBoth = neutral && b.y >= 0 && rimDistance(b.x, b.z) > -2;
    const framed = replay
      ? this.replayLens.subjects
      : wide && this.active.length && !showBoth
        ? this.active
        : this.pair;
    let x = 0,
      z = 0,
      y = 0;
    for (const f of framed) {
      x += f.x / framed.length;
      z += f.z / framed.length;
      y = Math.max(y, f.y);
    }
    const dx = b.x - a.x,
      dz = b.z - a.z,
      d = Math.hypot(dx, dz) || 0.01;
    const sideX = dz / d,
      sideZ = -dx / d;
    const fx = Math.sin(a.yaw),
      fz = Math.cos(a.yaw),
      portrait = this.camera.aspect < 0.92;
    const dramatic = this.mode === 'FULL' && !this.reducedMotion;
    let radius = 1.65;
    let lens = 46,
      spring = 7,
      fit = false;
    this.target.set(x, 0.48 + y * 0.5, z);
    if (this.cut) {
      this.detailSide = dx * fz - dz * fx > 0 ? -1 : 1;
      if (this.shot === 'CLASH_ORBIT') {
        // Keep the silhouettes separated, even if the previous shot looked
        // straight down the line between the two weapons.
        const sign = sideX * Math.sin(this.orbit) + sideZ * Math.cos(this.orbit) >= 0 ? 1 : -1;
        this.orbit = Math.atan2(sign * sideX, sign * sideZ) - 0.33;
      }
      if (this.shot === 'ZENITH_FLOODLIGHT_KO') {
        // Pick a low lens position inside the deck and clear of other machines.
        // Keep the bay fixed during the fall, avoiding a jump if the victor moves.
        let best = -Infinity;
        for (let i = 0; i < 12; i++) {
          const angle = a.yaw + (i * Math.PI) / 6,
            ox = Math.sin(angle) * 3.05,
            oz = Math.cos(angle) * 3.05;
          let score =
            Math.min(1, rimDistance(a.x + ox, a.z + oz)) * 3 + Math.cos(angle - a.yaw - 0.65) * 0.4;
          for (const other of w.fighters) {
            if (other === a) continue;
            const vx = other.x - a.x,
              vz = other.z - a.z;
            const t = clamp((ox * vx + oz * vz) / (3.05 * 3.05), 0, 1);
            score -= Math.max(0, 1.9 - Math.hypot(vx - t * ox, vz - t * oz)) * 6;
          }
          if (score > best) {
            this.koAngle = angle;
            best = score;
          }
        }
      }
    }
    // Re-stage ordinary exchanges from the opposite stand, but let the
    // signature rig retain its time-coded reveal. Stay on both machines
    // through the ejection instead of repeating the live winner close-up.
    const reverse =
      replay &&
      this.mode !== 'TACTICAL' &&
      !this.reducedMotion &&
      this.shot !== 'FINISHER_CINEMATIC' &&
      this.shot !== 'SUPER_CLASH_AERIAL';
    switch (reverse ? 'REPLAY_TRACK' : this.shot) {
      case 'REPLAY_TRACK':
        this.cut = recompose || !this.reverseShot;
        this.replayLens.frame(this.position, this.target, this.camera.aspect, dt);
        fit = true;
        spring = 10;
        lens = 49;
        break;
      case 'BROADCAST_ESTABLISH':
        this.position.set(x + 6.5, 11 + y * 0.42, z + 13);
        fit = true;
        lens = 51;
        spring = 4;
        break;
      case 'TACTICAL_FOLLOW': {
        if (
          dramatic &&
          this.launchLead &&
          w.time < 0.65 &&
          this.clock < 0.55 &&
          d > 4 &&
          this.active.length === 2
        ) {
          // Keep both launch lanes in the lens throughout the opening rush.
          this.position.set(
            a.x - (dx / d) * 4.5 + sideX * 2.3,
            a.y + 1.02,
            a.z - (dz / d) * 4.5 + sideZ * 2.3,
          );
          this.target.set(a.x + dx * 0.22, y * 0.5 + 0.49, a.z + dz * 0.22);
          lens = 62;
          fit = true;
          radius = 1.16;
          spring = 14;
          break;
        }
        if (this.launchLead && this.clock < 1.5 && dramatic) this.cut = true;
        this.launchLead = false;
        const pull = 5.2 + d * 0.44;
        this.position.set(
          x + pull * (portrait ? 0.92 : 0.31),
          0.7 + y * 0.52 + pull * 0.77,
          z + pull * (portrait ? 0.3 : 0.83),
        );
        fit = true;
        spring = 5;
        break;
      }
      case 'ANT_EYE_CHASE':
        this.position.set(
          a.x - fx * 3.8 + fz * 0.8,
          Math.max(0.22, a.y + 0.26),
          a.z - fz * 3.8 - fx * 0.8,
        );
        this.target.set(a.x + fx * 2, a.y + 0.48, a.z + fz * 2);
        fit = true;
        radius = 1.16;
        lens = 70;
        spring = 11;
        break;
      case 'LAUNCH_TUNNEL': {
        if (dramatic && this.stage !== 'ready') {
          const subject = this.stage === 'setup' ? b : a;
          const forward = subject.yaw + (this.stage === 'setup' ? 0.68 : -1.25);
          const distance = Math.max(3.45, 3.2 / this.camera.aspect) - 0.15 * this.age;
          this.position.set(
            subject.x + Math.sin(forward) * distance,
            subject.y + 0.68,
            subject.z + Math.cos(forward) * distance,
          );
          this.target.set(
            subject.x + Math.sin(subject.yaw) * 0.14,
            subject.y + 0.64,
            subject.z + Math.cos(subject.yaw) * 0.14,
          );
          lens = 54;
          break;
        }
        const pull = Math.max(3.3, 2.2 / this.camera.aspect) - Math.min(0.8, this.age * 0.32);
        this.position.set(a.x - fx * pull + fz * 1.6, a.y + 0.62, a.z - fz * pull - fx * 1.6);
        this.target.set(a.x + fx * 1.6, a.y + 0.44, a.z + fz * 1.6);
        lens = 61;
        break;
      }
      case 'MODE_MACRO':
        this.position.set(
          a.x + fz * 2.25 * this.detailSide + fx * 0.64,
          a.y + 0.62,
          a.z - fx * 2.25 * this.detailSide + fz * 0.64,
        );
        this.target.set(a.x + 0.35 * fx, a.y + 0.38, a.z + 0.35 * fz);
        if (portrait || !owner.ai) {
          this.target.set(x, 0.5 + y * 0.5, z);
          this.position.y += 0.75;
          fit = true;
        }
        lens = 60;
        spring = 15;
        break;
      case 'CLASH_ORBIT': {
        const angle = this.orbit + this.age * (this.reducedMotion ? 0.09 : 0.65);
        this.position.set(x + Math.sin(angle) * 4.2, 1.35 + y * 0.5, z + Math.cos(angle) * 4.2);
        lens = 55;
        radius = 1.23;
        fit = true;
        break;
      }
      case 'SUPER_CLASH_AERIAL':
      case 'FINISHER_CINEMATIC': {
        const showdown = this.shot === 'SUPER_CLASH_AERIAL';
        if (!dramatic || (showdown && showdownProgress(a) < 0)) {
          this.position.set(x + 2.4, 4.9 + y + d * 0.27, z + 6.1);
          this.target.y = y * 0.65 + 1.18;
          lens = 51;
          fit = true;
          break;
        }
        if (showdown || (a.phase && cue(a))) {
          this.rig.frame(
            this.position,
            this.target,
            this.base,
            this.camera.aspect,
            a,
            b,
            showdown,
            this.cut,
          );
          this.cut = this.rig.cut;
          // A player defending an incoming charge must still see their own
          // line. Reserve isolated attacking shots for spectators and times
          // when steering has already committed to the cinematic trajectory.
          fit = this.rig.pair || (!showdown && !owner.ai && a !== owner);
          lens = this.rig.lens;
          radius = 1.28;
          spring = 13;
          break;
        }
        const pattern = signatureDefinition(a)?.pattern;
        if (
          (pattern === 'saw' ||
            pattern === 'inferno' ||
            pattern === 'tornado' ||
            pattern === 'gale' ||
            pattern === 'quake') &&
          this.stage === 'APEX'
        ) {
          // Let the circular track read as a circle before the approach.
          this.position.set(x + 0.1, y + 5.8 + d * 0.42, z + 2.2);
          lens = 50;
          fit = true;
          break;
        }
        if (this.stage === 'WINDUP' || this.stage === 'CALLOUT') {
          fit = !owner.ai && a !== owner;
          this.position.set(
            a.x + fz * 2.9 * this.detailSide + fx,
            a.y + 0.79,
            a.z - fx * 2.9 * this.detailSide + fz,
          );
          this.target.set(a.x + 0.4 * fx, a.y + 0.46, a.z + 0.4 * fz);
          lens = 52;
          if (portrait) {
            this.target.set(a.x, a.y + 0.53, a.z);
            const distance = Math.max(4.2, 3.65 / this.camera.aspect);
            this.position.sub(this.target).normalize().multiplyScalar(distance).add(this.target);
          }
        } else {
          const flank = sideX * 0.82 + sideZ * 0.58 >= 0 ? 1 : -1;
          this.position.set(
            x + sideX * flank * (4 + d * 0.45),
            1.1 + y * 0.53,
            z + sideZ * flank * (4 + d * 0.45),
          );
          fit = true;
          lens = 56;
        }
        break;
      }
      case 'RIM_CLAW_SAVE_CAM': {
        const len = Math.hypot(a.x, a.z) || 1;
        this.position.set(
          a.x - (a.x / len) * 3.6 + (a.z / len) * 1.4,
          a.y + 1.3,
          a.z - (a.z / len) * 3.6 - (a.x / len) * 1.4,
        );
        this.target.set(a.x, a.y + 0.55, a.z);
        fit = !owner.ai && a !== owner;
        lens = 54;
        break;
      }
      case 'ZENITH_FLOODLIGHT_KO': {
        const u = clamp01(this.age / KO_HOLD);
        const distance = Math.max(4, 3.1 / this.camera.aspect) + u * 0.44;
        this.cue.x = a.x;
        this.cue.y = Math.max(0, a.y);
        this.cue.z = a.z;
        this.cue.u = u;
        this.position.set(
          a.x + Math.sin(this.koAngle) * distance,
          Math.max(0.25, a.y * 0.35 + 0.13),
          a.z + Math.cos(this.koAngle) * distance,
        );
        this.target.set(a.x, Math.max(0.65, a.y + 0.42) + Math.sin(Math.PI * u) * 0.44, a.z);
        lens = 60 - 9 * u;
        spring = 9;
        break;
      }
      case 'VICTORY_HERO_SKID': {
        const distance = Math.max(4.45, 4.55 / this.camera.aspect);
        if (this.cut) this.heroAngle = winnerAngle(w, a, distance);
        const push = dramatic ? clamp01(this.age / 1.35) : 0;
        const yaw = this.heroAngle - push * 0.14;
        const pull = distance * (1.08 - push * 0.08);
        this.position.set(
          a.x + Math.sin(yaw) * pull,
          a.y + 0.47 + pull * 0.32,
          a.z + Math.cos(yaw) * pull,
        );
        this.target.set(a.x, a.y + 0.4, a.z);
        lens = 44;
        spring = 15;
        break;
      }
    }
    this.reverseShot = reverse;
    // Leave space above the axle for the short spirit response. Preserve
    // the viewing axis through the break instead of cutting mid-impact.
    if (dramatic && fit && (a.echo || b.echo) && !a.phase && !b.phase) {
      const remaining = Math.max(a.echo, b.echo);
      const lift = Math.min(1, remaining * 3.5);
      this.target.y += 0.32 * lift;
      radius = Math.max(radius, 1.25 + 0.54 * lift);
    }
    if (!wide) clearSightline(this.position, this.target, w);
    if (fit) fitSubjects(this.position, this.target, lens, this.camera.aspect, framed, radius);
    const weight = this.cut ? 1 : -Math.expm1(-spring * dt);
    this.cut = false;
    this.look.lerp(this.target, weight);
    this.base.lerp(this.position, weight);
    this.lens = lerp(this.lens, lens, weight);
    // The damped transition can lag rapid separation or a viewport change.
    // Pull straight back just enough to keep the competitors in frame.
    if (fit) fitSubjects(this.base, this.look, this.lens, this.camera.aspect, framed, 1.12);
    this.camera.position.copy(this.base);
    // After a cut, smoothing and the portrait fit can pull even a wide
    // lens outside the bank. Recheck the actual eye, including both axles.
    clearSightline(this.camera.position, this.look, w);
    if (fit && !replay) {
      for (const subject of framed) {
        this.target.set(subject.x, subject.y + 0.18, subject.z);
        clearSightline(this.camera.position, this.target, w);
      }
    }
    if (!this.reducedMotion && this.mode !== 'TACTICAL')
      this.camera.position.addScaledVector(this.impulse, Math.sin(this.clock * 58));
    this.impulse.multiplyScalar(Math.exp(-10 * dt));
    const fov = this.lens - (this.reducedMotion || this.mode === 'TACTICAL' ? 0 : this.lensImpulse);
    if (replay) this.replayLens.protect(this.camera.position, this.look, fov, this.camera.aspect, w);
    this.camera.lookAt(this.look);
    this.lensImpulse *= Math.exp(-13 * dt);
    if (Math.abs(fov - this.camera.fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.updateMatrixWorld();
  }
}
