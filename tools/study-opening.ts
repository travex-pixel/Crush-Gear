import { Session, DT } from '../src/sim/game/session.ts';
import { suggestion } from '../src/sim/game/guidance.ts';
import { decisionRate } from '../src/sim/game/workshop.ts';
const n = Number(process.argv[2] || 80);
const values: Record<string, number[]> = {};
const add = (name: string, val: number) => {
  (values[name] ??= []).push(val);
};
for (let i = 0; i < n; i++) {
  const s = new Session(2026 + i * 12463);
  s.configure({ gear: 1, rival: 8, tier: 1, arena: 0 });
  s.start('singles', true);
  while (s.screen === 'launch') s.advance(DT);
  const w = s.world;
  let wall = 0,
    id = '',
    delay = 0,
    first = true,
    spirit = true,
    cursor = 0,
    lock = 0,
    reversal = 0,
    last = -3,
    done = false,
    acts = 0,
    finish = true;
  for (let k = 0; k < 10000 && s.screen === 'fight'; k++) {
    const q = suggestion(w);
    if ((q?.id ?? '') !== id) {
      s.input('surge', false);
      id = q?.id ?? '';
      delay = 0.45;
    }
    const delta = DT / decisionRate(w, true);
    wall += delta;
    delay -= delta;
    if (q && delay <= 0) {
      if (first) {
        add('firstPromptAct', wall);
        first = false;
      }
      s.input(q.key, true);
      delay = Infinity;
      acts++;
    }
    s.advance(DT);
    if (spirit && w.fighters[0].spirit >= 100) {
      add('firstFull', wall);
      spirit = false;
    }
    while (cursor < w.events.count) {
      const e = w.events.slots[cursor++ & 255];
      if (e.actor !== 0) continue;
      if (e.type === 'reversal') add('reversal', wall);
      if (e.type === 'evade') last = w.time;
      if (e.type === 'impact' && w.time - last < 2) reversal++;
      if (e.type === 'impact' && e.text === 'PUNISH') lock++;
      if (e.type === 'signature' && finish) {
        finish = false;
        add('firstCast', wall);
      }
      if (e.type === 'impact' && w.fighters[0].gear.moves.includes(e.text) && !done) {
        done = true;
        add('sigConnect', wall);
      }
    }
  }
  add('win', Number(s.winner === 0));
  add('chaseHit', Number(reversal > 0));
  add('punish', Number(lock > 0));
  add('inputs', acts);
  add('wall', wall);
}
for (const [key, v] of Object.entries(values) as [string, number[]][]) {
  v.sort((a, b) => a - b);
  console.log(
    key,
    v.length,
    'mean',
    (v.reduce((a, b) => a + b) / v.length).toFixed(2),
    'median',
    v[v.length >> 1].toFixed(2),
    'p90',
    v[Math.floor(0.9 * v.length)].toFixed(2),
  );
}
