// node tools/study-balance.ts [cycles] [a-b,a-b or all] [first cycle]
// Example: node tools/study-balance.ts 20 3-13,6-14 30
// Screen the whole roster first, then validate the same pair IDs on a
// disjoint seed range. A 16-game screen alone cannot rank individual pairs.
import assert from 'node:assert/strict';
import { Session, DT } from '../src/sim/game/session.ts';
import { gears } from '../src/sim/data/gears.ts';
import { arenas } from '../src/sim/data/arenas.ts';

const start = Number(process.argv[4] ?? 0);
const cycles = Number(process.argv[2] ?? 2);
const filter = process.argv[3] === 'all' ? undefined : process.argv[3]?.split(',');
assert(Number.isSafeInteger(start) && start >= 0);
assert(Number.isSafeInteger(cycles) && cycles > 0);
const slice = gears.map(({ id }) => ({
  id, points: 0, rounds: 0, clash: 0, wins: 0, hits: 0, sig: 0, damage: 0, ring: 0, battery: 0,
}));
let draws = 0;
function battle(gear: number, rival: number, arena: number, tier: number, seed: number) {
  const s = new Session(seed);
  assert(s.configure({ gear, rival, arena, tier }));
  s.start('spectator');
  const w = s.world;
  const ids = [gear, rival];
  let cursor = 0;
  for (let i = 0; i < 7800 && s.screen !== 'finish'; i++) {
    s.advance(DT);
    while (cursor < w.events.count) {
      const e = w.events.slots[cursor++ & 255];
      if (e.actor < 0) continue;
      const row = slice[ids[e.actor]];
      if (e.type === 'clash-win') row.clash++;
      if (e.type === 'signature') row.sig++;
      if (e.type === 'impact') row.hits++;
    }
  }
  assert.equal(s.screen, 'finish');
  if (s.winner < 0) draws++;
  for (const f of w.fighters) {
    const row = slice[ids[f.id]];
    assert.equal(f.gear.id, row.id);
    assert.equal(f.tier, tier);
    assert(Number.isFinite(f.damage + f.battery + f.x + f.z));
    row.rounds++;
    row.damage += f.damage;
    row.battery += f.battery;
    if (s.winner === f.id) {
      row.points++;
      row.wins++;
      if (s.reason === 'ring-out') row.ring++;
    } else if (s.winner < 0) row.points += 0.5;
  }
  return s.winner === 0 ? 1 : s.winner < 0 ? 0.5 : 0;
}

const pairs = [];
let rounds = 0;
for (let a = 0; a < gears.length; a++) {
  for (let b = a + 1; b < gears.length; b++) {
    if (filter && !filter.includes(a + '-' + b)) continue;
    const tiers = [0, 0, 0, 0];
    for (let cycle = start; cycle < cycles + start; cycle++) {
      for (let k = 0; k < 4; k++) {
        // Mirror launch slots using the same arena, difficulty and seed.
        const seed = 7709 * a + 1579 * b + 653 * k + 19 + cycle * 814031;
        const arena = (a + b + k + cycle) % arenas.length;
        tiers[k] += battle(a, b, arena, k + 1, seed) + 1 - battle(b, a, arena, k + 1, seed);
        rounds += 2;
      }
    }
    // Score for the first-named machine. One point for a win, half for a draw.
    const p = tiers.reduce((sum, n) => sum + n, 0) / (cycles * 8);
    pairs.push({ a, b, first: gears[a].id, second: gears[b].id, p, tiers });
  }
}
if (filter) assert.equal(filter.length, pairs.length, 'Expected unique pair ids with a < b');
pairs.sort((a, b) => Math.abs(b.p - 0.5) - Math.abs(a.p - 0.5));
const stats = slice.filter(x => x.rounds)
  .map(x => ({ ...x, p: x.points / x.rounds }))
  .sort((a, b) => b.p - a.p);
const outliers = pairs.filter(x => x.p < 0.35 || x.p > 0.65).length;
const tierOutliers = pairs.flatMap(x => x.tiers)
  .filter(points => points < 0.35 * cycles * 2 || points > 0.65 * cycles * 2).length;
console.log(JSON.stringify({ start, cycles, rounds, draws, outliers, tierOutliers, stats, pairs }));
