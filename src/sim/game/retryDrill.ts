import type { Session } from './session.ts';
import type { Chance } from './secondChance.ts';
import type { Command } from '../types.ts';
import { suggestion } from './guidance.ts';

const lessons: Record<string, [string, string]> = {
  recover: ['Hold Surge when flipped', 'Back on your wheels!'],
  hook: ['Tap Surge at the rim', 'Rim save!'],
  lock: ['Hold Surge in the lock', 'Lock won!'],
  beat: ['Hold Surge, tap on gold', 'Showdown won!'],
  duel: ['Match their Signature', 'Showdown won!'],
  evade: ['Spin as they charge', 'Sidestep timed!'],
  counter: ['Surge on the charge', 'Counter hit!'],
  block: ['Surge to brace', 'Finisher blocked!'],
  guard: ['Spin to deflect', 'Deflected!'],
  punish: ['Dash into the opening', 'Return hit!'],
  flank: ['Dash into their side', 'Flank hit!'],
};

export function objective(cue: Readonly<Chance>) {
  return lessons[cue.id]?.[0] ?? cue.line;
}

/** A short, unranked attempt. A button press alone does not complete it. */
export class RetryDrill {
  readonly cue: Readonly<Chance>;
  private cursor: number;
  private attempted = false;
  private until: number;
  success = '';
  readonly restore: () => void;
  constructor(cue: Readonly<Chance>, cursor: number, restore: () => void) {
    this.cue = cue;
    this.cursor = cursor;
    this.restore = restore;
    this.until = cue.at + (cue.id === 'recover' ? 5.5 : cue.id === 'duel' ? 4 : 2.7);
  }
  press(s: Session, key: Command) {
    if (this.cue.key === key && suggestion(s.world)?.id === this.cue.id) this.attempted = true;
  }
  step(s: Session) {
    const w = s.world,
      bus = w.events,
      id = this.cue.id;
    while (this.cursor < bus.count) {
      const e = bus.slots[this.cursor++ & 255];
      if (!this.attempted || this.success || e.actor !== 0) continue;
      const earned =
        (id === 'recover' && e.type === 'recover') ||
        (id === 'hook' && e.type === 'save') ||
        (id === 'evade' && e.type === 'evade') ||
        (id === 'block' && e.type === 'block' && e.value > 0) ||
        (id === 'guard' && (e.type === 'grind' || e.type === 'impact') && e.text === 'DEFLECTION') ||
        (id === 'counter' && e.type === 'impact' && e.text === 'COUNTER RAM') ||
        ((id === 'lock' || id === 'beat' || id === 'duel') && e.type === 'clash-win') ||
        ((id === 'flank' || id === 'punish') && e.type === 'impact' && e.target === 1);
      if (earned) {
        this.success = lessons[id][1];
        this.until = w.time + 0.65;
      }
    }
    if (s.screen !== 'fight' || w.time >= this.until) {
      this.restore();
      s.drillReport = this.success || objective(this.cue);
      s.drillWon = !!this.success;
    }
  }
}
