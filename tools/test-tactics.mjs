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
