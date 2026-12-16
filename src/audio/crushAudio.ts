// Original synthesizer patches and score. This module needs no sound files.
import { signatureCanDuel } from '../sim/combat/challenge.ts';
import { cue as attackCue, phaseProgress, showdownProgress } from '../sim/combat/choreography.ts';
import {
  voices,
  patches,
  replacements,
  dragon,
  sword,
  type Cue,
  type Voice,
  type Hit,
  type Layer,
} from './audioManifest.ts';
import type { SimEvent } from '../sim/events.ts';
import type { GearState, World } from '../sim/types.ts';

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

interface Motor {
  lastMix: number;
  body: OscillatorNode;
  brushes: OscillatorNode;
  contact: AudioBufferSourceNode;
  tread: BiquadFilterNode;
  treadGain: GainNode;
  gearing: number;
  filter: BiquadFilterNode;
  gain: GainNode;
  pan: StereoPannerNode;
}

// Short answers to the B–F♯ launch call. A higher resolution signals a
// stronger play. Reserve the full octave climb for a usable signature.
const answers = {
  perfect: [71, 78, 83],
  evade: [78, 81],
  parry: [74, 78],
  punish: [66, 71, 78],
  counter: [71, 74, 83],
  break: [66, 71, 78, 83],
  recover: [59, 66, 71],
  save: [59, 66, 74, 78],
  charged: [71, 74, 78, 81, 83],
} as const;
const gates: Readonly<Partial<Record<string, number>>> = {
  vt: 0.075,
  telegraph: 0.12,
  snap: 0.12,
  evade: 0.15,
  impact: 0.088,
  grind: 0.18,
  clash: 0.18,
  'super-clash': 0.2,
  rim: 0.24,
};
// Four bars in B minor. The final round adds an upper-register answer on the offbeats.
const roots = [35, 31, 38, 33];
const bassSteps = [0, -1, 0, 12, -1, 7, 10, -1];
const leadBars = [
  [19, -1, 17, 15, -1, 14, 15, -1],
  [19, -1, 22, 19, 17, -1, 15, 14],
  [14, 17, -1, 19, 22, -1, 19, -1],
  [17, 14, -1, 12, 14, -1, 17, 19],
];

const audienceSize: Readonly<Record<string, number>> = {
  tobita: 0.5,
  manganji: 0.29,
  illusion: 0.7,
  asia: 0.87,
  world: 1,
};
export class CrushAudio {
  private ctx?: AudioContext;
  private master?: GainNode;
  private fx?: GainNode;
  private score?: GainNode;
  private bed?: GainNode;
  private samples = new Map<Cue, AudioBuffer>();
  private samplesRequest?: AbortController;
  private marker = new Float64Array(4).fill(-1);
  private climax = false;
  private tension = 1;
  private crowdGain?: GainNode;
  private crowdFilter?: BiquadFilterNode;
  private audience?: AudioBufferSourceNode;
  private noise?: AudioBuffer;
  private gears = new Map<number, Motor>();
  private transients = new Set<AudioScheduledSourceNode>();
  private rateLimit = new Map<string, number>();
  private countdown = new Map<number, number>();
  private cueByActor = new Map<number, Voice>();
  private watching = false;
  private vibration = false;
  private nextTouch = 0;
  private lastTitle = -10;
  private clashLength = 0.78;
  private nextArc = 0;
  private nextAnswer = 0;
  private announcedCharge = false;
  private nextSelection = 0;
  private nextZenith = 0;
  private hitIndex = 0;
  private muted = false;
  private paused = false;
  private staged = false;
  private racing = false;
  private heat = 0;
  private round = 1;
  private beat = 0;
  private nextBeat = 0;
  private nextMotorUpdate = 0;
  private noiseOffset = 0;

  unlock(): void {
    if (this.ctx?.state === 'closed') this.dispose();
    if (!this.ctx) {
      const Audio =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Audio) return;
      try {
        this.ctx = new Audio();
        this.buildMix(this.ctx);
        this.loadSamples(this.ctx);
      } catch {
        this.dispose();
        return;
      }
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
  }

  private loadSamples(ctx: AudioContext) {
    const request = (this.samplesRequest = new AbortController());
    for (const key of Object.keys(replacements) as Cue[]) {
      const source = replacements[key]!;
      fetch(source.url, { signal: request.signal })
        .then(async (response) => {
          if (!response.ok) return;
          const clip = await ctx.decodeAudioData(await response.arrayBuffer());
          if (!request.signal.aborted && clip.duration > 0 && clip.duration <= 2)
            this.samples.set(key, clip);
        })
        .catch(() => {}); // Keep the synthesized patch if a device cannot decode the clip.
    }
  }

  private cue(key: Cue, pan: number) {
    const ctx = this.ctx;
    if (!ctx || !this.fx || this.paused || this.muted || this.transients.size >= 64) return;
    const clip = this.samples.get(key);
    if (clip) {
      const source = ctx.createBufferSource(),
        gain = ctx.createGain(),
        position = ctx.createStereoPanner();
      source.buffer = clip;
      gain.gain.value = clamp(replacements[key]!.level);
      position.pan.value = clamp(pan, -1, 1);
      source.connect(gain).connect(position).connect(this.fx);
      this.transients.add(source);
      source.onended = () => {
        this.transients.delete(source);
        source.disconnect();
        gain.disconnect();
        position.disconnect();
      };
      source.start();
      return;
    }
    const t = ctx.currentTime;
    for (const patch of patches[key] as Layer[]) {
      this.note({ ...patch, at: t + (patch.delay ?? 0), pan: clamp(pan + (patch.pan ?? 0), -1, 1) });
    }
  }

  spectator(active: boolean): void {
    this.watching = active;
  }

  haptics(enabled: boolean): void {
    this.vibration = enabled;
  }

  private touch(milliseconds: number): void {
    if (
      !this.vibration ||
      this.watching ||
      this.paused ||
      typeof navigator === 'undefined' ||
      typeof navigator.vibrate !== 'function' ||
      document.hidden ||
      !navigator.userActivation?.hasBeenActive
    )
      return;
    const t = performance.now();
    if (t < this.nextTouch) return;
    this.nextTouch = t + 160;
    navigator.vibrate(milliseconds);
  }

  // A two-step starter whir for the first unlocked menu interaction. No
  // persistent oscillator plays in the garage or behind a suspended tab.
  title(): void {
    const t = this.ctx?.currentTime;
    if (t === undefined || this.paused || this.muted || this.staged || t - this.lastTitle < 3) return;
    this.lastTitle = t;
    this.note({ kind: 'triangle', pitch: 68, end: 245, attack: 0.15, length: 0.62, level: 0.13 });
    this.note({
      at: t + 0.14,
      pitch: 235,
      end: 567,
      attack: 0.12,
      length: 0.47,
      level: 0.038,
      fm: 112,
      index: 170,
    });
    this.note({
      at: t + 0.1,
      kind: 'noise',
      pitch: 760,
      end: 2800,
      attack: 0.12,
      length: 0.44,
      level: 0.075,
    });
  }

  select(kind: 'move' | 'confirm' | 'back' | 'preview'): void {
    const t = this.ctx?.currentTime;
    if (t === undefined || this.paused || this.muted) return;
    if (kind === 'move' && t < this.nextSelection) return;
    this.nextSelection = t + 0.055;
    if (kind === 'confirm') {
      this.title();
      this.stinger([66, 71], 0.05, 0.071);
    } else if (kind === 'preview') {
      this.note({ pitch: 156, end: 650, length: 0.36, fm: 560, index: 260, level: 0.06, attack: 0.06 });
      this.stinger([59, 66, 71], 0.048, 0.053);
    } else {
      this.note({
        pitch: kind === 'move' ? 930 : 620,
        end: kind === 'move' ? 690 : 330,
        length: 0.067,
        fm: 1640,
        index: 300,
        level: 0.05,
      });
      this.note({ kind: 'noise', pitch: 2820, length: 0.036, level: 0.087 });
    }
  }

  versus(): void {
    const t = this.ctx?.currentTime;
    if (t === undefined || this.paused || this.muted) return;
    this.note({
      kind: 'noise',
      pitch: 520,
      end: 3600,
      attack: 0.18,
      length: 0.45,
      level: 0.18,
      pan: -0.5,
    });
    this.note({ at: t + 0.155, pitch: 120, end: 42, length: 0.36, level: 0.17 });
    for (const side of [-1, 1])
      this.note({
        at: t + 0.22,
        pitch: hz(47 + side * 0.15),
        kind: 'sawtooth',
        length: 0.55,
        level: 0.063,
        pan: side * 0.54,
      });
    this.note({ at: t + 0.25, pitch: 370, length: 0.55, fm: 810, index: 800, level: 0.07, pan: 0.5 });
  }

  zenith(): void {
    const t = this.ctx?.currentTime;
    if (t === undefined || t < this.nextZenith || this.paused || this.muted) return;
    this.nextZenith = t + 1.5;
    this.duck(t, 0.55);
    // Switchgear snaps above a long lamp hum and the sub's downward dive.
    this.note({ kind: 'noise', pitch: 4600, end: 1700, length: 0.12, level: 0.36 });
    this.note({ pitch: 130, end: 31, length: 0.64, level: 0.18 });
    this.note({ at: t + 0.045, pitch: 120, end: 118, length: 0.64, fm: 360, index: 155, level: 0.06 });
    for (let i = 0; i < 3; i++)
      this.note({
        at: t + 0.06 + i * 0.12,
        pitch: hz([78, 83, 90][i]),
        length: 0.64,
        attack: 0.045,
        level: 0.06 - i * 0.011,
        pan: (i - 1) * 0.55,
      });
  }

  private duck(at: number, hold: number): void {
    const bus = this.score?.gain;
    if (!bus) return;
    bus.cancelScheduledValues(at);
    bus.setTargetAtTime(0.28, at, 0.018);
    bus.setTargetAtTime(0.62, at + hold, 0.085);
  }

  private buildMix(c: AudioContext): void {
    const main = c.createGain();
    const compressor = c.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 12;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.12;
    compressor.connect(main);
    main.gain.value = this.muted || this.paused ? 0 : 0.72;
    main.connect(c.destination);
    this.master = main;
    this.fx = c.createGain();
    this.score = c.createGain();
    // Keep critical feedback on its own bus while motors, crowd and music recede.
    this.bed = c.createGain();
    this.fx.connect(compressor);
    this.bed.connect(compressor);
    this.score.connect(this.bed);
    this.score.gain.value = 0.62;

    // Two independently decorrelated channels keep the crowd outside the centered motors.
    const buffer = c.createBuffer(2, Math.floor(c.sampleRate * 2.4), c.sampleRate);
    let seed = 73241;
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        data[i] = seed / 0x80000000 - 1;
      }
    }
    this.noise = buffer;
    this.audience = c.createBufferSource();
    this.audience.buffer = buffer;
    this.audience.loop = true;
    this.crowdFilter = c.createBiquadFilter();
    this.crowdFilter.type = 'bandpass';
    this.crowdFilter.Q.value = 0.9;
    this.crowdFilter.frequency.value = 630;
    this.crowdGain = c.createGain();
    this.crowdGain.gain.value = 0;
    this.audience.connect(this.crowdFilter).connect(this.crowdGain).connect(this.bed);
    this.audience.start();
  }

  mute(value: boolean): void {
    if (this.muted === value) return;
    this.muted = value;
    this.updateVolume();
  }

  pause(value: boolean): void {
    if (this.paused === value) {
      if (!value && this.ctx && this.ctx.state !== 'running') this.unlock();
      return;
    }
    this.paused = value;
    this.nextBeat = 0;
    this.updateVolume();
    if (value) this.stopTails();
    else if (this.ctx && this.ctx.state !== 'running') this.unlock();
  }

  private updateVolume(): void {
    if (!this.master || !this.ctx) return;
    this.master.gain.setTargetAtTime(this.muted || this.paused ? 0 : 0.72, this.ctx.currentTime, 0.013);
  }

  private motor(c: AudioContext, f: GearState): Motor {
    const body = c.createOscillator(),
      brushes = c.createOscillator();
    const filter = c.createBiquadFilter(),
      gain = c.createGain(),
      pan = c.createStereoPanner();
    const id = f.gear.id;
    body.type = id === 'phoenix' ? 'triangle' : 'sawtooth';
    brushes.type = id === 'gaiki' ? 'square' : 'triangle';
    // Start at idle so Web Audio's 440 Hz default never chirps on motor creation.
    body.frequency.value = 42;
    brushes.frequency.value = 126;
    filter.type = 'lowpass';
    filter.Q.value = 0.85;
    gain.gain.value = 0;
    body.connect(filter);
    brushes.connect(filter);
    filter.connect(gain).connect(pan).connect(this.bed!);
    body.start();
    brushes.start();
    // One loop per running motor. Axle slip and weapon load continuously
    // modulate its passband instead of allocating a fresh skid on every tick.
    const contact = c.createBufferSource(),
      tread = c.createBiquadFilter(),
      treadGain = c.createGain();
    contact.buffer = this.noise!;
    contact.loop = true;
    tread.type = 'bandpass';
    tread.Q.value = 1.8;
    treadGain.gain.value = 0;
    contact.connect(tread).connect(treadGain).connect(pan);
    contact.start(c.currentTime, (0.31 + f.id * 0.37) % this.noise!.duration);
    const weapon = f.gear.weapon || '';
    const gearing =
      id === 'phoenix'
        ? 3.84
        : id === 'gaiki'
          ? 1.51
          : weapon.includes('SAW')
            ? 5.13
            : weapon.includes('DRILL')
              ? 4.36
              : weapon.includes('HORN')
                ? 2.04
                : weapon.includes('ROLLER')
                  ? 2.56
                  : 3.04;
    return { body, brushes, contact, tread, treadGain, gearing, filter, gain, pan, lastMix: -1 };
  }

  private motorLevel(f: GearState, m: Motor, t: number, share: number): void {
    const rpm = clamp(f.rpm / 20200),
      speed = clamp(Math.hypot(f.vx, f.vz) / 22);
    const heavy = clamp((f.gear.mass - 0.85) / 1.0);
    const load = f.clash > 0 ? 1 : f.phase === 'WINDUP' || f.phase === 'APEX' ? 0.7 : 0;
    const phoenix = f.gear.id === 'phoenix',
      gaiki = f.gear.id === 'gaiki';
    const wear = clamp(((f.wheelDamage || 0) + (f.weaponDamage || 0)) / 160);
    const flutter = (0.004 + wear * 0.042) * Math.sin(t * (gaiki ? 44 : 71));
    const fundamental =
      (42 + 258 * rpm) *
      (1 - 0.19 * heavy) *
      (1 - 0.09 * load) *
      (phoenix ? 1.09 : gaiki ? 0.73 : 1) *
      (1 + flutter);
    m.body.frequency.setTargetAtTime(fundamental, t, 0.054);
    m.brushes.frequency.setTargetAtTime(fundamental * m.gearing + 33 * load, t, 0.04);
    const slip = clamp(Math.abs(f.vx * Math.cos(f.yaw || 0) - f.vz * Math.sin(f.yaw || 0)) / 10);
    const spinning = clamp(Math.abs(f.spin || 0) / 17);
    const grip = f.vt === 'REAR_SPIN' ? 0.45 : 0;
    const friction =
      f.airborne > 0 || f.rim > 0 || f.ko
        ? 0
        : clamp(0.09 * speed + 0.6 * slip + grip * spinning + 0.52 * load);
    const treadTone = f.wheel === 'HIGH_SPEED_SPIKE' ? 1.25 : f.wheel === 'WIDE_GRIP' ? 0.76 : 1;
    m.tread.frequency.setTargetAtTime(
      (390 + 1200 * speed + 1600 * slip + 800 * load) * treadTone,
      t,
      0.04,
    );
    m.treadGain.gain.setTargetAtTime(friction * 0.135 * share, t, 0.024);
    m.filter.frequency.setTargetAtTime((440 + 1850 * rpm + 620 * load) * (gaiki ? 0.57 : 1), t, 0.075);
    m.pan.pan.setTargetAtTime(clamp(f.x / 15, -0.78, 0.78), t, 0.09);
    m.gain.gain.setTargetAtTime(
      f.ko || f.battery === 0
        ? 0
        : (0.004 + 0.023 * rpm + 0.009 * speed + 0.015 * load) * share * (gaiki ? 0.87 : 1),
      t,
      0.055,
    );
  }

  // Cross phase markers using the pose clock, even in half-speed spectator
  // mode. A reset, evade or skipped replay cannot schedule a later fake hit.
  private manifestation(w: World, now: number) {
    let level = 1;
    for (const f of w.fighters) {
      if (this.racing && f.damage >= 65) this.climax = true;
      if (f.phase !== 'APEX' || f.ko) {
        this.marker[f.id] = -1;
        continue;
      }
      const duel = showdownProgress(f);
      const choreography = attackCue(f);
      if (!choreography) continue;
      const normalized = duel >= 0 ? Math.min(1, duel * 2) : phaseProgress(f);
      // Leave space for the contact and again for a showdown break.
      const hush = duel >= 0 ? (duel > 0.455 && duel < 0.5) || duel > 0.956 : normalized > 0.915;
      level = Math.min(level, hush ? 0.025 : 0.5);
      const previous = this.marker[f.id];
      const pan = clamp(f.x / 15, -0.4, 0.4);
      const sequence = choreography.gear === 'phoenix' ? sword : dragon;
      for (const [progress, key, offset] of sequence) {
        if (progress > normalized) break;
        if (progress > previous && normalized - progress < 0.14) this.cue(key, pan + offset);
      }
      this.marker[f.id] = normalized;
    }
    if (level !== this.tension) {
      this.bed!.gain.setTargetAtTime(level, now, level < this.tension ? 0.013 : 0.055);
      this.tension = level;
    }
  }

  update(w: World, dt: number): void {
    this.round = w.round;
    const c = this.ctx;
    if (!c || c.state !== 'running' || this.paused || !this.fx) return;
    const t = c.currentTime;
    this.manifestation(w, t);
    // Resolve after contact cues, once per charge. A lock may end with a full
    // gauge, but wait for an actual safe cast before inviting the player.
    const player = w.fighters[0];
    if (this.racing && !this.watching && player && !player.ai) {
      if (player.spirit < 100) this.announcedCharge = false;
      else if (!this.announcedCharge && t >= this.nextAnswer && signatureCanDuel(player)) {
        this.announcedCharge = true;
        if (!this.muted) this.answer('charged', t, 0);
      }
    }
    this.heat = Math.max(0, this.heat - Math.min(0.2, dt) * 0.39);
    // Inversion warnings follow simulation time, independent of the motor mixer.
    if (this.staged) {
      for (const f of w.fighters) {
        if (f.inverted > 0 || this.countdown.size) this.flipClock(f);
      }
    }
    if (t >= this.nextMotorUpdate) {
      this.nextMotorUpdate = t + 0.033;
      const lift = clamp(this.heat);
      const venue = audienceSize[w.arena?.id] ?? 0.7;
      this.crowdGain!.gain.setTargetAtTime(((this.staged ? 0.026 : 0) + 0.46 * lift) * venue, t, 0.12);
      this.crowdFilter!.frequency.setTargetAtTime(570 + 960 * lift, t, 0.18);
      if (this.staged) {
        let index = 0;
        let lock = 0;
        for (const f of w.fighters) {
          // A four-gear mix leaves transient headroom in a rumble.
          if (!f.ko && index < 4) {
            index++;
            let motor = this.gears.get(f.id);
            if (!motor) {
              motor = this.motor(c, f);
              this.gears.set(f.id, motor);
            }
            motor.lastMix = t;
            this.motorLevel(f, motor, t, index === 1 ? 1 : 0.66);
          }
          if (f.clash > 0 && !f.ko) {
            const duel = showdownProgress(f);
            // The two charging machines have not touched yet in the first half.
            if (duel < 0 || (duel >= 0.5 && duel < 0.956)) lock = Math.max(lock, f.clash);
          }
        }
        if (lock > 0 && t >= this.nextArc) {
          const charge = clamp(1 - lock / this.clashLength);
          this.heat = Math.max(this.heat, 0.65 + charge * 0.35);
          this.nextArc = t + 0.147 - 0.089 * charge;
          this.note({
            pitch: 330 + charge * 495,
            end: 245 + charge * 600,
            fm: 840 + charge * 1035,
            index: 1010,
            length: 0.085,
            level: 0.048 + charge * 0.028,
          });
          this.note({ kind: 'noise', pitch: 4500, length: 0.049, level: 0.184 });
        }
        for (const [id, motor] of this.gears) {
          if (motor.lastMix !== t) this.releaseMotor(id, motor);
        }
      }
    }
    if (this.racing && !this.muted) this.music(t);
  }

  private flipClock(f: GearState): void {
    if (f.inverted <= 0 || f.ko) {
      this.countdown.delete(f.id);
      return;
    }
    const count = Math.min(5, Math.ceil(f.inverted));
    if (this.countdown.get(f.id) === count) return;
    this.countdown.set(f.id, count);
    if (this.muted) return;
    const pitch = 635 + (5 - count) * 125;
    this.note({ pitch, end: pitch * 0.93, length: 0.1, level: 0.064, pan: clamp(f.x / 13, -0.7, 0.7) });
  }

  private note(h: Hit): void {
    const c = this.ctx;
    if (!c || !this.fx || this.transients.size >= 64 || this.muted || this.paused) return;
    const at = Math.max(h.at ?? c.currentTime, c.currentTime),
      end = at + h.length;
    const gain = c.createGain();
    const pan = c.createStereoPanner();
    pan.pan.value = h.pan ?? 0;
    gain.connect(pan).connect(h.score ? this.score! : this.fx);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.001, h.level),
      at + Math.min(h.attack ?? 0.004, h.length / 2),
    );
    if (h.hold) gain.gain.setValueAtTime(h.level, at + (h.attack ?? 0.004) + h.hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    let src: OscillatorNode | AudioBufferSourceNode;
    let mod: OscillatorNode | undefined,
      amount: GainNode | undefined,
      filter: BiquadFilterNode | undefined;
    if (h.kind === 'noise') {
      const noise = c.createBufferSource();
      noise.buffer = this.noise!;
      noise.loop = true;
      filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(h.pitch, at);
      if (h.end) filter.frequency.exponentialRampToValueAtTime(h.end, end);
      filter.Q.value = h.band ?? 1.25;
      noise.connect(filter).connect(gain);
      this.noiseOffset = (this.noiseOffset + 0.173) % this.noise!.duration;
      src = noise;
      noise.start(at, this.noiseOffset);
    } else {
      const osc = c.createOscillator();
      osc.type = h.kind || 'sine';
      osc.frequency.setValueAtTime(h.pitch, at);
      if (h.end) osc.frequency.exponentialRampToValueAtTime(h.end, end);
      if (h.fm) {
        mod = c.createOscillator();
        amount = c.createGain();
        mod.frequency.value = h.fm;
        amount.gain.setValueAtTime(h.index ?? h.pitch, at);
        amount.gain.exponentialRampToValueAtTime(0.1, end);
        mod.connect(amount).connect(osc.frequency);
        mod.start(at);
        mod.stop(end + 0.01);
      }
      osc.connect(gain);
      src = osc;
      osc.start(at);
    }
    this.transients.add(src);
    src.onended = () => {
      this.transients.delete(src);
      src.disconnect();
      filter?.disconnect();
      mod?.disconnect();
      amount?.disconnect();
      gain.disconnect();
      pan.disconnect();
    };
    src.stop(end + 0.012);
  }

  private ping(severity: number, pan: number): void {
    const t = this.ctx!.currentTime;
    const tuning = 1 + 0.05 * Math.sin(++this.hitIndex * 2.4);
    const heavy = severity > 0.76;
    const light = severity < 0.38;
    const pitch = (light ? 735 : heavy ? 228 : 417) * tuning;
    this.note({
      kind: 'noise',
      pitch: (light ? 4900 : 3100) * tuning,
      end: 1200,
      length: 0.032 + severity * 0.06,
      level: 0.11 + 0.26 * severity,
      pan,
    });
    this.note({
      pitch,
      end: pitch * 0.76,
      length: 0.095 + 0.27 * severity,
      level: 0.043 + 0.13 * severity,
      fm: pitch * 2.68,
      index: 710 + severity * 1250,
      pan,
    });
    if (!light)
      this.note({
        pitch: 108 + severity * 15,
        end: 43,
        length: 0.16,
        level: 0.086 + 0.11 * severity,
        pan,
      });
    if (heavy) {
      this.duck(t, 0.17);
      this.note({
        at: t + 0.019,
        pitch: 1330 * tuning,
        end: 1080,
        length: 0.33,
        fm: 2490,
        index: 420,
        level: 0.058,
        pan: -pan * 0.35,
      });
      this.note({
        at: t + 0.074,
        kind: 'noise',
        pitch: 460,
        end: 195,
        length: 0.29,
        level: 0.18,
        band: 0.62,
        pan,
      });
    }
  }

  private music(now: number): void {
    const final = this.round >= 3 || this.climax;
    const pulse = 60 / (final ? 154 : 133) / 2;
    if (this.nextBeat < now - 0.1) this.nextBeat = now;
    while (this.nextBeat < now + 0.13) {
      const at = this.nextBeat,
        slot = this.beat % 8;
      const bar = Math.floor(this.beat / 8) % 4,
        root = roots[bar];
      if (slot % 4 === 0 || (final && slot === 7)) {
        this.note({ at, pitch: 119, end: 39, length: 0.125, level: 0.23, score: true });
      }
      if (slot % 4 === 2) {
        this.note({
          at,
          kind: 'noise',
          pitch: 1680,
          length: 0.135,
          level: 0.33,
          band: 0.6,
          score: true,
        });
        this.note({ at, pitch: 185, end: 115, length: 0.08, level: 0.095, score: true });
      }
      this.note({
        at,
        kind: 'noise',
        pitch: 6700,
        length: slot === 7 ? 0.095 : 0.034,
        level: slot % 2 ? 0.07 : 0.09,
        score: true,
      });
      const offset = final ? bassSteps[slot] : slot % 2 ? -1 : slot === 6 ? 7 : 0;
      if (offset >= 0)
        this.note({
          at,
          kind: 'triangle',
          pitch: hz(root + offset),
          length: pulse * 0.91,
          level: 0.17,
          score: true,
        });
      if (final) {
        const step = leadBars[bar][slot];
        if (step >= 0)
          this.note({
            at,
            kind: 'sawtooth',
            pitch: hz(root + 12 + step),
            length: pulse * 0.9,
            level: 0.032,
            attack: 0.013,
            pan: 0.18,
            score: true,
          });
        if (slot % 4 === 0)
          this.note({
            at,
            kind: 'sawtooth',
            pitch: hz(root + 19),
            length: 0.15,
            level: 0.035,
            pan: -0.3,
            score: true,
          });
      }
      this.beat = (this.beat + 1) % 32;
      this.nextBeat += pulse;
    }
  }

  private stinger(notes: number[], space: number, level = 0.085): void {
    const t = this.ctx!.currentTime;
    for (let i = 0; i < notes.length; i++) {
      this.note({
        at: t + i * space,
        kind: 'triangle',
        pitch: hz(notes[i]),
        length: space * 1.7,
        level,
      });
    }
  }

  // FM chime with a soft octave underneath the landing note. Keep the
  // contact transient in front. Collisions in a pile-up get one phrase.
  private answer(key: keyof typeof answers, t: number, pan: number): void {
    if (this.watching || t < this.nextAnswer || !(key === 'perfect' ? this.staged : this.racing)) return;
    const phrase = answers[key];
    const charged = key === 'charged';
    const step = charged ? 0.069 : 0.052;
    this.nextAnswer = t + step * phrase.length + 0.12;
    if (charged) this.duck(t, 0.26);
    for (let i = 0; i < phrase.length; i++) {
      const at = t + 0.024 + i * step;
      const pitch = hz(phrase[i]);
      const last = i === phrase.length - 1;
      this.note({
        at, pitch, pan: pan * 0.55, fm: pitch * 2.01, index: pitch * 0.64,
        length: last ? (charged ? 0.53 : 0.24) : 0.12,
        hold: 0.016, level: 0.071 + i * 0.009,
      });
      if (last && phrase.length > 2)
        this.note({
          at, kind: 'triangle', pitch: pitch / 2, pan: -pan * 0.24,
          length: charged ? 0.46 : 0.21, hold: 0.023, level: 0.068,
        });
    }
  }

  private signature(e: SimEvent): void {
    const voice = voices[e.text] ?? voices['Shining Sword Breaker'];
    this.cueByActor.set(e.actor, voice);
    const t = this.ctx!.currentTime,
      pan = clamp(e.x / 13, -0.75, 0.75);
    const { base, arc, type } = voice;
    this.duck(t, 0.28);
    this.note({
      kind: type === 'horn' ? 'sawtooth' : 'triangle',
      pitch: base,
      end: base * (type === 'mist' ? 0.52 : 2.3),
      length: 0.49,
      attack: 0.075,
      level: type === 'horn' ? 0.053 : 0.073,
      pan,
    });
    for (let i = 0; i < arc.length; i++) {
      const p = base * 2 ** (arc[i] / 12);
      this.note({
        at: t + i * (type === 'spark' ? 0.048 : 0.08),
        pitch: p,
        fm: base * 2.27,
        index: type === 'mist' ? 64 : p * 1.6,
        length: 0.22,
        level: 0.066,
        pan,
      });
    }
  }

  private attackPhase(e: SimEvent, pan: number, t: number): void {
    const { base, type } = this.cueByActor.get(e.actor) ?? voices['Shining Sword Breaker'];
    if (e.text === 'CALLOUT') {
      this.duck(t, 0.41);
      this.note({
        pitch: base,
        end: base * 1.5,
        length: 0.38,
        hold: 0.11,
        attack: 0.064,
        fm: base * 1.9,
        index: base,
        level: 0.071,
        pan,
      });
      this.note({ kind: 'noise', pitch: 1780, end: 450, length: 0.21, level: 0.16, pan: -pan });
      return;
    }
    if (e.text === 'APEX') {
      this.note({ kind: 'noise', pitch: 430, end: 3700, attack: 0.135, length: 0.27, level: 0.2, pan });
      return;
    }
    if (e.text !== 'STRIKE') return;
    this.duck(t, 0.25);
    switch (type) {
      case 'mist':
        this.note({ kind: 'noise', pitch: 5400, end: 410, length: 0.38, level: 0.28, pan, band: 1.6 });
        this.note({ pitch: base * 2, end: base * 0.6, length: 0.33, level: 0.062, pan: -pan });
        break;
      case 'wind':
        for (const side of [-1, 1])
          this.note({
            at: t + (side + 1) * 0.044,
            kind: 'noise',
            pitch: base * 5,
            end: base * 24,
            length: 0.32,
            level: 0.29,
            pan: side * 0.68,
            band: 2.7,
          });
        this.note({ pitch: base * 3, end: base * 0.37, length: 0.34, level: 0.12, pan });
        break;
      case 'horn':
        this.note({
          kind: 'sawtooth',
          pitch: base * 1.6,
          end: base * 0.79,
          length: 0.35,
          level: 0.077,
          pan,
        });
        this.note({ pitch: base, end: 38, length: 0.34, level: 0.18 });
        break;
      case 'spin':
      case 'spark':
        for (let i = 0; i < 4; i++) {
          const pulse = type === 'spin' ? base * 2.7 : base * (4 - i * 0.5);
          this.note({
            at: t + i * 0.039,
            pitch: pulse,
            end: pulse * 0.71,
            fm: 910 + i * 180,
            index: 1380,
            length: 0.105,
            level: 0.082,
            pan: clamp(pan + i * 0.16 - 0.24, -1, 1),
          });
        }
        break;
      case 'steel':
        this.note({
          pitch: base * 3,
          end: base * 0.66,
          length: 0.24,
          fm: base * 5.7,
          index: 940,
          level: 0.11,
          pan,
        });
        this.note({
          at: t + 0.035,
          pitch: base * 6.5,
          end: base * 5.8,
          length: 0.33,
          level: 0.057,
          pan: -pan * 0.56,
        });
        break;
    }
  }

  event(e: SimEvent, machine?: string): void {
    // Track match state before a browser gesture so unlocking mid-round works.
    if (e.type === 'launch') {
      this.stop();
      this.staged = true;
      this.heat = 0.26;
    } else if (e.type === 'setup' || e.type === 'ready') {
      this.staged = true;
    } else if (e.type === 'go') {
      this.staged = this.racing = true;
      this.beat = 0;
      this.nextBeat = 0;
    } else if (e.type === 'win') {
      this.staged = this.racing = false;
      for (const [id, motor] of this.gears) this.releaseMotor(id, motor);
      this.heat = 1;
    }
    if (e.type === 'ko' || e.text === 'AERIAL LOCK' || (e.type === 'clash-win' && e.value === 2))
      this.touch(32);
    else if (
      e.actor === 0 &&
      (e.type === 'perfect' || e.type === 'counter' || e.type === 'clash-win' || e.type === 'save')
    )
      this.touch(18);
    else if (e.type === 'impact' && e.value >= 13 && (e.actor === 0 || e.target === 0)) this.touch(13);
    const c = this.ctx;
    if (!c || c.state !== 'running' || this.paused || this.muted) return;
    const t = c.currentTime;
    const pan = clamp(e.x / 13, -0.8, 0.8);
    const severity = clamp(e.value / 16, 0.12, 1);
    // Repeated contact manifold samples drive a single audible transient.
    const interval = gates[e.type];
    if (interval) {
      const key = e.type + ':' + e.actor;
      if ((this.rateLimit.get(key) ?? -1) > t) return;
      this.rateLimit.set(key, t + interval);
    }
    switch (e.type) {
      case 'launch':
        this.cue('ignition', 0);
        break;
      case 'setup':
        this.stinger([52, 59], 0.08);
        break;
      case 'ready':
        this.note({ kind: 'triangle', pitch: 81, end: 305, attack: 0.28, length: 0.75, level: 0.088 });
        this.note({ kind: 'noise', pitch: 520, end: 2800, attack: 0.23, length: 0.61, level: 0.096 });
        this.stinger([59, 66], 0.085);
        break;
      case 'go':
        // A last-frame perfect already supplied the treble part of GO.
        if (t >= this.nextAnswer) this.stinger([66, 71, 78], 0.062, 0.13);
        this.note({ pitch: 155, end: 41, length: 0.23, level: 0.21 });
        this.heat = 0.58;
        this.note({ kind: 'noise', pitch: 3900, length: 0.25, level: 0.22 });
        break;
      case 'perfect':
        if (e.actor === 0) this.answer('perfect', t, pan);
        break;
      case 'evade':
      case 'unpin':
      case 'boost':
        if (e.type === 'evade' && e.actor === 0) this.answer('evade', t, pan);
        this.note({
          kind: 'noise',
          pitch: 680,
          end: 5600,
          length: 0.2,
          attack: 0.045,
          level: 0.185,
          pan,
        });
        this.note({ pitch: 270, end: 610, length: 0.145, level: 0.068, pan });
        break;
      case 'vt':
      case 'snap':
        this.note({ kind: 'noise', pitch: 2100, length: 0.033, level: 0.31, pan });
        this.note({
          at: t + 0.034,
          pitch: e.text === 'REAR_SPIN' ? 375 : 690,
          end: e.text === 'REAR_SPIN' ? 745 : 315,
          fm: 1180,
          length: 0.061,
          level: 0.11,
          pan,
        });
        break;
      case 'echo':
        this.heat = Math.max(this.heat, 0.68);
        if (machine === 'phoenix') this.cue('wing', pan);
        else if (machine === 'gaiki') this.cue('dragon', pan);
        break;
      case 'whiff':
        this.cue('whiff', pan);
        break;
      case 'telegraph':
        if (e.target === 0 && !this.watching) this.cue('incoming', pan);
        else this.note({ pitch: 255, end: 535, length: 0.12, level: 0.045, pan });
        break;
      case 'impact':
        if (e.actor === 0 && e.text === 'DEFLECTION') this.answer('parry', t, pan);
        if (e.text === 'AERIAL LOCK') this.cue('airLock', pan);
        if (e.text === 'Shining Sword Breaker') this.cue('swordHit', pan);
        if (e.text === 'King of the Dragon Fighters' || e.text === 'Multi-Dragon')
          this.cue('dragonHit', pan);
        // The first layer carries the struck component, the shared transient
        // below carries momentum. Never play an extra layer for a wall scrape.
        if (e.targetPart === 'wheel')
          this.note({
            kind: 'noise',
            pitch: 2900,
            end: 530,
            length: 0.115,
            level: 0.032 * severity,
            pan,
          });
        else if (e.targetPart === 'front')
          this.note({
            pitch: 1330,
            end: 720,
            fm: 1910,
            index: 920,
            length: 0.16,
            level: 0.032 * severity,
            pan,
          });
        else if (e.targetPart === 'rear')
          this.note({
            kind: 'triangle',
            pitch: 330,
            end: 72,
            length: 0.095,
            level: 0.064 * severity,
            pan,
          });
        else if (e.targetPart === 'chassis')
          this.note({ pitch: 134, end: 42, length: 0.118, level: 0.083 * severity, pan });
        this.ping(e.text === 'PUNISH' ? 1 : severity, pan);
        if (e.actor === 0) {
          if (e.text === 'PUNISH') this.answer('punish', t, pan);
          if (e.text === 'COUNTER RAM') this.answer('counter', t, pan);
        }
        this.heat = Math.max(this.heat, 0.15 + 0.48 * severity);
        break;
      case 'clash':
      case 'super-clash':
        this.clashLength = e.value || 0.78;
        this.nextArc = t + 0.12;
        if (e.type === 'super-clash') {
          this.marker.fill(-1);
          this.duck(t, 0.58);
          this.note({ pitch: 74, end: 197, length: 0.52, level: 0.1, attack: 0.11 });
        } else this.ping(0.7, pan);
        this.heat = 0.75;
        break;
      case 'block':
        if (e.value) this.answer('parry', t, pan);
        else this.note({pitch: hz(60), end: hz(37), fm: 150, length: 0.16, level: 0.09, pan});
        break;
      case 'counter':
        // COUNTER READY arms the move. The answering cadence belongs to the hit.
        this.note({ pitch: hz(54), end: hz(78), fm: 370, length: 0.21, level: 0.09, pan });
        break;
      case 'clash-win':
        if (e.value === 2) this.cue('airBreak', pan);
        this.ping(0.92, pan);
        if (e.actor === 0) this.answer('break', t, pan);
        else if (e.target === 0 && !this.watching && this.racing) this.stinger([62, 59], 0.069);
        this.heat = 0.9;
        break;
      case 'grind':
        if (e.actor === 0 && e.text === 'DEFLECTION') this.answer('parry', t, pan);
        this.note({
          kind: 'noise',
          pitch: 750 + 1300 * severity,
          end: e.text === 'DEFLECTION' ? 3500 : 480,
          length: 0.15,
          level: 0.13 + 0.1 * severity,
          pan,
        });
        break;
      case 'rim':
      case 'flip':
        this.heat = Math.max(this.heat, 0.58);
        this.note({ pitch: 265, end: 122, length: 0.19, level: 0.1, pan });
        break;
      case 'recover':
      case 'save':
        this.note({ pitch: 120, end: 405, length: 0.14, level: 0.082, pan });
        if (e.actor === 0) this.answer(e.type, t, pan);
        this.heat = Math.max(this.heat, 0.76);
        break;
      case 'signature':
        this.heat = Math.max(this.heat, 0.7);
        this.signature(e);
        break;
      case 'phase':
        this.attackPhase(e, pan, t);
        break;
      case 'ko':
        this.heat = 1;
        if (e.text === 'ring-out') {
          this.note({ kind: 'sawtooth', pitch: 172, end: 160, length: 0.45, level: 0.13 });
          this.note({ at: t + 0.24, kind: 'square', pitch: 125, end: 119, length: 0.36, level: 0.055 });
        } else this.ping(1, pan);
        break;
      case 'win':
        if (e.text === 'Draw') this.stinger([64, 64], 0.16, 0.091);
        else if (e.actor !== 0 && !this.watching) this.stinger([66, 62, 59, 54], 0.142, 0.116);
        else this.stinger([59, 66, 71, 74, 78], 0.09, 0.14);
        break;
    }
  }

  private stopTails(): void {
    const now = this.ctx?.currentTime ?? 0;
    for (const src of this.transients) src.stop(now + 0.018);
  }

  private releaseMotor(id: number, m: Motor): void {
    this.gears.delete(id);
    const now = this.ctx?.currentTime ?? 0;
    m.gain.gain.setTargetAtTime(0, now, 0.008);
    m.treadGain.gain.setTargetAtTime(0, now, 0.008);
    m.contact.stop(now + 0.04);
    m.body.onended = () => {
      m.body.disconnect();
      m.brushes.disconnect();
      m.filter.disconnect();
      m.contact.disconnect();
      m.tread.disconnect();
      m.treadGain.disconnect();
      m.gain.disconnect();
      m.pan.disconnect();
    };
    m.body.stop(now + 0.04);
    m.brushes.stop(now + 0.04);
  }

  stop(): void {
    this.staged = this.racing = this.climax = false;
    this.announcedCharge = false;
    this.nextAnswer = 0;
    this.marker.fill(-1);
    this.tension = 1;
    if (this.ctx) this.bed?.gain.setTargetAtTime(1, this.ctx.currentTime, 0.014);
    this.nextBeat = this.nextArc = this.heat = this.nextZenith = 0;
    if (this.ctx && this.score) {
      this.score.gain.cancelScheduledValues(this.ctx.currentTime);
      this.score.gain.setTargetAtTime(0.62, this.ctx.currentTime, 0.016);
    }
    this.rateLimit.clear();
    this.countdown.clear();
    this.cueByActor.clear();
    for (const [id, motor] of this.gears) this.releaseMotor(id, motor);
    this.stopTails();
    if (this.ctx) this.crowdGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
  }

  dispose(): void {
    this.stop();
    this.audience?.stop();
    this.audience?.disconnect();
    this.crowdFilter?.disconnect();
    this.crowdGain?.disconnect();
    this.master?.disconnect();
    this.fx?.disconnect();
    this.score?.disconnect();
    this.bed?.disconnect();
    this.samplesRequest?.abort();
    this.samples.clear();
    this.transients.clear();
    this.nextMotorUpdate = this.nextSelection = 0;
    this.lastTitle = -10;
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close().catch(() => {});
    this.ctx = undefined;
    this.audience = undefined;
    this.noise = undefined;
  }
}
