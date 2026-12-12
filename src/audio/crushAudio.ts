// Original synthesizer patches and score. This module needs no sound files.
import type { SimEvent } from '../sim/events.ts';
import type { GearState, World } from '../sim/types.ts';

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

interface Motor {
  lastMix: number;
  body: OscillatorNode;
  brushes: OscillatorNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  pan: StereoPannerNode;
}

interface Hit {
  kind?: OscillatorType | 'noise';
  pitch: number;
  end?: number;
  length: number;
  level: number;
  at?: number;
  attack?: number;
  pan?: number;
  band?: number;
  fm?: number;
  index?: number;
  score?: boolean;
}

// Four bars in B minor. The final round adds an upper-register answer on the offbeats.
const gates: Readonly<Partial<Record<string, number>>> = {
  impact: 0.088,
  grind: 0.18,
  clash: 0.18,
  'super-clash': 0.2,
  rim: 0.24,
};
const roots = [35, 31, 38, 33];
const bassSteps = [0, -1, 0, 12, -1, 7, 10, -1];
const leadBars = [
  [19, -1, 17, 15, -1, 14, 15, -1],
  [19, -1, 22, 19, 17, -1, 15, 14],
  [14, 17, -1, 19, 22, -1, 19, -1],
  [17, 14, -1, 12, 14, -1, 17, 19],
];

export class CrushAudio {
  private ctx?: AudioContext;
  private master?: GainNode;
  private fx?: GainNode;
  private score?: GainNode;
  private crowdGain?: GainNode;
  private crowdFilter?: BiquadFilterNode;
  private audience?: AudioBufferSourceNode;
  private noise?: AudioBuffer;
  private gears = new Map<number, Motor>();
  private transients = new Set<AudioScheduledSourceNode>();
  private rateLimit = new Map<string, number>();
  private countdown = new Map<number, number>();
  private cueByActor = new Map<number, number>();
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
    if (!this.ctx) {
      const Audio =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Audio) return;
      try {
        this.ctx = new Audio();
        this.buildMix(this.ctx);
      } catch {
        this.dispose();
        return;
      }
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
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
    this.fx.connect(compressor);
    this.score.connect(compressor);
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
    this.audience.connect(this.crowdFilter).connect(this.crowdGain).connect(this.fx);
    this.audience.start();
  }

  mute(value: boolean): void {
    if (this.muted === value) return;
    this.muted = value;
    this.updateVolume();
  }

  pause(value: boolean): void {
    if (this.paused === value) return;
    this.paused = value;
    this.nextBeat = 0;
    this.updateVolume();
    if (value) this.stopTails();
  }

  private updateVolume(): void {
    if (!this.master || !this.ctx) return;
    this.master.gain.setTargetAtTime(this.muted || this.paused ? 0 : 0.72, this.ctx.currentTime, 0.013);
  }

  private motor(c: AudioContext): Motor {
    const body = c.createOscillator(),
      brushes = c.createOscillator();
    const filter = c.createBiquadFilter(),
      gain = c.createGain(),
      pan = c.createStereoPanner();
    body.type = 'sawtooth';
    brushes.type = 'triangle';
    filter.type = 'lowpass';
    filter.Q.value = 0.85;
    gain.gain.value = 0;
    body.connect(filter);
    brushes.connect(filter);
    filter.connect(gain).connect(pan).connect(this.fx!);
    body.start();
    brushes.start();
    return { body, brushes, filter, gain, pan, lastMix: -1 };
  }

  private motorLevel(f: GearState, m: Motor, t: number, share: number): void {
    const rpm = clamp(f.rpm / 20200),
      speed = clamp(Math.hypot(f.vx, f.vz) / 22);
    const heavy = clamp((f.gear.mass - 0.85) / 1.0);
    const load = f.clash > 0 ? 1 : f.phase === 'WINDUP' || f.phase === 'APEX' ? 0.7 : 0;
    const fundamental = (42 + 258 * rpm) * (1 - 0.19 * heavy) * (1 - 0.09 * load);
    m.body.frequency.setTargetAtTime(fundamental, t, 0.054);
    m.brushes.frequency.setTargetAtTime(fundamental * (2.95 + 0.45 * (f.id % 3)) + 5 * load, t, 0.04);
    m.filter.frequency.setTargetAtTime(440 + 1850 * rpm + 620 * load, t, 0.075);
    m.pan.pan.setTargetAtTime(clamp(f.x / 15, -0.78, 0.78), t, 0.09);
    m.gain.gain.setTargetAtTime(
      f.ko ? 0 : (0.004 + 0.023 * rpm + 0.009 * speed + 0.015 * load) * share,
      t,
      0.055,
    );
  }

  update(w: World, dt: number): void {
    this.round = w.round;
    const c = this.ctx;
    if (!c || c.state !== 'running' || this.paused || !this.fx) return;
    const t = c.currentTime;
    this.heat = Math.max(0, this.heat - Math.min(0.2, dt) * 0.39);
    if (t >= this.nextMotorUpdate) {
      this.nextMotorUpdate = t + 0.033;
      const lift = clamp(this.heat);
      this.crowdGain!.gain.setTargetAtTime((this.staged ? 0.013 : 0) + 0.42 * lift, t, 0.12);
      this.crowdFilter!.frequency.setTargetAtTime(570 + 960 * lift, t, 0.18);
      if (this.staged) {
        let index = 0;
        for (const f of w.fighters) {
          // A four-gear mix leaves transient headroom in a rumble.
          if (!f.ko && index < 4) {
            index++;
            let motor = this.gears.get(f.id);
            if (!motor) {
              motor = this.motor(c);
              this.gears.set(f.id, motor);
            }
            motor.lastMix = t;
            this.motorLevel(f, motor, t, index === 1 ? 1 : 0.66);
          }
          this.flipClock(f);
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
      filter.frequency.value = h.pitch;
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
    this.note({
      kind: 'noise',
      pitch: 3100,
      length: 0.038 + severity * 0.04,
      level: 0.14 + 0.22 * severity,
      pan,
    });
    const pitch = 320 + 145 * (1 - severity);
    this.note({
      pitch,
      end: pitch * 0.76,
      length: 0.12 + 0.24 * severity,
      level: 0.095 + 0.075 * severity,
      fm: pitch * 2.68,
      index: 800 + severity * 1250,
      pan,
    });
    this.note({
      pitch: 108 + severity * 15,
      end: 43,
      length: 0.15,
      level: 0.08 + 0.14 * severity,
      pan,
    });
  }

  private music(now: number): void {
    const final = this.round >= 3;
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

  private signature(e: SimEvent): void {
    let key = 0;
    for (const ch of e.text) key = (key * 31 + ch.charCodeAt(0)) >>> 0;
    const variant = key % 4;
    this.cueByActor.set(e.actor, variant);
    const t = this.ctx!.currentTime;
    const pan = clamp(e.x / 13, -0.75, 0.75);
    const starts = [165, 91, 340, 220];
    const start = starts[variant];
    this.note({
      kind: variant === 1 ? 'sawtooth' : 'triangle',
      pitch: start,
      end: start * (variant === 3 ? 0.48 : 3.4),
      length: 0.52,
      attack: 0.07,
      level: 0.087,
      pan,
    });
    for (let i = 0; i < 3; i++) {
      this.note({
        at: t + i * (0.11 - variant * 0.012),
        pitch: start * (1.4 + i * 0.72),
        fm: start * (1.85 + variant * 0.17),
        length: 0.18,
        level: 0.074,
        pan,
      });
    }
  }

  event(e: SimEvent): void {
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
    const c = this.ctx;
    if (!c || c.state !== 'running' || this.paused || this.muted) return;
    const t = c.currentTime;
    const pan = clamp(e.x / 13, -0.8, 0.8);
    const severity = clamp(e.value > 1 ? e.value / 16 : e.value, 0.16, 1);
    // Repeated contact manifold samples drive a single audible transient.
    const interval = gates[e.type];
    if (interval) {
      const key = e.type + ':' + e.actor;
      if ((this.rateLimit.get(key) ?? -1) > t) return;
      this.rateLimit.set(key, t + interval);
    }
    switch (e.type) {
      case 'launch':
        this.note({ kind: 'noise', pitch: 920, length: 0.15, level: 0.26, band: 0.65 });
        break;
      case 'setup':
        this.stinger([52, 59], 0.08);
        break;
      case 'ready':
        this.stinger([59, 66], 0.085);
        break;
      case 'go':
        this.stinger([66, 71, 78], 0.062, 0.13);
        this.note({ kind: 'noise', pitch: 3900, length: 0.25, level: 0.22 });
        break;
      case 'perfect':
        this.stinger([76, 83], 0.052);
        break;
      case 'vt':
      case 'snap':
        this.note({ kind: 'noise', pitch: 2100, length: 0.033, level: 0.31, pan });
        this.note({ at: t + 0.034, pitch: 690, end: 315, fm: 1180, length: 0.061, level: 0.11, pan });
        break;
      case 'telegraph':
        this.note({ pitch: 255, end: 535, length: 0.12, level: 0.045, pan });
        break;
      case 'impact':
      case 'clash':
      case 'clash-win':
      case 'super-clash':
      case 'counter':
        this.ping(e.type === 'super-clash' ? 1 : severity, pan);
        this.heat = Math.max(this.heat, e.type === 'impact' ? 0.15 + 0.48 * severity : 0.8);
        break;
      case 'grind':
        this.note({
          kind: 'noise',
          pitch: 750 + 1300 * severity,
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
        this.stinger([59, 66, 71], 0.047);
        this.heat = Math.max(this.heat, 0.76);
        break;
      case 'signature':
        this.heat = Math.max(this.heat, 0.7);
        this.signature(e);
        break;
      case 'phase':
        if (e.text === 'STRIKE') {
          const variant = this.cueByActor.get(e.actor) ?? 0;
          this.note({
            pitch: 380 + variant * 120,
            end: 75 + variant * 23,
            length: 0.23,
            fm: 770 + variant * 180,
            index: 950,
            level: 0.14,
            pan,
          });
        }
        break;
      case 'ko':
        this.heat = 1;
        if (e.text === 'ring-out') {
          this.note({ kind: 'sawtooth', pitch: 172, end: 160, length: 0.45, level: 0.13 });
          this.note({ at: t + 0.24, kind: 'square', pitch: 125, end: 119, length: 0.36, level: 0.055 });
        } else this.ping(1, pan);
        break;
      case 'win':
        this.stinger([59, 66, 71, 74, 78], 0.09, 0.14);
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
    m.body.onended = () => {
      m.body.disconnect();
      m.brushes.disconnect();
      m.filter.disconnect();
      m.gain.disconnect();
      m.pan.disconnect();
    };
    m.body.stop(now + 0.04);
    m.brushes.stop(now + 0.04);
  }

  stop(): void {
    this.staged = this.racing = false;
    this.nextBeat = this.heat = 0;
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
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close().catch(() => {});
    this.ctx = undefined;
    this.audience = undefined;
    this.noise = undefined;
  }
}
