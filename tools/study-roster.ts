// node tools/study-roster.ts [seed offset]
// Every pair faces each other twice per AI tier, in both slot orders.
// Each pairing keeps its arena and seed when swapping sides. The sessions
// still use ordinary spectator launch, move selection and combat logic.
import assert from 'node:assert/strict';
import { Session, DT } from '../src/sim/game/session.ts';
import { gears } from '../src/sim/data/gears.ts';
import { arenas } from '../src/sim/data/arenas.ts';

const offset = Number(process.argv[2] ?? 0);
assert(Number.isSafeInteger(offset), 'Expected an integer seed offset');
const stats = gears.map(({ id }) => ({
  id,
  rounds: 0,
  wins: 0,
  seconds: 0,
  casts: 0,
  connected: 0,
}));
const reasons: Record<string, number> = {};
const slotWins = [0, 0];
let rounds = 0,
  seconds = 0;
function battle(gear: number, rival: number, arena: number, tier: number, seed: number) {
  const s = new Session(seed);
  assert(s.configure({ gear, rival, arena, tier }));
  s.start('spectator');
  const w = s.world;
  const ids = [gear, rival];
  const pending = [false, false];
  let cursor = 0;
  for (let i = 0; i < 7800 && s.screen !== 'finish'; i++) {
    s.advance(DT);
    while (cursor < w.events.count) {
      const e = w.events.slots[cursor++ & 255];
      assert.equal(e.serial, cursor);
      if (e.actor < 0) continue;
      const row = stats[ids[e.actor]];
      if (e.type === 'signature') {
        row.casts++;
        pending[e.actor] = true;
      }
      // Count a connected move once, including multi-contact moves.
      if (e.type === 'impact' && pending[e.actor] && gears[ids[e.actor]].moves.includes(e.text)) {
        row.connected++;
        pending[e.actor] = false;
      }
    }
  }
  const match = [gear, rival, arena, tier, seed].join('/');
  assert.equal(s.screen, 'finish', match);
  for (const f of w.fighters) {
    const row = stats[ids[f.id]];
    assert.equal(f.gear.id, row.id, match);
    assert(Number.isFinite(f.x + f.z + f.y + f.yaw + f.rpm + f.damage + w.time), match);
    row.rounds++;
    row.seconds += w.time;
    if (s.winner === f.id) {
      row.wins++;
      slotWins[f.id]++;
    }
  }
  reasons[s.reason] = (reasons[s.reason] ?? 0) + 1;
  rounds++;
  seconds += w.time;
}

for (let a = 0; a < gears.length; a++) {
  for (let b = a + 1; b < gears.length; b++) {
    for (let k = 0; k < 4; k++) {
      const seed = 7709 * a + 1579 * b + 653 * k + 19 + offset;
      const arena = (a + b + k) % arenas.length;
      battle(a, b, arena, k + 1, seed);
      battle(b, a, arena, k + 1, seed);
    }
  }
}
console.table(
  stats.map(({ id, rounds, wins, seconds, casts, connected }) => ({
    id,
    rounds,
    wins,
    winPct: +((100 * wins) / rounds).toFixed(1),
    meanSeconds: +(seconds / rounds).toFixed(1),
    casts,
    connected,
  })),
);
console.log({ offset, rounds, meanSeconds: +(seconds / rounds).toFixed(2), reasons, slotWins });
