import assert from 'node:assert/strict';
import { DT, Session } from '../src/sim/game/session.ts';
import { defeat } from '../src/sim/combat/state.ts';
import { outcome } from '../src/ui/outcome.ts';
import { gears } from '../src/sim/data/gears.ts';
import { pilotPortrait } from '../src/ui/pilots.ts';

const s = new Session(77);
const until = (screen: string) => {
  for (let tick = 0; tick < 1000 && s.screen !== screen; tick++) s.advance(DT);
  assert.equal(s.screen, screen);
};
function end(winner: number, why = 'destruction') {
  until('fight');
  for (const f of s.world.fighters) if (f.id !== winner) defeat(s.world, f, why);
  until('finish');
  assert.equal(s.roundWinner, winner);
  const v = outcome(s);
  until(s.matchComplete ? 'results' : 'pit');
  assert.deepEqual(outcome(s), v);
  s.watch();
  assert.equal(s.replay.playing, true);
  s.replay.advance(0.04);
  assert.deepEqual(outcome(s), v);
  s.replay.stop();
  return v;
}
for (const cause of ['ring-out', 'destruction', 'flip-out', 'stall']) {
  for (const id of [-1, 0, 1]) {
    s.start('singles', true);
    const v = end(id, cause);
    assert.equal(v.name, s.world.fighters[id]?.gear.name);
    assert.equal(v.headline, id === -1 ? 'Match drawn' : id === 0 ? 'You win' : 'You lose');
    assert.equal(
      v.cause,
      id === -1
        ? 'Draw'
        : {
            'ring-out': 'Ring out',
            destruction: 'Crush KO',
            'flip-out': 'Flip KO',
            stall: 'Battery empty',
          }[cause],
    );
  }
}
s.start('team');
assert.equal(end(0).headline, 'You win round 1');
s.pit('go');
assert.equal(end(0).headline, 'You win round 2');
s.pit('go');
const upset = end(1);
assert.equal(upset.headline, 'You win');
assert.equal(upset.name, 'Your team');
assert.match(upset.line, /2–1.*Round 3/);
s.start('spectator');
assert.equal(end(1).headline, 'Round 1 winner');
s.pit('go');
assert.equal(end(1).headline, 'Match winner');
s.start('royale');
assert.equal(end(3).name, s.world.fighters[3].gear.name);
s.start('singles', true);
until('fight');
s.world.fighters[1].damage = 30;
s.world.time = 90;
until('finish');
assert.equal(outcome(s).side, 'win');
assert.equal(outcome(s).cause, 'Time up · less damage');
const portraits = new Set<string>();
const byFighter = new Map<string, string>();
for (const g of gears)
  for (const mood of ['focus', 'hurt', 'shout', 'win'] as const) {
    const portrait = pilotPortrait(g.id, mood);
    assert.doesNotMatch(portrait, /NaN|undefined/);
    const key = g.fighter + mood;
    if (byFighter.has(key)) assert.equal(portrait, byFighter.get(key), key);
    byFighter.set(key, portrait);
    portraits.add(portrait);
  }
assert.equal(portraits.size, 4 * new Set(gears.map((g) => g.fighter)).size);
console.log(
  'Pass: knockout, draw, time, team split, spectator, royale, replay consistency and',
  portraits.size,
  'pilot reactions.',
);
