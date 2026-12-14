// Matched-seed coaching study. Uses the Rookie guide as a consistent decision rule.
// A policy gets one opportunity per prompt, including any required hold.
import assert from 'node:assert/strict';
import { Session, DT } from '../src/sim/game/session.ts';
import { decisionRate } from '../src/sim/game/workshop.ts';
import { suggestion } from '../src/sim/game/guidance.ts';
import type { Command } from '../src/sim/types.ts';

function study(
  name: string,
  accepts: (key: Command, index: number, id: string) => boolean,
  lag = 0.45,
  tier = 1,
  seed = 2026,
  guided = true,
) {
  let wins = 0,
    presses = 0,
    total = 0,
    ties = 0;
  const outcomes = new Map<string, number>();
  const cues = new Map<string, number>();
  for (let i = 0; i < 100; i++) {
    const s = new Session(seed + i * 12463);
    s.configure({ gear: 1, rival: 8, tier, arena: 0 });
    s.start('singles', true);
    while (s.screen === 'launch') s.advance(DT);
    let last = '',
      wait = 0,
      offered = 0;
    for (let t = 0; t < 10000 && s.screen === 'fight'; t++) {
      const q = suggestion(s.world);
      if ((q?.id ?? '') !== last) {
        s.input('surge', false);
        last = q?.id ?? '';
        wait = lag;
      }
      wait -= DT / decisionRate(s.world, guided);
      if (q && wait <= 0) {
        if (accepts(q.key, offered, q.id)) {
          s.input(q.key, true);
          presses++;
          cues.set(q.id, (cues.get(q.id) ?? 0) + 1);
        }
        offered++;
        wait = Infinity;
      }
      s.advance(DT);
    }
    assert.equal(s.screen, 'finish');
    const outcome = (s.winner === 0 ? 'win ' : s.winner < 0 ? 'draw ' : 'loss ') + s.reason;
    outcomes.set(outcome, (outcomes.get(outcome) ?? 0) + 1);
    wins += Number(s.winner === 0);
    ties += Number(s.winner === -1);
    total += s.world.time;
  }
  console.log(name, {
    wins,
    ties,
    inputs: presses / 100,
    seconds: +(total / 100).toFixed(2),
    outcomes: Object.fromEntries(outcomes),
    cues: Object.fromEntries(cues),
  });
}
if (process.argv.includes('--rescue') || process.argv.includes('--isolate')) {
  // Keep Club timing, response delay and all non-Surge decisions fixed.
  const variants = process.argv.includes('--isolate')
    ? [['hook'], ['recover']]
    : [['hook', 'recover'], ['counter'], ['counter', 'hook', 'recover'], ['lock']];
  for (const extra of variants) {
    study(
      'Club Spin and Dash plus ' + extra.join(' '),
      (key, _, id) => key === 'spin' || key === 'dash' || extra.includes(id),
      0.45,
      2,
      0xa15b,
      false,
    );
  }
} else if (process.argv.includes('--club')) {
  // In Club the Rookie guide is off. Keep identical decision rules but
  // compare the normal assisted clock to the slower tutorial response windows.
  const club = (name: string, accepts: (key: Command) => boolean, lag: number) =>
    study(name, accepts, lag, 2, 0xa15b, false);
  club('Club Spin and Surge', (k) => k === 'spin' || k === 'surge', 0.45);
  club('Club Spin and Dash', (k) => k === 'spin' || k === 'dash', 0.45);
  club('Club all cues', () => true, 0.45);
  club('Club all cues fast', () => true, 0.25);
} else if (process.argv.includes('--holdout')) {
  // Keep the assisted clock for both tiers to isolate the opponent change.
  for (const tier of [1, 2]) {
    const label = tier === 1 ? 'Rookie' : 'Club';
    study(label + ' Spin and Surge', (k) => k === 'spin' || k === 'surge', 0.45, tier, 0xa15b);
    study(label + ' Spin and Dash', (k) => k === 'spin' || k === 'dash', 0.45, tier, 0xa15b);
    study(label + ' all cues', () => true, 0.45, tier, 0xa15b);
  }
} else {
  study('Only Signature', (key) => key === 'signature');
  study('Only Surge', (key) => key === 'surge');
  study('Surge and Signature', (key) => key === 'surge' || key === 'signature');
  study('Skip alternate cues', (_, i) => i % 2 === 0);
  study('All at 750 ms', () => true, 0.75);
  study('All at 450 ms', () => true);
  study('Only Spin and Dash', (key) => key === 'spin' || key === 'dash');
  study('Only Spin and Surge', (key) => key === 'spin' || key === 'surge');
}
