import { suggestion } from '../src/sim/game/guidance.ts';
import assert from 'node:assert/strict';
import { Session, DT } from '../src/sim/game/session.ts';
import { tuning } from '../src/sim/game/career.ts';
import { gears } from '../src/sim/data/gears.ts';
import { validBuild } from '../src/sim/game/tournament.ts';

const game = new Session(1777);
game.configure({ tier: 1 }); // Match the Quick Battle preset.
for (let i = 0; i < gears.length; i++) assert.ok(validBuild({ ...game.settings, ...tuning(i) }));
function complete(engage: boolean) {
  for (let i = 0; i < 20000 && game.screen !== 'results'; i++) {
    if (engage && game.screen === 'launch' && game.remaining < 0.3) game.perfect();
    if (engage && game.screen === 'fight' && i % 12 === 0) {
      // Take the actual offered action, leaving the pilot alone between plays.
      const action = suggestion(game.world);
      game.input('surge', false);
      if (action) game.input(action.key, true);
    }
    if (game.screen === 'pit') game.pit('go');
    game.advance(DT);
  }
  assert.equal(game.screen, 'results');
}
game.seed = 1777;
game.start('singles', true);
complete(true);
assert.equal(game.winner, 0);
const book = game.career.book;
assert.equal(book.matches, 1);
assert.equal(book.wins, 1);
assert.ok(book.medals.includes('Perfect launch'));
assert.ok(book.collection.includes(game.settings.rival));
assert.equal(book.bestTime, game.world.time);
const restored = new Session();
restored.career.restore(JSON.parse(JSON.stringify(book)));
assert.deepEqual(restored.career.book, book);
game.watch();
while (game.replay.playing) game.advance(DT);
game.start('spectator');
complete(false);
assert.deepEqual(book, restored.career.book, 'watching or replaying must not change records');
game.seed = 1777;
game.start('singles', true);
complete(false);
assert.equal(game.winner, 1);
assert.equal(book.streak, 0);
assert.equal(book.bestStreak, 1);
assert.equal(book.matches, 2);
assert.equal(book.wins, 1);
console.log(
  'Quick finishes, trophy persistence, reward builds, rematch and spectator isolation passed.',
);
