import type { Command, Settings, World } from '../types.ts';
import { suggestion, type Suggestion } from './guidance.ts';
import { Session } from './session.ts';

// One Quick Battle, bounded even for runaway input repeat. Keep the actual
// variable frame durations: hit-stop and recovery windows observe wall time.
const LIMIT = 32768;
const commands: Command[] = ['dash', 'spin', 'surge', 'signature'];
const leadTicks = 84;
const protect = ['guard', 'evade', 'counter', 'block'];
const weight: Record<string, number> = {
  hook: 30,
  recover: 26,
  beat: 10,
  duel: 9,
  evade: 8,
  counter: 7,
  lock: 7,
  guard: 6,
  block: 6,
  punish: 5,
  flank: 3,
};

export interface Chance {
  id: string;
  key: Command;
  line: string;
  at: number;
  start: number;
}

class Tape {
  // Positive entries advance the clock. Negative entries are button edges.
  readonly steps = new Float64Array(LIMIT);
  readonly ticks = new Uint16Array(LIMIT);
  readonly poses = new Float64Array(LIMIT);
}

// Fail closed on external edits or divergence. This check is supplemental to
// reconstructing all hidden motor/AI state via the normal simulation.
function pose(w: World) {
  const [p, r] = w.fighters;
  return (
    p.x +
    p.z * 3 +
    p.yaw * 5 +
    p.damage * 7 +
    p.spirit * 11 +
    p.battery * 13 +
    r.x * 17 +
    r.z * 19 +
    r.yaw * 23 +
    r.damage * 29 +
    r.spirit * 31 +
    r.battery * 37
  );
}

export class SecondChance {
  private tape?: Tape;
  private recorded?: World;
  private settings?: Settings;
  private seed = 0;
  private perfect = false;
  private count = 0;
  private readonly opportunities = new Map<string, Chance>();
  private active?: Chance;
  private answered = false;

  begin(s: Session) {
    this.recorded = this.settings = this.active = undefined;
    this.opportunities.clear();
    this.count = 0;
    if (!s.quick || s.showdown || s.practice || s.settings.mode !== 'singles') return;
    this.tape ??= new Tape();
    this.recorded = s.world;
    this.settings = { ...s.settings };
    this.seed = s.seed;
    this.perfect = s.world.fighters[0].perfect;
  }

  private record(w: World, value: number) {
    if (this.count >= LIMIT) {
      this.recorded = undefined;
      return;
    }
    const t = this.tape!;
    t.steps[this.count] = value;
    t.ticks[this.count] = Math.round(w.time * 60);
    t.poses[this.count++] = pose(w);
  }

  input(s: Session, key: Command, down: boolean) {
    if (s.world !== this.recorded || s.screen !== 'fight') return;
    // A pause releases an already-held Surge even after paused becomes true.
    if (!down && key === 'surge') {
      if (s.world.fighters[0].surgeHeld) this.record(s.world, -5);
    } else if (down && !s.paused) {
      this.record(s.world, -1 - commands.indexOf(key));
      // A single charge may change its prompt from block to dodge to
      // counter. Defending it supersedes the preceding choice.
      if (key === 'spin' || key === 'surge') {
        for (const id of protect) {
          const earlier = this.opportunities.get(id);
          if (earlier && s.world.time - earlier.at <= 0.32) this.opportunities.delete(id);
        }
      }
      if (key === this.active?.key) {
        this.answered = true;
        this.opportunities.delete(this.active.id);
      }
    }
  }

  frame(s: Session, elapsed: number) {
    if (s.world !== this.recorded || s.screen !== 'fight' || elapsed <= 0) return;
    const w = s.world;
    this.record(w, elapsed);
    const cue = suggestion(w);
    if (!cue || !weight[cue.id]) {
      this.active = undefined;
      return;
    }
    if (cue.id !== this.active?.id) {
      this.active = this.capture(w, cue);
      this.answered = false;
      this.opportunities.set(cue.id, this.active);
    }
    // A hold already in progress isn't a missed instruction.
    if (!this.answered && cue.hold && w.fighters[0].surgeHeld) {
      this.answered = true;
      this.opportunities.delete(cue.id);
    }
  }

  private capture(w: World, cue: Suggestion): Chance {
    const target = Math.max(0, Math.round(w.time * 60) - leadTicks);
    let i = this.count - 1;
    while (i > 0 && this.tape!.ticks[i - 1] >= target) i--;
    return { id: cue.id, key: cue.key, line: cue.line, at: w.time, start: this.tape!.ticks[i] / 60 };
  }

  offer(s: Session): Readonly<Chance> | undefined {
    if (
      s.world !== this.recorded ||
      s.screen !== 'results' ||
      s.winner !== 1 ||
      s.practice ||
      !s.quick ||
      s.showdown ||
      s.replay.playing ||
      s.paused
    )
      return;
    let pick: Chance | undefined;
    let best = -Infinity;
    for (const c of this.opportunities.values()) {
      const age = s.world.time - c.at;
      if (age > 12 || age < 0) continue;
      // A Dash takes 320 ms to commit. A rival exposed with one tick left
      // on the clock cannot be caught this way.
      if ((c.key === 'dash' || c.id === 'guard') && s.reason === 'Time decision' && age < 0.32) continue;
      // Recoveries that succeeded earlier in the round are not the reason
      // for a later loss. Only show a rescue demonstrably tied to this KO.
      if (c.id === 'recover' && (s.reason !== 'flip-out' || age > 5.1)) continue;
      if (c.id === 'hook' && (s.reason !== 'ring-out' || age > 0.5)) continue;
      const score = weight[c.id] - age;
      if (score > best) {
        best = score;
        pick = c;
      }
    }
    return pick;
  }

  retry(s: Session): Session | undefined {
    const cue = this.offer(s);
    const t = this.tape;
    if (!cue || !t || !this.settings) return;
    const branch = new Session();
    if (!branch.configure(this.settings)) return;
    // Session.start advances the seed when the ring is instantiated. Create
    // the real matchup first, then mark it unranked before any combat tick.
    branch.seed = this.seed - 1;
    branch.start('singles', true, false, false, s.world.lesson);
    branch.practice = branch.guided = true;
    for (let i = 0; i < 5; i++) branch.advance(0.5);
    if (this.perfect) branch.perfect();
    branch.advance(0.3);
    const before = Math.round(cue.start * 60);
    for (let i = 0; i < this.count; i++) {
      if (
        branch.screen !== 'fight' ||
        Math.round(branch.world.time * 60) !== t.ticks[i] ||
        pose(branch.world) !== t.poses[i]
      )
        return;
      if (t.ticks[i] >= before) {
        // Takeover starts with fresh controls, never a latched old finger.
        branch.input('surge', false);
        return branch;
      }
      const step = t.steps[i];
      if (step > 0) branch.advance(step);
      else if (step === -5) branch.input('surge', false);
      else branch.input(commands[-step - 1], true);
    }
  }
}
