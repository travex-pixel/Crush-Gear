import type { Session } from '../sim/game/session.ts';

const causes: Record<string, string> = {
  'ring-out': 'Ring out',
  'flip-out': 'Flip KO',
  destruction: 'Crush KO',
  stall: 'Battery empty',
  'Time decision': 'Time up · less damage',
};

// Always use the adjudicated result, even while the renderer is rewinding.
// 'winner' belongs to the series on the last screen. A team can win the
// series after losing bout three, so never credit that KO to the other side.
export function outcome(s: Session) {
  const match = s.matchComplete;
  const watching = s.settings.mode === 'spectator';
  const team = s.settings.mode === 'team';
  const round = s.world.round;
  const id = s.winner;
  const victor = s.winningGear;

  const series = match && (team || round > 1);
  const cause = causes[s.reason] || s.reason;
  const score = s.wins.slice(0, 2).join('–');
  const side = id < 0 ? 'draw' : watching ? 'watch' : id === 0 ? 'win' : 'loss';

  const scope = match ? 'Match' : 'Round ' + round;
  const headline =
    side === 'draw'
      ? scope + ' drawn'
      : watching
        ? scope + ' winner'
        : (id === 0 ? 'You win' : 'You lose') + (match ? '' : ' round ' + round);
  const name = team && match && victor ? (id === 0 ? 'Your team' : 'Rival team') : victor?.name;
  const roundResult = s.roundWinner < 0 ? 'Draw' : s.world.fighters[s.roundWinner].gear.name + ' wins';
  const detail =
    series && s.roundWinner !== id
      ? 'Round ' + round + ' · ' + roundResult
      : id < 0
        ? 'No winner'
        : cause;
  const identity = !victor
    ? ''
    : watching
      ? 'P' + (id + 1)
      : id === 0
        ? 'You'
        : s.settings.mode === 'royale'
          ? 'Rival ' + id
          : 'Rival';
  const line = series ? 'Match ' + score + '  /  ' + detail : detail;
  return { side, match, watching, name, headline, victor, identity, scope, line, score, cause };
}
