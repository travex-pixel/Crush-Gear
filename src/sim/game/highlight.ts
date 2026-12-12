import type { GearState, World } from '../types.ts';
import { EventBus } from '../events.ts';

// Keep two seconds of fixed-step action plus the beginning of the final fall.
// Each slot owns its poses. Machine definitions are immutable shared references.
const LIMIT = 150;
interface Frame {
  time: number;
  serial: number;
  fighters: GearState[];
}
export class Highlight {
  private frames: Frame[] = [];
  private length = 0;
  private head = 0;
  private index = 0;
  private cursor = 0;
  private fraction = 0;
  private source!: World;
  view!: World;
  playing = false;
  reset(w: World) {
    this.playing = false;
    this.length = this.head = 0;
    this.source = w;
    if (this.frames[0]?.fighters.length !== w.fighters.length) {
      this.frames = Array.from({ length: LIMIT }, () => ({
        time: 0,
        serial: 0,
        fighters: w.fighters.map((f) => ({ ...f })),
      }));
    }
    this.view = { ...w, events: new EventBus(), fighters: w.fighters.map((f) => ({ ...f })) };
  }
  record() {
    const frame = this.frames[this.head];
    frame.time = this.source.time;
    frame.serial = this.source.events.count;
    for (const f of this.source.fighters) Object.assign(frame.fighters[f.id], f);
    this.head = (this.head + 1) % LIMIT;
    if (this.length < LIMIT) this.length++;
  }
  private sample() {
    const frame = this.frames[(this.head + LIMIT - this.length + this.index) % LIMIT];
    this.view.time = frame.time;
    for (const f of frame.fighters) Object.assign(this.view.fighters[f.id], f);
    const bus = this.source.events;
    this.cursor = Math.max(this.cursor, bus.count - 256);
    while (this.cursor < frame.serial) {
      const e = bus.slots[this.cursor++ & 255];
      this.view.events.emit(e.type, e.actor, e.target, e.x, e.z, e.value, e.text);
    }
  }
  start() {
    if (!this.length) return;
    this.index = 0;
    this.fraction = 0;
    this.cursor = this.frames[(this.head + LIMIT - this.length) % LIMIT].serial;
    this.playing = true;
    this.sample();
  }
  advance(seconds: number) {
    if (!this.playing) return;
    this.view.scale = this.length - this.index < 50 ? 0.37 : 0.92;
    this.fraction += Math.min(seconds, 0.1) * 60 * this.view.scale;
    while (this.fraction >= 1) {
      this.fraction--;
      if (++this.index >= this.length) {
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
