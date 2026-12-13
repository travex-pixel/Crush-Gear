import assert from 'node:assert/strict';
import { DT, Session } from '../src/sim/game/session.ts';
import { canRimSave } from '../src/sim/combat/state.ts';
import { customGear, decisionRate } from '../src/sim/game/workshop.ts';
import { gears } from '../src/sim/data/gears.ts';
import { support } from '../src/sim/physics/contact.ts';
import { fixture } from '../src/qa.ts';
import type { Actions } from '../src/ui/actions.ts';

for (const gear of [1, 8]) {
  const s = new Session(555);
  const rival = gear === 1 ? 8 : 1;
  assert.ok(s.configure({ gear, rival, swap: true, paint: 3 }));
  s.garage();
  const stock = gears[gear];
  const hybrid = s.world.fighters[0].gear;
  assert.equal(hybrid, customGear(stock, true));
  assert.equal(hybrid.weapon, gears[rival].weapon);
  assert.notEqual(hybrid.mass, stock.mass);
  assert.notEqual(hybrid.speed, stock.speed);
  assert.equal(hybrid.moves, stock.moves);
  s.start('singles', true);
  const [p, r] = s.world.fighters;
  assert.equal(p.gear, hybrid);
  assert.equal(r.gear, gears[rival]);
  assert.equal(canRimSave(p), gear === 8);
  assert.notEqual(support(p, 0.5), support({ ...p, gear: stock }, 0.5));
  assert.equal(s.replay.view.fighters[0].gear, hybrid);
  r.x = p.x + 4;
  r.telegraph = 0.25;
  assert.ok(decisionRate(s.world) < 1);
  p.ai = true;
  assert.equal(decisionRate(s.world), 1);
  assert.equal(s.configure({ paint: 4 }), false);
  assert.equal(s.configure({ gear: 0, swap: true }), false);
  assert.ok(s.configure({ gear: 0 }));
  assert.equal(s.settings.swap, false);
  assert.equal(s.settings.paint, 0);
}
console.log('Hybrid reach, mass, saves, replay identity, decision assist and build validation passed.');
for (const key of [
  'phoenix',
  'sword',
  'gaiki',
  'dragon',
  'converge',
  'showdown',
  'lock',
  'rim',
  'perfect',
  'zenith',
  'victory',
  'defeat',
  'spectator',
]) {
  const s = new Session(0);
  const a = { start: (mode, quick) => s.start(mode, quick) } as Actions;
  const held = fixture(key, s, a, () => {});
  const [p, r] = s.world.fighters;
  if (['defeat', 'victory'].includes(key)) {
    assert.equal(s.screen, 'results');
    assert.equal(s.winner, Number(key === 'defeat'));
  } else if (key === 'spectator') {
    assert.ok(p.ai && r.ai);
    assert.equal(s.screen, 'fight');
  } else {
    assert.ok(held);
    if (key === 'rim') {
      assert.ok(p.rim > 0);
      s.input('surge', true);
      assert.ok(p.saveUsed && !p.rim);
    } else if (key === 'perfect') assert.ok(p.perfect);
    else if (key === 'zenith') assert.equal(r.ko, 'ring-out');
    else if (['lock', 'converge', 'showdown'].includes(key)) {
      assert.ok(p.clash && r.clash);
      s.input('surge', true);
      for (let i = 0; i < 210; i++) s.advance(DT);
      assert.equal(p.clash, 0);
    } else {
      const owner = key === 'gaiki' || key === 'dragon' ? r : p;
      assert.equal(owner.phase, key === 'sword' ? 'CALLOUT' : 'APEX');
    }
  }
}
console.log('13 deterministic presentation checkpoints passed.');
