// Sample the simulation clock, independent of frame rate or the camera that filmed it.
(function (GC) {
  "use strict";
  const rate = 30;
  const capacity = 180;
  const fields = ["x", "y", "z", "a", "vx", "vz", "vy", "w"];
  const mix = (a, b, t) => a + (b - a) * t;
  const blank = () => ({
    b: {},
    parts: {},
    sp: null,
    mechanism: {},
    orientation: {},
  });
  function capture(target, f) {
    for (const key of fields) target.b[key] = f.b[key] || 0;
    target.b.air = f.b.air;
    target.b.speed = Math.hypot(f.b.vx, f.b.vz);
    for (const key of [
      "side",
      "def",
      "state",
      "t",
      "downDir",
      "stability",
      "special",
      "throttle",
      "motorLoad",
      "alive",
      "attacking",
      "guardT",
      "skid",
    ])
      target[key] = f[key];
    target.sp = f.sp
      ? Object.assign(target.mechanism, { kind: f.sp.kind, phase: f.sp.phase })
      : null;
    Object.assign(target.parts, f.parts);
  }
  function interpolate(out, a, b, t) {
    capture(out, t < 0.5 ? a : b);
    for (const key of fields) out.b[key] = mix(a.b[key], b.b[key], t);
    const turn = Math.atan2(Math.sin(b.b.a - a.b.a), Math.cos(b.b.a - a.b.a));
    out.b.a = a.b.a + t * turn;
    out.b.speed = Math.hypot(out.b.vx, out.b.vz);
  }
  const priorities = {
    impact: 1,
    special: 20,
    parry: 18,
    wallslam: 12,
    down: 16,
    ringout: 30,
    crushed: 30,
    flipped: 30,
  };
  class ReplayBuffer {
    constructor() {
      this.frames = Array.from({ length: capacity }, () => ({
        time: 0,
        pair: [blank(), blank()],
      }));
      this.clear();
    }
    clear() {
      this.count = 0;
      this.head = 0;
      this.events = [];
      this.lastTime = -1;
    }
    push(time, pair) {
      if (time < this.lastTime) this.clear();
      if (time - this.lastTime < 1 / rate - 1e-5) return;
      this.lastTime = time;
      const frame = this.frames[this.head];
      frame.time = time;
      for (let i = 0; i < 2; i++) capture(frame.pair[i], pair[i]);
      this.head = (this.head + 1) % capacity;
      this.count = Math.min(capacity, this.count + 1);
    }
    mark(time, event) {
      if (!priorities[event.type]) return;
      if (event.type === "impact" && event.dmg < 3 && event.strength < 5)
        return;
      const score =
        priorities[event.type] +
        Math.min(20, (event.dmg || 0) * 0.3 + (event.strength || 0) * 0.5) +
        (event.finisher ? 20 : 0);
      const moment = {
        time,
        type: event.type,
        side: event.attacker ?? event.who ?? 0,
        x: event.x,
        z: event.z,
        part: event.part,
        kind: event.kind,
        score,
      };
      this.events.push(moment);
      if (this.events.length > 128) this.events.shift();
      return moment;
    }
    clip(result, finishTime) {
      if (this.count < 4) return null;
      const first = (this.head + capacity - this.count) % capacity;
      const ordered = Array.from(
        { length: this.count },
        (_, i) => this.frames[(first + i) % capacity],
      );
      const low = ordered[0].time,
        high = ordered[ordered.length - 1].time;
      const within = this.events.filter((e) => e.time >= low && e.time <= high);
      const knockout = !["decision", "pinned", "draw"].includes(result.reason);
      const candidates = within.filter(
        (e) => !knockout || Math.abs(e.time - finishTime) < 0.8,
      );
      const rank = (e) => e.score - Math.max(0, finishTime - e.time) * 1.2;
      const top = candidates.reduce(
        (best, e) => (!best || rank(e) > rank(best) ? e : best),
        null,
      );
      const moment = Math.max(
        low,
        Math.min(high, knockout ? finishTime : (top?.time ?? finishTime)),
      );
      const start = Math.max(low, moment - 1.7),
        end = Math.min(high, moment + 0.68);
      const frames = ordered
        .filter((f) => f.time >= start - 1 / rate && f.time <= end + 1 / rate)
        .map((f) => ({
          time: f.time,
          pair: f.pair.map((src) => {
            const dst = blank();
            capture(dst, src);
            return dst;
          }),
        }));
      if (frames.length < 3) return null;
      return {
        frames,
        events: within.filter((e) => e.time >= start && e.time <= end),
        moment,
        result: { ...result },
        subject: result.winner ?? top?.side ?? 0,
        start: frames[0].time,
        end: frames[frames.length - 1].time,
      };
    }
    static actors() {
      return [blank(), blank()];
    }
    static sample(clip, time, pair, cursor) {
      const frames = clip.frames;
      while (cursor + 1 < frames.length - 1 && frames[cursor + 1].time < time)
        cursor++;
      const a = frames[cursor],
        b = frames[Math.min(frames.length - 1, cursor + 1)];
      const t = Math.max(
        0,
        Math.min(1, (time - a.time) / (b.time - a.time || 1)),
      );
      for (let i = 0; i < 2; i++) interpolate(pair[i], a.pair[i], b.pair[i], t);
      return cursor;
    }
  }
  GC.ReplayBuffer = ReplayBuffer;
})((globalThis.GC = globalThis.GC || {}));

