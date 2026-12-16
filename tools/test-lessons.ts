import assert from 'node:assert/strict';
import { Session } from '../src/sim/game/session.ts';
import { suggestion } from '../src/sim/game/guidance.ts';
import { command } from '../src/sim/combatResolver.ts';
import { mechanics } from '../src/sim/combat/state.ts';

function rookie(seed: number, lesson?: 1 | 2) {
  const s = new Session(seed);
  s.configure({tier:1,gear:1,rival:8});
  s.start('singles',true,false,false,lesson);
  while(s.screen==='launch') s.advance(1/60);
  return s;
}

for (const lesson of [1,2] as const) {
  let locks = 0;
  for(let seed=1; seed<=12; seed++) {
    const s = rookie(seed,lesson);
    const w = s.world, [f, rival] = w.fighters;
    const tp = mechanics(f).tp;
    s.input('surge',true);
    assert.equal(f.surgeHeld,false);
    assert.equal(mechanics(f).tp,tp);
    // Both sides have the same legal commands even at full Spirit.
    f.spirit = rival.spirit = 100;
    s.input('signature',true);
    assert.equal(f.phase,'');
    assert.equal(command(w,rival,'signature'),false);
    let sawLock = false;
    for(let i=0; i<13000 && s.screen==='fight';i++){
      const cue = suggestion(w);
      if (cue) {
        assert.notEqual(cue.key,'signature');
        if (!w.surgeReady) assert.notEqual(cue.key,'surge');
      }
      if (f.clash && !sawLock) {
        locks++;
        sawLock = true;
        if (lesson===2) {
          assert.equal(cue?.key,'surge');
          s.input('surge',true);
          assert.equal(f.surgeHeld,true);
          s.input('surge',false);
        }
      }
      assert.equal(!!w.surgeReady,lesson===2 && sawLock);
      s.advance(1/60);
    }
    assert.equal(s.career.book.matches,1);
    assert.equal(w.events.slots.some(e=>e.type==='signature'),false);
  }
  assert.ok(locks>0);
}
const full = rookie(1);
full.world.fighters[0].spirit = 100;
full.input('signature',true);
assert.equal(full.world.fighters[0].phase,'WINDUP');
console.log('Both Rookie lessons enforce symmetric commands. Full deck can cast.');
