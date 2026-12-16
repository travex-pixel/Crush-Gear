import type { Command } from '../sim/types.ts';
import type { SimEvent } from '../sim/events.ts';
import type { Suggestion } from '../sim/game/guidance.ts';

const storageKey = 'cg.rookie.lessons.v1';
const commands: Command[] = ['dash', 'spin', 'surge', 'signature'];
const short: Record<string, string> = {
  flank: 'Dash the flank!',
  punish: 'Opening · Dash!',
  guard: 'Spin to deflect!',
  evade: 'Spin to dodge!',
  counter: 'Surge to counter!',
  finish: 'Signature ready!',
};

// A lesson is learned only when the sim acknowledges a prompted input. Merely
// watching the pilot or a replay never counts. Short reminders remain available.
export class Guidance {
  private learned = 0;
  private pending = '';
  private counts: Record<string, number> = {};
  private last = '';
  private shown = '';
  private readonly reminders = 'cg.rookie.reminders.v1';
  private save = !new URLSearchParams(location.search).has('qa');

  constructor() {
    if (this.save) {
      try {
        const counts = JSON.parse(localStorage.getItem(this.reminders) || '{}');
        if (counts && typeof counts === 'object') this.counts = counts;
        this.learned = Number(localStorage.getItem(storageKey)) & 15;
      } catch {
        /* private browsing */
      }
    }
  }
  get count() {
    return commands.filter((_, i) => this.learned & (1 << i)).length;
  }
  private remember(mask: number) {
    if (this.learned === mask) return;
    this.learned = mask;
    if (this.save) {
      try {
        localStorage.setItem(storageKey, String(mask));
      } catch {
        /* session only */
      }
    }
  }
  // Count distinct presentations, never frames. Keep the timing cue on
  // the control after the text retires so a repeat player can still react.
  reminder(message: string) {
    if (this.last === message) return this.shown;
    this.last = message;
    this.shown = '';
    if (!message || this.counts[message] >= 2) return '';
    this.shown = message;
    this.counts[message] = this.counts[message] === 1 ? 2 : 1;
    if (this.save) {
      try { localStorage.setItem(this.reminders, JSON.stringify(this.counts)); } catch {}
    }
    return message;
  }
  reset() {
    this.counts = {};
    this.last = this.shown = '';
    if (this.save) {
      try { localStorage.removeItem(this.reminders); } catch {}
    }
    this.pending = '';
    this.remember(0);
  }
  line(cue: Suggestion) {
    const done = this.learned & (1 << commands.indexOf(cue.key));
    return done && short[cue.id] ? short[cue.id] : cue.line;
  }
  input(key?: Command, cue?: Suggestion) {
    this.pending = cue && key === cue.key ? cue.id : '';
  }
  acknowledge(e: SimEvent) {
    if (e.actor !== 0) return;
    const id = this.pending;
    let key: Command;
    let feedback: string;
    if ((id === 'punish' || id === 'flank') && e.type === 'telegraph') {
      key = 'dash';
      feedback = 'Dash · Charging!';
    } else if (id === 'evade' && e.type === 'evade') {
      key = 'spin';
      feedback = 'Sidestep!';
    } else if (id === 'guard' && (e.type === 'grind' || e.type === 'impact') && e.text === 'DEFLECTION') {
      key = 'spin';
      feedback = 'Charge deflected!';
    } else if (id === 'block' && e.type === 'block' && e.value) {
      key = 'surge';
      feedback = 'Blocked! +1 TP';
    } else if (id === 'counter' && e.type === 'counter') {
      key = 'surge';
      feedback = 'Counter armed · Spirit rising!';
    } else if ((id === 'beat' || id === 'lock') && e.type === 'clash-win') {
      key = 'surge';
      feedback = 'Lock won!';
    } else if ((id === 'recover' && e.type === 'recover') || (id === 'hook' && e.type === 'save')) {
      key = 'surge';
      feedback = 'Back in the fight!';
    } else if ((id === 'duel' || id === 'finish') && e.type === 'signature') {
      key = 'signature';
      feedback = '';
    } else return;
    this.pending = '';
    this.remember(this.learned | (1 << commands.indexOf(key)));
    return feedback;
  }
}
