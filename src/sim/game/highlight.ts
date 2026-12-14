import type { GearState, World } from '../types.ts';
import { EventBus, type SimEvent } from '../events.ts';

// Two bounded tapes. Record into the rolling tape once. Only copy a candidate
// after the follow-through and only if it beats the previous best moment.
const LIMIT = 276;
interface Frame {
  time: number;
  serial: number;
  fighters: GearState[];
}
const frames = (w: World) =>
  Array.from({ length: LIMIT }, () => ({
    time: 0,
    serial: 0,
    fighters: w.fighters.map((f) => ({ ...f })),
  }));
function copy(to: Frame, from: Frame) {
  to.time = from.time;
  to.serial = from.serial;
  for (const f of from.fighters) Object.assign(to.fighters[f.id], f);
}

export class Highlight {
  private frames: Frame[] = [];
  private best: Frame[] = [];
  private saved = new EventBus();
  private length = 0;
  private head = 0;
  private index = 0;
  private cursor = 0;
  private fraction = 0;
  private source!: World;
  private scanned = 0;
  private score = 0;
  private follow = 0;
  private before = 0;
  private after = 0;
  private bestLength = 0;
  private useBest = false;
  private duration = 0;
  private startFrame = 0;
  label = '';
  view!: World;
  playing = false;
  get progress() {
    return this.index / Math.max(1, this.duration - 1);
  }
  get isBest() {
    return this.playing && this.useBest;
  }
  reset(w: World) {
    this.playing = false;
    this.length = this.head = this.follow = this.bestLength = this.score = 0;
    this.label = '';
    this.scanned = w.events.count;
    this.source = w;
    if (this.frames[0]?.fighters.length !== w.fighters.length) {
      this.frames = frames(w);
      this.best = frames(w);
    }
    this.view = { ...w, events: new EventBus(), fighters: w.fighters.map((f) => ({ ...f })) };
  }
  private consider(e: SimEvent) {
    let score = 0,
      name = e.text,
      lead = 76;
    if (e.type === 'clash-win' && e.value === 2) {
      score = 100;
      name = 'Aerial showdown';
      lead = 82;
    } else if (e.type === 'impact' && e.text && this.source.fighters[e.actor]?.signature === e.text) {
      score = 65 + Math.min(20, e.value);
      lead = 205;
    } else if (e.type === 'save') score = 60;
    else if (e.type === 'echo') score = e.text === 'HEAVY HIT' ? 40 : 50;
    else if (e.type === 'flip') {
      score = 35;
      name = 'Flip';
    } else if (e.type === 'impact' && e.text !== 'AERIAL LOCK') {
      score = Math.min(32, e.value);
      name = e.text || 'Impact';
    }
    if (score <= this.score) return;
    this.score = score;
    this.label = name;
    this.before = lead;
    this.follow = 54;
    this.after = 0;
  }
  record() {
    const frame = this.frames[this.head];
    const bus = this.source.events;
    frame.time = this.source.time;
    frame.serial = bus.count;
    for (const f of this.source.fighters) Object.assign(frame.fighters[f.id], f);
    this.head = (this.head + 1) % LIMIT;
    if (this.length < LIMIT) this.length++;
    if (this.follow > 0) {
      this.follow--;
      this.after++;
      if (!this.follow) this.save();
    }
    while (this.scanned < bus.count) this.consider(bus.slots[this.scanned++ & 255]);
  }
  private save() {
    this.follow = 0;
    this.bestLength = Math.min(this.length, this.before + this.after + 1);
    const first = this.head + LIMIT - this.bestLength;
    for (let i = 0; i < this.bestLength; i++) copy(this.best[i], this.frames[(first + i) % LIMIT]);
    const bus = this.source.events;
    this.saved.count = bus.count;
    for (let i = Math.max(bus.count - 256, this.best[0].serial); i < bus.count; i++)
      Object.assign(this.saved.slots[i & 255], bus.slots[i & 255]);
  }
  private pose() {
    return this.useBest ? this.best[this.index] : this.frames[(this.startFrame + this.index) % LIMIT];
  }
  private sample() {
    const frame = this.pose();
    this.view.time = frame.time;
    for (const f of frame.fighters) Object.assign(this.view.fighters[f.id], f);
    const bus = this.useBest ? this.saved : this.source.events;
    this.cursor = Math.max(this.cursor, bus.count - 256);
    while (this.cursor < frame.serial) {
      const e = bus.slots[this.cursor++ & 255];
      this.view.events.emit(
        e.type,
        e.actor,
        e.target,
        e.x,
        e.z,
        e.value,
        e.text,
        e.actorPart,
        e.targetPart,
      );
    }
  }
  start(best = false) {
    if (!this.length) return;
    if (this.follow) this.save();
    this.useBest = best && !!this.bestLength;
    this.duration = this.useBest ? this.bestLength : Math.min(150, this.length);
    this.startFrame = this.head + LIMIT - this.duration;
    this.index = 0;
    this.fraction = 0;
    this.cursor = this.pose().serial;
    this.playing = true;
    this.sample();
  }
  advance(seconds: number) {
    if (!this.playing) return;
    // The aerial decision originally spans 3.2 real seconds at quarter speed.
    // Keep its flight readable even when the recording starts mid-clash.
    const air = this.view.fighters.some((f) => f.clash > 0 && f.phase === 'APEX');
    // Linger on the broken armour only in the recorded finish of a duel.
    const left = this.duration - this.index;
    const breaking = left <= 19 && this.view.fighters.length === 2 &&
      this.view.fighters.some((f) => f.ko === 'destruction');
    this.view.scale = air ? 0.25 : breaking ? 0.29 : left < 50 ? 0.48 : 0.95;
    this.fraction += Math.min(seconds, 0.1) * 60 * this.view.scale;
    while (this.fraction >= 1) {
      this.fraction--;
      if (++this.index >= this.duration) {
        this.playing = false;
        return;
      }
      this.sample();
    }
  }
  stop() {
    this.playing = false;
  }
}
