import type { PerspectiveCamera } from 'three';
import type { GearState, World } from '../sim/types.ts';
import type { SimEvent } from '../sim/events.ts';
import { cue, signatureDefinition, showdownProgress } from '../sim/combat/choreography.ts';
import { bankHeight } from '../sim/physics/bowlSdf.ts';
import { asset } from '../render/assetManifest.ts';
import { signatureInk } from './signatureInk.ts';
import { tacticalInk } from './tacticalInk.ts';
import { Ink } from './projector.ts';

const TAU = 2 * Math.PI;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
type Particle = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  max: number;
  smoke: boolean;
  color: string;
};
type Note = {
  x: number;
  y: number;
  z: number;
  life: number;
  max: number;
  text: string;
  color: string;
  badge: string;
  contact: boolean;
};
type Mark = { x: number; z: number; tx: number; tz: number; life: number };
type Pose = { x: number; y: number; z: number; yaw: number };
type Track = {
  poses: Pose[];
  head: number;
  count: number;
  smoke: number;
  sample: number;
  damage: number;
  breakAge: number;
  tearX: number;
  tearY: number;
  tearZ: number;
  angle: number;
  sequence: number;
};

export class Effects {
  lean = false;
  reducedMotion = false;
  reducedFlashes = false;
  private readonly ink: Ink;
  private world: World | null = null;
  private particles: Particle[] = Array.from({ length: 192 }, () => ({
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    max: 1,
    smoke: false,
    color: '',
  }));
  private marks: Mark[] = Array.from({ length: 64 }, () => ({
    x: 0,
    z: 0,
    tx: 0,
    tz: 0,
    life: 0,
  }));
  private notes: Note[] = Array.from({ length: 12 }, () => ({
    x: 0,
    y: 0,
    z: 0,
    life: 0,
    max: 1,
    text: '',
    color: '',
    badge: '',
    contact: false,
  }));
  private tracks = new Map<number, Track>();
  private particleHead = 0;
  private markHead = 0;
  private noteHead = 0;
  private time = 0;
  private flash = 0;
  private burst = { x: 0, y: 0, z: 0, strength: 0, life: 0, cool: false };
  private goTime = 0;
  private tunnel = 0;
  private callout = 0;
  private callActor = -1;
  private generation = 0;
  private shiftTime = 0;
  private shiftActor = -1;
  private arcHold = 0;
  private arcA = -1;
  private arcB = -1;
  constructor(canvas: HTMLCanvasElement, camera: PerspectiveCamera) {
    this.ink = new Ink(canvas, camera);
  }
  reset() {
    for (const p of this.particles) p.life = 0;
    for (const m of this.marks) m.life = 0;
    for (const n of this.notes) n.life = 0;
    this.tracks.clear();
    this.world = null;
    this.shiftTime = this.burst.life = 0;
    this.goTime = this.flash = this.tunnel = this.callout = this.arcHold = 0;
    this.time = 0;
    this.generation++;
  }
  dispose() {
    this.reset();
    this.ink.begin();
    this.world = null;
  }
  private note(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    life = 0.76,
    badge = '',
    contact = false,
  ) {
    // Consecutive hits at the same spot read as a single exchange. Keep the
    // tactical result visible if it is followed by a generic damage tick.
    if (contact) {
      for (const n of this.notes) {
        if (!n.contact || n.life <= 0 || (n.x - x) ** 2 + (n.z - z) ** 2 > 4) continue;
        if ((text === 'DIRECT HIT' || text === 'STRIKE') && n.life > 0.28) return;
        n.life = 0;
      }
    }
    const slot = this.notes[this.noteHead++ % this.notes.length];
    Object.assign(slot, { x, y, z, text, color, max: life, life, badge, contact });
  }
  private spray(e: SimEvent, blue: boolean, n: number, amp: number) {
    const f = this.world?.fighters[e.actor];
    const q = this.world?.fighters[e.target];
    const floor = bankHeight(e.x, e.z);
    const yaw = f && q ? Math.atan2(q.x - f.x, q.z - f.z) : (f?.yaw ?? 0);
    // Local sequence only. Replaying an event serial reproduces its cone of sparks.
    let seed = ((e.serial + 1) * 1664525 + this.generation) >>> 0;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    if (this.lean) n = Math.ceil(n * 0.44);
    for (let i = 0; i < n; i++) {
      const slot = this.particles[this.particleHead++ % this.particles.length];
      const theta = yaw + (i % 2 ? 1 : -1) * (0.46 + rand() * 1.3),
        speed = (2.5 + rand() * 6) * amp;
      const life = (0.14 + rand() * 0.27) * (blue ? 1.22 : 1);
      slot.x = e.x;
      slot.y = Math.max(floor + 0.35, q && f ? (q.y + f.y) * 0.5 + 0.38 : floor + 0.38);
      slot.z = e.z;
      slot.vx = Math.sin(theta) * speed;
      slot.vy = 0.4 + rand() * 3.8;
      slot.vz = Math.cos(theta) * speed;
      slot.life = life;
      slot.max = life;
      slot.smoke = false;
      slot.color = blue ? (i % 3 ? '#64ceff' : '#f1fbff') : i % 4 ? '#ffac36' : '#fff2bd';
    }
  }
  event(e: SimEvent) {
    if (e.type === 'launch') {
      this.reset();
      return;
    }
    const f = this.world?.fighters[e.actor],
      y = f?.y ?? bankHeight(e.x, e.z);
    switch (e.type) {
      case 'go':
        this.goTime = 0.44;
        break;
      case 'awakening':
        this.spray(e, true, 42, 0.95);
        this.note(e.x, y + 1.28, e.z, 'BLUE AWAKENING', '#96d9ff', 1.15);
        break;
      case 'vt':
        this.shiftActor = e.actor;
        this.shiftTime = 0.52;
        break;
      case 'perfect':
        this.spray(e, false, 28, 1.2);
        this.tunnel = 0.6;
        // The launch prompt owns the badge and callout while the deck is live.
        break;
      case 'impact':
      case 'grind': {
        const force = clamp(e.value * 0.06, 0.38, 1.65);
        const lock = e.text === 'AERIAL LOCK';
        const parry = lock || e.text === 'DEFLECTION' || e.text === 'COUNTER RAM';
        if (lock) {
          this.arcHold = 1.6;
          this.arcA = e.actor;
          this.arcB = e.target;
        }
        this.spray(
          e,
          parry,
          lock ? 54 : e.type === 'grind' ? (parry ? 12 : 4) : Math.min(36, Math.round(9 + force * 13)),
          force,
        );
        if (e.value > 12) this.flash = Math.max(this.flash, 0.06);
        if (e.value >= 8 || parry) {
          const burst = this.burst;
          burst.x = e.x;
          burst.y = y + 0.44;
          burst.z = e.z;
          burst.life = 0.17;
          burst.strength = force;
          burst.cool = parry;
        }
        if (!lock && e.target >= 0 && e.type === 'impact' && e.value >= 3)
          this.note(
            e.x,
            y + 0.95,
            e.z,
            ['DIRECT HIT', 'COUNTER RAM', 'SIDE SHRED', 'PUNISH'].includes(e.text) ? e.text : 'STRIKE',
            '#ffe5ae',
            0.58,
            '',
            true,
          );
        break;
      }
      case 'super-clash':
        // Machines are still apart. Wait for physical AERIAL LOCK rather
        // than throwing a second burst at the start of the wind-up.
        this.goTime = this.callout = this.arcHold = 0;
        break;
      case 'clash':
      case 'clash-win':
        if (e.type === 'clash-win') this.note(e.x, y + 1.25, e.z, 'LOCK BREAK!', '#a9eeff', 0.85);
        this.arcHold = e.type === 'clash' ? 0.78 : 0.18;
        this.arcA = e.actor;
        this.arcB = e.target;
        {
          const q = this.world?.fighters[e.target];
          // Both clash events carry the actor's pose. The grinder belongs
          // at the meeting of the two noses.
          const hit = f && q ? { ...e, x: (f.x + q.x) * 0.5, z: (f.z + q.z) * 0.5 } : e;
          this.spray(hit, true, e.text === 'SUPER CLASH' ? 52 : 23, 1.28);
          if (e.text === 'SUPER CLASH') {
            Object.assign(this.burst, {
              x: hit.x,
              y: y + 0.42,
              z: hit.z,
              life: 0.17,
              strength: 2.1,
              cool: false,
            });
          }
        }
        if (e.type !== 'clash') this.flash = Math.max(this.flash, 0.105);
        break;
      case 'flip':
        if (e.target >= 0) this.note(e.x, y + 1.95, e.z, 'SCOOP!', '#ffc46b', 0.7);
        break;
      case 'evade':
      case 'counter':
      case 'save':
      case 'recover':
      case 'snap':
        this.spray(e, true, 12, 0.62);
        this.note(
          e.x,
          y + 1.16,
          e.z,
          {
            evade: 'EVADE!',
            counter: 'COUNTER',
            save: 'RIM SAVE',
            recover: 'SELF RIGHT',
            snap: 'SNAP TURN',
          }[e.type]!,
          '#9aefff',
        );
        break;
      case 'phase':
        if (e.text === 'CALLOUT') {
          this.goTime = 0;
          this.callout = 0.55;
          this.callActor = e.actor;
        }
        // Fast playback and restored highlights may deliver several
        // phases in one frame. Never obscure an apex with an old callout.
        if (e.text === 'APEX' && this.callActor === e.actor) this.callout = 0;
        if (e.text === 'HITSTOP' && e.value > 0) {
          // A miss has a zero-duration HITSTOP. Only confirmed impact
          // events throw sparks, from their real contact coordinates.
          this.flash = Math.max(this.flash, 0.12);
        }
        break;
      case 'ko':
        this.callout = this.goTime = 0;
        this.spray(e, false, 38, 1.45);
        this.flash = Math.max(this.flash, 0.1);
        this.note(
          e.x,
          Math.max(1.2, y + 1.4),
          e.z,
          e.text === 'destruction' ? 'CRUSH KO!' : e.text.replaceAll('-', ' ').toUpperCase(),
          '#fff0b5',
          1.1,
          e.text === 'ring-out' ? 'badge-ring-out' : '',
        );
        break;
    }
  }
  /** Eject incandescent flecks at the slipping tyre, or across the
   * contact normal when weapons are locked. Fixed pool and sampling rate.
   * Travel during each particle lifetime leaves a fan behind the chassis. */
  private grind(f: GearState, tr: Track, slip: number) {
    const rival = this.world?.fighters[f.target];
    const clamped = f.clash > 0 && rival && rival.clash > 0;
    const duel = showdownProgress(f);
    if (clamped && (f.id > rival.id || (duel >= 0 && duel < 0.5))) return;
    const speed = Math.hypot(f.vx, f.vz);
    const load = clamped
      ? 1
      : clamp(
          Math.max(
            (slip - 1.4) / 5,
            (f.spin - 8) / 9,
            f.vt === 'FRONT_DASH' || f.phase === 'STRIKE' ? (speed - 6) / 7 : 0,
          ),
          0,
          1,
        );
    if (load <= 0 || (!clamped && speed < 1.5)) return;
    const fx = Math.sin(f.yaw),
      fz = Math.cos(f.yaw);
    const n = this.reducedMotion || this.lean ? 1 : 1 + Math.floor(load * 4);
    for (let i = 0; i < n; i++) {
      const p = this.particles[this.particleHead++ % this.particles.length];
      const tick = ++tr.sequence,
        side = tick % 2 ? 1 : -1;
      const spread = Math.sin(tick * 92.11 + f.id);
      const jitter = 0.5 + 0.5 * Math.sin(tick * 25.87);
      const along = clamped ? spread * 2 : (-1.65 - 3.65 * jitter) * load;
      const lateral = side * (clamped ? 3.6 + 4 * jitter : 0.65 + spread * 1.8);
      p.x = clamped ? (f.x + rival.x) * 0.5 : f.x + fz * 0.65 * side - fx * 0.65;
      p.z = clamped ? (f.z + rival.z) * 0.5 : f.z - fx * 0.65 * side - fz * 0.65;
      p.y = clamped ? (f.y + rival.y) * 0.5 + 0.36 : bankHeight(p.x, p.z) + 0.05;
      p.vx = along * fx + lateral * fz;
      p.vz = along * fz - lateral * fx;
      p.vy = 0.45 + jitter * (clamped ? 3.3 : 1.4);
      p.life = p.max = 0.12 + load * 0.23 + spread * 0.08;
      p.smoke = false;
      p.color = clamped ? (i % 3 ? '#48bdff' : '#cdffff') : i % 2 ? '#ff8d25' : '#ffdc72';
    }
  }
  private sample(f: GearState, dt: number) {
    let track = this.tracks.get(f.id);
    if (!track) {
      track = {
        poses: Array.from({ length: 17 }, () => ({ x: 0, y: 0, z: 0, yaw: 0 })),
        count: 0,
        damage: f.damage,
        breakAge: 2,
        tearX: 0,
        tearY: 0,
        tearZ: 0,
        angle: 0,
        sequence: 0,
        head: 0,
        sample: 0,
        smoke: 0,
      };
      this.tracks.set(f.id, track);
    }
    // Rewinding into an already damaged machine must not invent a new hit.
    track.breakAge += dt;
    if ((track.damage <= 65 && f.damage > 65) || (track.damage < 100 && f.ko === 'destruction')) {
      track.breakAge = 0;
      const angle = f.yaw + (f.spinYaw ?? 0);
      track.angle = angle + f.crackSide * 1.12;
      track.tearX = f.x + Math.sin(angle) * f.crackZ + Math.cos(angle) * f.crackSide * 0.24;
      track.tearY = f.y + 0.72;
      track.tearZ = f.z + Math.cos(angle) * f.crackZ - Math.sin(angle) * f.crackSide * 0.24;
      for (const n of this.notes) if (n.contact && (n.x - f.x) ** 2 + (n.z - f.z) ** 2 < 2.8) n.life = 0;
    }
    track.damage = f.damage;
    track.sample -= dt;
    track.smoke -= dt;
    if (track.sample <= 0) {
      const prev = track.poses[track.head];
      if (f.clash > 0 && !f.ko) this.grind(f, track, 0);
      if (track.count && f.airborne <= 0 && !f.ko && f.y <= bankHeight(f.x, f.z) + 0.12) {
        const slip = Math.abs(f.vx * Math.cos(f.yaw) - f.vz * Math.sin(f.yaw));
        const travel = Math.hypot(f.x - prev.x, f.z - prev.z);
        if (!f.clash && travel > 0.06 && travel < 1.8) this.grind(f, track, slip);
        if ((slip > 2.6 || f.spin > 8 || f.clash > 0) && travel > 0.08 && travel < 1.8) {
          const offset = 0.58 * (this.markHead % 2 ? 1 : -1);
          const mark = this.marks[this.markHead++ % 64];
          Object.assign(mark, {
            x: prev.x + Math.cos(prev.yaw) * offset,
            z: prev.z - Math.sin(prev.yaw) * offset,
            tx: f.x + Math.cos(f.yaw) * offset,
            tz: f.z - Math.sin(f.yaw) * offset,
            life: 3.7,
          });
        }
      }
      track.head = (track.head + 1) % 17;
      track.count = Math.min(17, track.count + 1);
      const pose = track.poses[track.head];
      pose.x = f.x;
      pose.y = f.y;
      pose.z = f.z;
      pose.yaw = f.yaw;
      track.sample = 0.035;
    }
    const mist = !!f.phase && signatureDefinition(f)?.pattern === 'mist' && f.phase !== 'RECOVERY';
    if ((f.damage > 65 || mist) && !f.ko && track.smoke <= 0) {
      const p = this.particles[this.particleHead++ % this.particles.length];
      const a = f.yaw + Math.PI + 0.37 * Math.sin(this.time * 9 + f.id);
      p.x = f.x + Math.sin(a) * 0.76;
      p.y = f.y + 0.6;
      p.z = f.z + Math.cos(a) * 0.76;
      p.vx = Math.sin(a) * 0.35;
      p.vy = mist ? 0.72 : 1.1;
      p.vz = Math.cos(a) * 0.35;
      p.smoke = true;
      p.color = mist ? '#dcccf3' : '#685c52';
      p.max = 0.83;
      p.life = 0.83;
      track.smoke = mist ? 0.08 : 0.15;
    }
    return track;
  }
  // A short spray leaves the fractured panel, while the warning travels with
  // the gear. The world anchors and the existing track expire on replay/reset.
  private crackInk(f: GearState, track: Track, finish: boolean) {
    const t = track.breakAge;
    if (t >= 1.14) return;
    const ink = this.ink,
      c = ink.ctx;
    c.save();
    if (!this.reducedMotion && t < 0.57) {
      const count = f.ko === 'destruction' ? 17 : 9;
      for (let i = 0; i < count; i++) {
        const angle = track.angle + Math.sin(i * 17.2) * 1.53;
        const travel = t * (2 + (i % 5) * 0.68);
        const y = track.tearY + t * (1 + (i % 4) * 0.64 - 9 * t);
        const x = track.tearX + Math.sin(angle) * travel;
        const z = track.tearZ + Math.cos(angle) * travel;
        if (y < bankHeight(x, z) || !ink.project(x, y, z)) continue;
        const spin = angle + t * (11 + i);
        const size = (4 + (i % 3)) * (1 - t);
        const dx = Math.cos(spin) * size,
          dy = Math.sin(spin) * size;
        c.beginPath();
        c.moveTo(ink.sx - dx, ink.sy - dy);
        c.lineTo(ink.sx + dx, ink.sy + dy);
        c.lineTo(ink.sx - dy * 0.72, ink.sy + dx * 0.72);
        c.closePath();
        c.strokeStyle = '#230f24';
        c.lineWidth = 1.4;
        c.stroke();
        c.fillStyle = i % 3 ? '#ff9748' : '#ffeed0';
        c.fill();
      }
    }
    if (!finish && !f.ko && !f.inverted && !f.phase && !f.clash && ink.project(f.x, f.y + 1.25, f.z)) {
      c.globalAlpha = clamp((1.14 - t) * 5, 0, 1);
      c.font = 'italic 900 17px "Barlow Condensed", sans-serif';
      const x = clamp(ink.sx, 69, ink.w - 69);
      c.translate(x, ink.sy - 12);
      c.fillStyle = '#240e21ed';
      c.fillRect(-62, -13, 124, 25);
      c.fillStyle = '#ff6944';
      c.fillRect(-62, 10, 124, 2);
      c.beginPath();
      c.moveTo(-6, 12);
      c.lineTo(6, 12);
      c.lineTo(0, 18);
      c.fill();
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#ffdec0';
      c.fillText('ARMOUR CRACKED', 0, -1);
    }
    c.restore();
  }
  private trails(f: GearState, tr: Track) {
    const ink = this.ink,
      c = ink.ctx,
      fx = Math.sin(f.yaw),
      fz = Math.cos(f.yaw);
    const lightning = !!f.phase && signatureDefinition(f)?.pattern === 'flash';
    // Retain up to sixteen historical poses. Lightning silhouettes depict the
    // machine's actual heading through the turn, including missed attacks.
    if (lightning) {
      for (let i = tr.count - 1; i >= 1; i--) {
        const p = tr.poses[(tr.head - i + 17) % 17],
          sx = Math.cos(p.yaw),
          sz = -Math.sin(p.yaw),
          dx = -sz,
          dz = sx;
        ink.trace(
          6,
          (n) => {
            const k = Math.round(n * 6),
              side = ghostSide[k],
              fore = ghostFore[k];
            ink.project(p.x + side * sx + fore * dx, p.y + 0.36, p.z + side * sz + fore * dz);
          },
          i % 3 ? '#9279ff' : '#86deff',
          1,
          0.047 + 0.15 * (1 - i / 17),
          true,
        );
      }
    }
    if (f.ko || f.rpm < 1000 || f.inverted > 0 || (f.phase && cue(f))) return;
    const speed = Math.hypot(f.vx, f.vz),
      strength = clamp(Math.max(speed / 12, this.shiftActor === f.id ? this.shiftTime * 2.2 : 0), 0, 1);
    if (strength < 0.28 && !f.clash) return;
    c.globalCompositeOperation = 'lighter';
    const burn = f.vt === 'FRONT_DASH',
      spin = f.vt === 'REAR_SPIN',
      color = burn ? '#ffbd48' : spin ? '#55e6f0' : '#9abfe7';
    for (const side of [-1, 1]) {
      const path = Math.min(tr.count - 1, burn ? 6 : 4);
      if (path < 1) continue;
      ink.trace(
        path,
        (n) => {
          const p = tr.poses[(tr.head - Math.round(n * path) + 17) % 17];
          ink.project(
            p.x + side * Math.cos(p.yaw) * 0.55 - Math.sin(p.yaw) * 0.7,
            p.y + 0.32,
            p.z - side * Math.sin(p.yaw) * 0.55 - Math.cos(p.yaw) * 0.7,
          );
        },
        color,
        1.55,
        0.18 + 0.31 * strength,
      );
    }
    if (burn) {
      const pulse = this.reducedFlashes ? 0.76 : 0.76 + 0.24 * Math.sin(this.time * 33 + f.id);
      for (const s of [-1, 1])
        ink.trace(
          3,
          (n) => {
            const k = Math.round(n * 3),
              width = (k === 0 ? -0.13 : k === 2 ? 0.13 : 0) + s * 0.48;
            const l = k === 1 ? 1.03 + strength * pulse : 1;
            ink.project(
              f.x + width * fz - l * fx,
              f.y + (k === 1 ? 0.25 : 0.33),
              f.z - width * fx - l * fz,
            );
          },
          '#ffac3e',
          1,
          strength * 0.68,
          true,
        );
    } else if (spin) {
      for (let i = 0; i < 2; i++)
        ink.trace(
          15,
          (n) => {
            const t = this.time * 7 + i * Math.PI + n * 3,
              radius = 0.96 + n * 0.39;
            ink.project(f.x + Math.cos(t) * radius, f.y + 0.1 + n * 0.54, f.z + Math.sin(t) * radius);
          },
          '#63dded',
          1.8,
          0.62 * strength,
        );
    }
    c.globalCompositeOperation = 'source-over';
  }
  private pop(x: number, y: number, z: number, label: string, color: string, opacity = 1, big = false) {
    const ink = this.ink,
      c = ink.ctx;
    if (!ink.project(x, y, z)) return;
    // Keep the actual contact visible. A flip countdown takes priority
    // over transient hit labels, even from a low tracking camera.
    const left = ink.sx;
    let bottom = ink.sy;
    if (!big && this.world) {
      if (left < 42 || left > ink.w - 42) return;
      for (const f of this.world.fighters) {
        if (f.ko || !ink.project(f.x, f.y + 0.45, f.z)) continue;
        const px = ink.sx, py = ink.sy;
        if (!ink.project(f.x, f.y + 1.45, f.z)) continue;
        const radius = Math.max(32, Math.abs(py - ink.sy) * 1.35);
        if (Math.abs(px - left) > radius + 65) continue;
        if (f.inverted) return;
        if (Math.abs(py - bottom) < radius + 20) bottom = Math.min(bottom, py - radius - 8);
      }
      if (bottom < (ink.w < ink.h ? 148 : 88) || bottom > ink.h * 0.75) return;
    }
    c.save();
    c.globalAlpha = opacity;
    c.textAlign = 'center';
    c.textBaseline = 'bottom';
    c.font =
      (big ? 'italic 900 ' : '700 ') +
      (big ? clamp(ink.h * 0.11, 44, 84) : 14) +
      'px "Barlow Condensed", sans-serif';
    c.lineWidth = 3.5;
    c.strokeStyle = '#15212b';
    c.strokeText(label, left, bottom);
    c.fillStyle = color;
    c.fillText(label, left, bottom);
    c.restore();
  }
  /** Contact ink is anchored to the physical hit point, not screen center.
   * A short white core separates the first frame from the longer spark spray. */
  private impactInk(dt: number) {
    const burst = this.burst;
    if (burst.life <= 0) return;
    const ink = this.ink,
      c = ink.ctx,
      fade = burst.life / 0.17;
    burst.life -= dt;
    if (this.reducedMotion || this.reducedFlashes || !ink.project(burst.x, burst.y, burst.z)) return;
    const size = Math.min(ink.h, ink.w) * (0.045 + 0.06 * burst.strength) * (1.38 - 0.58 * fade);
    c.save();
    c.translate(ink.sx, ink.sy);
    c.rotate(-0.23);
    c.globalAlpha = fade * 0.86;
    c.fillStyle = burst.cool ? '#70ddff' : '#ffb244';
    c.strokeStyle = burst.cool ? '#c6fcff' : '#fff1a3';
    c.lineWidth = 1.8 * fade;
    c.beginPath();
    c.ellipse(0, 0, size * 1.14, size * 0.47, 0, 0, TAU);
    c.stroke();
    for (let layer = 0; layer < 2; layer++) {
      c.beginPath();
      for (let i = 0; i < 24; i++) {
        const r = size * (i % 2 ? 0.16 : i % 6 ? 0.72 : 1.35);
        c.lineTo(Math.cos((TAU * i) / 24) * r, Math.sin((TAU * i) / 24) * r * 0.8);
      }
      c.closePath();
      c.fill();
      c.fillStyle = '#fffefd';
      c.scale(0.83, 0.75);
    }
    c.restore();
  }
  private call(f: GearState) {
    const ink = this.ink,
      c = ink.ctx,
      w = ink.w,
      h = ink.h;
    const u = clamp((0.55 - this.callout) / 0.55, 0, 1),
      inOut = this.reducedMotion ? 1 : Math.min(1, u * 8, (1 - u) * 8);
    const leftWing = !!cue(f) && w > 1.4 * h;
    const width = Math.min(w * (leftWing ? 0.52 : 0.92), 680),
      height = Math.min(width * 0.22, clamp(h * (leftWing ? 0.13 : 0.16), 56, 124));
    const x = (leftWing ? 0.02 * w : (w - width) / 2) + (1 - inOut) * w * (u < 0.5 || leftWing ? -1 : 1),
      y = h * (w < h ? 0.19 : 0.23);
    const color = '#' + f.gear.accent.toString(16).padStart(6, '0');
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.moveTo(20, 0);
    c.lineTo(width, 0);
    c.lineTo(width - 20, height);
    c.lineTo(0, height);
    c.closePath();
    c.clip();
    c.fillStyle = '#081626';
    c.fillRect(0, 0, width, height);
    const left = Math.min(width * 0.39, height * 2.12);
    c.fillStyle = color;
    c.globalAlpha = 0.16;
    for (let i = 0; i < 13; i++) {
      const offset = (i * 71 + u * 120) % (width * 0.45);
      c.fillRect(width * 0.46 + offset, (height * i) / 13, width * 0.21, i % 3 === 0 ? 3 : 1);
    }
    c.globalAlpha = 1;
    const art = asset(f.gear.spirit);
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(left + 6, 0);
    c.lineTo(left - 20, height);
    c.lineTo(0, height);
    c.closePath();
    c.clip();
    const artHeight = Math.max(height, left / 2) * (this.reducedMotion ? 1 : 1.1 - 0.1 * u);
    c.drawImage(art, left / 2 - artHeight + 4, (height - artHeight) / 2, artHeight * 2, artHeight);
    c.restore();
    c.fillStyle = color;
    c.fillRect(0, 0, width, 2);
    c.fillRect(0, height - 3, width, 3);
    c.beginPath();
    c.moveTo(left + 8, 0);
    c.lineTo(left + 12, 0);
    c.lineTo(left - 22, height);
    c.lineTo(left - 28, height);
    c.fill();
    c.textBaseline = 'middle';
    c.font = '700 ' + clamp(height * 0.14, 10, 16) + 'px "IBM Plex Mono", monospace';
    c.fillText(f.gear.fighter.toUpperCase(), left + 10, height * 0.26, width - left - 35);
    c.font = 'italic 900 ' + clamp(height * 0.4, 24, 49) + 'px "Barlow Condensed", sans-serif';
    c.fillStyle = '#fff7e1';
    c.fillText(
      (f.signature || f.gear.moves[f.moveIndex] || f.gear.name).toUpperCase(),
      left,
      height * 0.6,
      width - left - 24,
    );
    c.restore();
  }
  private streak(p: Particle) {
    // A long tapered shutter streak with a fine white-hot core. Keep all
    // flecks above the curved floor and let the first bounce shed energy.
    const floor = bankHeight(p.x, p.z) + 0.015;
    if (p.y < floor) {
      p.y = floor;
      p.vy = Math.abs(p.vy) * 0.32;
      p.vx *= 0.77;
      p.vz *= 0.77;
    }
    const ink = this.ink,
      c = ink.ctx;
    if (!ink.project(p.x, p.y, p.z)) return;
    const x = ink.sx,
      y = ink.sy;
    const shutter = Math.min(0.084, p.max - p.life + 0.011);
    if (!ink.project(p.x - shutter * p.vx, Math.max(floor, p.y - shutter * p.vy), p.z - shutter * p.vz))
      return;
    const dx = ink.sx - x,
      dy = ink.sy - y;
    const len = Math.hypot(dx, dy);
    if (len > Math.min(ink.w, ink.h) * 0.45) return;
    const opacity = clamp((p.life / p.max) * 1.7, 0, 1);
    const half = clamp(len * 0.067, 0.75, 1.8) * opacity;
    const nx = (dy / (len || 1)) * half,
      ny = (-dx / (len || 1)) * half;
    c.globalAlpha = opacity;
    c.beginPath();
    c.moveTo(x + nx, y + ny);
    c.lineTo(ink.sx, ink.sy);
    c.lineTo(x - nx, y - ny);
    c.lineTo(x - dx * 0.13, y - dy * 0.13);
    c.closePath();
    c.fillStyle = p.color;
    c.fill();
    if (len > 8) {
      c.fillStyle = '#fffbe5';
      c.fillRect(x - 0.85, y - 0.85, 1.7, 1.7);
    }
  }
  update(world: World, dt: number, finish = false) {
    dt = clamp(dt, 0, 0.12);
    if (this.world && this.world !== world) this.reset();
    this.world = world;
    this.time += dt;
    this.shiftTime -= dt;
    const ink = this.ink,
      c = ink.ctx;
    ink.begin();
    for (const m of this.marks)
      if (m.life > 0) {
        m.life -= dt;
        ink.line(
          m.x,
          bankHeight(m.x, m.z) + 0.015,
          m.z,
          m.tx,
          bankHeight(m.tx, m.tz) + 0.015,
          m.tz,
          '#342f32',
          2.1,
          0.24 * clamp(m.life, 0.01, 1),
        );
      }
    for (const f of world.fighters) {
      const tr = this.sample(f, dt);
      this.trails(f, tr);
      if (!f.ko && f.phase) signatureInk(ink, f, world.fighters[f.target], this.time);
    }
    const page = document.body.dataset.page;
    const clean = document.getElementById('board')?.classList.contains('clean-feed') ?? false;
    if (!finish && !clean && (page === 'launch' || page === 'fight') && this.callout <= 0) {
      const cracked = this.tracks.get(world.fighters[0].id)!.breakAge < 1.14;
      tacticalInk(ink, world, page === 'launch', this.reducedMotion, this.goTime > 0 || cracked);
    }
    if (this.arcHold > 0) {
      this.arcHold -= dt;
      const a = world.fighters[this.arcA],
        b = world.fighters[this.arcB];
      if (a && b) {
        const nx = b.x - a.x,
          nz = b.z - a.z,
          len = Math.hypot(nx, nz) || 1;
        for (let j = 0; j < 3; j++)
          ink.trace(
            9,
            (t) => {
              const zig =
                Math.sin(
                  Math.round(t * 9) * 11 +
                    j * 9 +
                    Math.floor(this.time * (this.reducedFlashes || this.reducedMotion ? 3 : 22)),
                ) *
                0.31 *
                Math.sin(t * Math.PI);
              ink.project(
                a.x + nx * t + (nz / len) * zig,
                (1 - t) * a.y + t * b.y + 0.47 + Math.sin(t * Math.PI) * (0.28 + j * 0.31) + zig,
                b.z * t + a.z * (1 - t) - (nx / len) * zig,
              );
            },
            j ? '#68c9ff' : '#e9fbff',
            j ? 1.4 : 2.7,
            clamp(this.arcHold * 3, 0, 1),
          );
      }
    }
    c.save();
    this.impactInk(dt);
    for (const p of this.particles)
      if (p.life > 0) {
        p.life -= dt;
        if (p.life <= 0) continue;
        p.x += dt * p.vx;
        p.y += dt * p.vy;
        p.z += dt * p.vz;
        if (p.smoke) {
          if (!ink.project(p.x, p.y, p.z)) continue;
          const rad = (1 - p.life / p.max) * 8 + 2;
          c.beginPath();
          c.globalAlpha = (0.19 * p.life) / p.max;
          c.fillStyle = p.color;
          c.arc(ink.sx, ink.sy, rad, 0, TAU);
          c.fill();
        } else {
          p.vy -= dt * 9;
          this.streak(p);
        }
      }
    c.restore();
    for (const n of this.notes)
      if (n.life > 0) {
        n.life -= dt;
        if (clean) continue;
        const height = n.y + (1 - n.life / n.max) * 0.95;
        // Once the machine clears the rail its original contact mark can fall
        // outside the lens. Keep the result on the lower broadcast safe line.
        if (n.badge === 'badge-ring-out') {
          c.save();
          c.globalAlpha = clamp(n.life * 4, 0, 1);
          const size = clamp(Math.min(ink.h, ink.w) * 0.17, 48, 90);
          c.translate(ink.w * 0.5, ink.h * 0.77);
          c.rotate(-0.055);
          c.drawImage(asset(n.badge), -size * 1.64, -size * 0.5, size, size);
          c.font = 'italic 900 ' + size * 0.47 + 'px "Barlow Condensed", sans-serif';
          c.fillStyle = '#fff8dd';
          c.strokeStyle = '#29111d';
          c.lineWidth = 6;
          c.textBaseline = 'middle';
          c.strokeText('RING OUT!', -size * 0.84, 0, size * 2.4);
          c.fillText('RING OUT!', -size * 0.84, 0, size * 2.4);
          c.restore();
          continue;
        }
        if (finish) continue;
        this.pop(n.x, height, n.z, n.text, n.color, clamp(n.life * 4, 0, 1));
      }
    for (const f of world.fighters) this.crackInk(f, this.tracks.get(f.id)!, finish || clean);
    for (const f of world.fighters)
      if (!clean && f.inverted > 0 && !f.ko)
        this.pop(f.x, f.y + 1.42, f.z, String(Math.ceil(f.inverted)), '#ff3c37', 0.82, true);
    if (this.tunnel > 0) {
      this.tunnel -= dt;
      if (!this.reducedMotion) {
        c.save();
        c.translate(ink.w / 2, ink.h * 0.47);
        c.strokeStyle = '#ffe6a7';
        c.lineWidth = 1.5;
        c.globalAlpha = clamp(this.tunnel * 0.9, 0, 0.5);
        c.beginPath();
        for (let i = 0; i < 26; i++) {
          const a = (i * TAU) / 26 + 0.05 * Math.sin(i * 3.7),
            k = 0.63 + 0.06 * Math.sin(i + this.time * 21),
            rx = ink.w * 0.69,
            ry = ink.h * 0.72;
          c.moveTo(Math.cos(a) * rx * k, Math.sin(a) * ry * k);
          c.lineTo(Math.cos(a) * rx, Math.sin(a) * ry);
        }
        c.stroke();
        c.restore();
      }
    }
    if (this.flash > 0) {
      this.flash -= dt;
      if (!this.reducedMotion && !this.reducedFlashes) {
        c.fillStyle = 'rgba(255,249,224,' + clamp(this.flash * 2, 0, 0.23) + ')';
        c.fillRect(0, 0, ink.w, ink.h);
      }
    }
    if (clean || world.time > 0.44) this.goTime = 0;
    if (this.goTime > 0) {
      this.goTime -= dt;
      c.save();
      c.globalAlpha = clamp(this.goTime * 5, 0, 1);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'italic 900 ' + clamp(ink.h * 0.15, 56, 115) + 'px "Barlow Condensed", sans-serif';
      c.lineWidth = 7;
      c.strokeStyle = '#122234';
      c.strokeText('GO!', ink.w * 0.5, ink.h * 0.48);
      c.fillStyle = '#ffd259';
      c.fillText('GO!', ink.w * 0.5, ink.h * 0.48);
      c.restore();
    }
    if (this.callout > 0) {
      const f = world.fighters[this.callActor];
      if (f && !clean) this.call(f);
      this.callout -= dt;
    }
  }
}

const ghostSide = [0, -0.74, -0.66, 0, 0.66, 0.74, 0];
const ghostFore = [1.5, 0.45, -0.9, -1.1, -0.9, 0.45, 1.5];
