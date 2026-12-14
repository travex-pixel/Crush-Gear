import type { SimEvent } from '../events.ts';
import type { Settings, World } from '../types.ts';
import { gears } from '../data/gears.ts';

// The full roster stays available for free practice. A win over a rival
// adds a ready-to-race build to the player's personal collection.
export interface RecordBook {
  matches: number;
  wins: number;
  streak: number;
  bestStreak: number;
  bestTime: number;
  medals: string[];
  collection: number[];
  bestRating: number;
}
export const recordBook = (): RecordBook => ({
  matches: 0,
  wins: 0,
  streak: 0,
  bestStreak: 0,
  bestTime: 0,
  medals: [],
  collection: [0],
  bestRating: 0,
});
export const medals = [
  'Perfect launch',
  'Turnaround',
  'Lock breaker',
  'Claw save',
  'Hat trick',
  'Cup champion',
  'Reversal',
  'Signature hit',
  'Back on wheels',
];
export function tuning(gear: number): Partial<Settings> {
  const pilot = gears[gear].personality;
  return {
    gear,
    move: gears[gear].moves.length - 1,
    vt: ['adaptive', 'spinner', 'flanker', 'vault'].includes(pilot) ? 'REAR_SPIN' : 'FRONT_DASH',
    wheel: ['striker', 'draft', 'stealth'].includes(pilot) ? 'HIGH_SPEED_SPIKE' : 'WIDE_GRIP',
  };
}
export class Career {
  book = recordBook();
  earned: string[] = [];
  acquired = -1;
  counters = 0;
  cleanHits = 0;
  reversals = 0;
  recoveries = 0;
  locks = 0;
  saves = 0;
  perfects = 0;
  strikes = 0;
  duration = 0;
  rating = 0;
  private cursor = 0;
  restore(b: RecordBook) {
    if (!b) return;
    for (const k of ['matches', 'wins', 'streak', 'bestStreak', 'bestTime', 'bestRating'] as const)
      if (Number.isFinite(b[k]) && b[k] >= 0) this.book[k] = b[k];
    if (Array.isArray(b.medals)) this.book.medals = medals.filter((x) => b.medals.includes(x));
    if (Array.isArray(b.collection))
      this.book.collection = gears.flatMap((_, i) => (!i || b.collection.includes(i) ? [i] : []));
  }
  reset(w: World) {
    this.acquired = -1;
    this.earned.length = 0;
    this.counters =
      this.reversals =
      this.recoveries =
      this.cleanHits =
      this.locks =
      this.saves =
      this.perfects =
      this.strikes =
      this.duration =
      this.rating =
        0;
    this.cursor = w.events.count;
  }
  private observe(e: SimEvent) {
    if (e.actor !== 0) return;
    switch (e.type) {
      case 'reversal':
        this.reversals++;
        break;
      case 'recover':
        if (e.value) this.recoveries++;
        break;
      case 'counter':
        this.counters++;
        break;
      case 'impact':
        if (e.target >= 0) {
          this.cleanHits++;
          if (gears.some((g) => g.moves.includes(e.text))) this.strikes++;
        }
        break;
      case 'clash-win':
        this.locks++;
        break;
      case 'save':
        this.saves++;
        break;
      case 'perfect':
        this.perfects++;
        break;
    }
  }
  follow(w: World) {
    const bus = w.events;
    for (let i = Math.max(this.cursor, bus.count - 256); i < bus.count; i++)
      this.observe(bus.slots[i & 255]);
    this.cursor = bus.count;
  }
  endRound(w: World, winner: number, final: boolean, champion: boolean) {
    this.follow(w);
    this.duration += w.time;
    if (!final) return;
    const b = this.book;
    b.matches++;
    const won = winner === 0;
    b.streak = won ? b.streak + 1 : 0;
    b.bestStreak = Math.max(b.streak, b.bestStreak);
    if (won) {
      b.wins++;
      if (!b.bestTime || this.duration < b.bestTime) b.bestTime = this.duration;
      const rival = gears.indexOf(w.fighters[1].gear);
      if (!b.collection.includes(rival)) {
        this.acquired = rival;
        b.collection.push(rival);
      }
    }
    this.rating = Math.min(
      100,
      Math.round(
        (won ? 45 : 15) +
          Math.min(25, (this.cleanHits * 3) / w.round) +
          Math.min(20, (this.counters * 7 + this.locks * 9 + this.saves * 12) / w.round) +
          Math.min(10, this.perfects * 5 + this.strikes * 6) +
          Math.max(0, 10 - w.fighters[0].damage / 10),
      ),
    );
    b.bestRating = Math.max(b.bestRating, this.rating);
    [this.perfects, this.counters, this.locks, this.saves, b.streak >= 3, champion, this.reversals, this.strikes, this.recoveries].forEach(
      (condition, i) => {
        if (condition && !b.medals.includes(medals[i])) {
          this.earned.push(medals[i]);
          b.medals.push(medals[i]);
        }
      },
    );
  }
}
