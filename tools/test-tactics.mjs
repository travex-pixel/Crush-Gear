import assert from 'node:assert/strict';
import './test-handling.ts';
import { Session, DT } from '../src/sim/game/session.ts';
for (const mode of ['idle', 'dash', 'spin', 'smart']) {
  let won = 0,
    sig = 0,
    t = 0,
    draws = 0,
    counters = 0,
    flips = 0;
  for (let seed = 0; seed < 100; seed++) {
    const s = new Session(seed * 12851 + 505);
    s.start('singles');
    while (s.screen === 'launch') s.advance(DT);
    const w = s.world,
      [a, b] = w.fighters;
    if (mode === 'dash' || mode === 'spin') s.input(mode, true);
    for (let i = 0; i < 9000 && s.screen === 'fight'; i++) {
      if (mode === 'smart' && Math.round(w.time * 60) % 8 === 0) {
        if (a.spirit >= 100) s.input('signature', true);
        if (a.inverted || a.rim || a.clash || b.telegraph > 0) s.input('surge', true);
        else {
          s.input('surge', false);
          s.input(b.vt === 'FRONT_DASH' ? 'spin' : 'dash', true);
        }
      }
      s.advance(DT);
    }
    if (s.winner === 0) won++;
    if (s.winner === -1) draws++;
    t += w.time;
    for (let e of w.events.slots)
      if (e.actor === 0) {
        if (e.type === 'signature') sig++;
        if (e.type === 'counter') counters++;
        if (e.type === 'flip') flips++;
      }
  }
  console.log(mode, { won, sig, draws, counters, flips, t: t / 100 });
}

// Paired, reproducible controls across all builds and venues. Each player can
// press one key every 200ms of simulated time. Input sampling never consumes the fight RNG.
function paired(strategy) {
  const rounds = 120;
  const first = [],
    specials = [],
    duration = [],
    quiet = [];
  let wins = 0,
    count = 0,
    dodges = 0;
  const keys = ['dash', 'spin', 'surge', 'signature'];
  for (let i = 0; i < rounds; i++) {
    let seed = i * 5201 + 204;
    const s = new Session(seed);
    s.configure({
      gear: i % 15,
      rival: (i + 1 + Math.floor(i / 15)) % 15,
      arena: (i + Math.floor(i / 15)) % 5,
      tier: 1 + (i % 4),
    });
    s.start('singles');
    while (s.screen === 'launch') s.advance(DT);
    const w = s.world;
    const [a, b] = w.fighters;
    let cursor = 0,
      hit = false,
      sig = false,
      lastHit = 0,
      maxGap = 0;
    for (let k = 0; k < 9000 && s.screen === 'fight'; k++) {
      if (k % 12 === 0) {
        s.input('surge', false);
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const key =
          strategy === 'random'
            ? keys[seed >>> 30]
            : a.inverted || a.rim || a.clash
              ? 'surge'
              : b.telegraph && d < 5.6
                ? 'surge'
                : b.phase === 'APEX' || b.phase === 'CALLOUT'
                  ? 'spin'
                  : a.spirit >= 100 && a.damage < 81 && d < 8
                    ? 'signature'
                    : b.vt === 'FRONT_DASH' && d < 6 && !b.stun && !b.phase
                      ? 'spin'
                      : b.stun || b.phase === 'RECOVERY'
                        ? 'surge'
                        : 'dash';
        s.input(key, true);
      }
      s.advance(DT);
      while (cursor < w.events.count) {
        const e = w.events.slots[cursor++ & 255];
        if (e.type === 'evade' && !e.actor) dodges++;
        if (e.type === 'signature' && !e.actor) {
          if (!sig) specials.push(w.time);
          sig = true;
          count++;
        }
        if (e.type === 'impact' || e.type === 'clash' || e.type === 'flip') {
          if (!hit) first.push(w.time);
          hit = true;
          maxGap = Math.max(maxGap, w.time - lastHit);
          lastHit = w.time;
        }
      }
    }
    duration.push(w.time);
    quiet.push(Math.max(maxGap, w.time - lastHit));
    if (s.winner === 0) wins++;
  }
  const percentile = (items, p = 0.5) =>
    Number(items.sort((a, b) => a - b)[Math.floor(items.length * p)]?.toFixed(2));
  console.log(strategy, {
    rounds,
    wins,
    dodges,
    count,
    roundsWithSpecial: specials.length,
    first: percentile(first),
    firstSpecial: percentile(specials),
    duration: percentile(duration),
    p95LongestGap: percentile(quiet, 0.95),
  });
  return wins;
}
const randomWins = paired('random');
const tacticalWins = paired('deliberate');
assert.ok(
  tacticalWins > randomWins + 12,
  'Timing and situational choices should beat button mashing by at least ten points',
);
