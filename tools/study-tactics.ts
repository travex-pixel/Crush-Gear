// Fixed seeds and visible cues only. Each policy can be run against an archived
// src/sim checkout. No assumptions about how people will actually play.
import { Session, DT } from '../src/sim/game/session.ts';
import { decisionRate } from '../src/sim/game/workshop.ts';
import { suggestion } from '../src/sim/game/guidance.ts';
import type { Command } from '../src/sim/types.ts';
import assert from 'node:assert/strict';
const count = Number(process.argv[2] || 100),
  pool = process.argv[3] || 'rookie';
assert(Number.isSafeInteger(count) && count > 0);
assert(['rookie', 'club', 'mixed', 'full', 'holdout'].includes(pool));
const paired: number[][] = [];
const keys: Command[] = ['dash', 'spin', 'surge', 'signature'];
const policies = process.argv.slice(4);
for (const policy of policies.length ? policies : ['idle', 'random', 'cycle', 'read', 'hand']) {
  assert(
    ['read', 'hand', 'live', 'dodge', 'idle', 'cycle', 'barrage', 'random', 'rhythm'].includes(
      policy,
    ),
  );
  const outcome: number[] = [];
  let wins = 0,
    draws = 0,
    inputs = 0,
    total = 0,
    locks = 0,
    hits = 0,
    casts = 0,
    responses = 0,
    unavailable = 0;
  const times: number[] = [];
  for (let i = 0; i < count; i++) {
    const fresh = pool !== 'rookie';
    const seed =
      pool === 'holdout' ? 7797253 + i * 97813 : fresh ? 119387 + i * 31469 : 2026 + i * 12463;
    const s = new Session(seed);
    const full = pool === 'full';
    const mixed = pool === 'mixed';
    const gear = full ? i % 27 : mixed ? [1, 8, 2, 4, 6, 10, 11, 12, 13, 14][i % 10] : 1;
    const rival = full
      ? (gear + 1 + (Math.floor(i / 27) % 26)) % 27
      : mixed
        ? [8, 1, 10, 2, 12, 11, 13, 14, 6, 4][i % 10]
        : 8;
    assert(
      s.configure({
        gear,
        rival,
        tier: full ? 1 + (i % 4) : pool === 'club' ? 2 : 1,
        arena: full ? i % 5 : mixed ? Math.floor(i / 2) % 5 : 0,
      }),
    );
    s.start('singles', true);
    while (s.screen === 'launch') s.advance(DT);
    const w = s.world,
      f = w.fighters[0];
    let randomSeed = i * 5201 + 204;
    function randomKey() {
      randomSeed = (Math.imul(1664525, randomSeed) + 1013904223) >>> 0;
      return keys[randomSeed >>> 30];
    }
    const guided = s.settings.tier === 1;
    let nextTap = 0;
    let prev = '',
      delay = 0,
      cursor = 0,
      reserve = policy === 'hand' ? randomKey() : keys[0],
      first = false;
    function press(key: Command) {
      s.input(key, true);
      inputs++;
    }
    for (let k = 0; k < 12000 && s.screen === 'fight'; k++) {
      const clock = DT / decisionRate(w, guided);
      if (policy === 'read' || policy === 'hand' || policy === 'live' || policy === 'dodge') {
        let q = suggestion(w);
        if (policy === 'dodge' && q?.id === 'block') q = undefined;
        if ((q?.id ?? '') !== prev) {
          prev = q?.id ?? '';
          s.input('surge', false);
          delay = 0.45;
        }
        delay -= policy === 'live' ? DT : clock;
        if (q && delay <= 0) {
          responses++;
          // Rotating hand prototype: 3 face-up actions, 1 in reserve.
          // Rescues and locks remain freely available in either scheme.
          const free = f.clash > 0 || f.inverted > 0 || f.rim > 0;
          if (policy === 'hand' && !free && q.key === reserve) unavailable++;
          else {
            press(q.key);
            if (!free) reserve = q.key;
          }
          delay = Infinity;
        }
      } else if (policy === 'rhythm') {
        // Match default decision assist for a player tapping every 200 ms of wall time.
        nextTap -= clock;
        if (nextTap <= 0) {
          s.input('surge', false);
          press(randomKey());
          nextTap += 0.2;
        }
      } else if ((policy === 'random' || policy === 'cycle') && k % 12 === 0) {
        s.input('surge', false);
        press(policy === 'random' ? randomKey() : keys[(k / 12) % 4]);
      } else if (policy === 'barrage' && k % 6 === 0) {
        s.input('surge', false);
        for (const cmd of keys) press(cmd);
      }
      s.advance(DT);
      while (cursor < w.events.count) {
        const e = w.events.slots[cursor++ & 255];
        if (e.actor !== 0) continue;
        if (e.type === 'clash-win') locks++;
        if (e.type === 'signature') {
          casts++;
          if (!first) {
            times.push(w.time);
            first = true;
          }
        }
        if (e.type === 'impact' && e.target === 1) hits++;
      }
    }
    assert.equal(s.screen, 'finish');
    outcome.push(Number(s.winner === 0));
    if (s.winner === 0) wins++;
    if (s.winner < 0) draws++;
    total += w.time;
  }
  times.sort((a, b) => a - b);
  const result = {
    pool,
    policy,
    count,
    wins,
    draws,
    commands: +(inputs / count).toFixed(1),
    seconds: +(total / count).toFixed(1),
    locks,
    hits,
    casts,
    firstCast: times[times.length >> 1]?.toFixed(1),
    responses,
    unavailable,
  };
  console.log(JSON.stringify(result));
  if (paired.length) {
    const other = paired[0];
    const extra = outcome.filter((win, i) => win && !other[i]).length;
    const lost = outcome.filter((win, i) => !win && other[i]).length;
    const delta = (extra - lost) / count;
    const margin =
      1.96 * Math.sqrt(Math.max(0, ((extra + lost) / count - delta * delta) / (count - 1)));
    if (count > 1)
      console.log(
        JSON.stringify({
          policy,
          versus: policies[0] ?? 'idle',
          extra,
          lost,
          difference: delta,
          approx95: [delta - margin, delta + margin],
        }),
      );
  }
  paired.push(outcome);
}
