import type { Session } from '../sim/game/session.ts';
import { casting, gearIndex } from './machineCard.ts';
import { outcome } from './outcome.ts';

const flag = document.getElementById('verdict')!;
const crown =
  '<svg viewBox="0 0 34 24" fill="currentColor" aria-hidden="true"><path d="M1 4l10 6 6-10 6 10 10-6-5 14H6zm5 16h22v3H6z"/></svg>';

export function showVerdict(s: Session, scene: string) {
  flag.hidden = scene !== 'finish' && scene !== 'replay';
  if (flag.hidden) return;
  const result = outcome(s);
  const replay = scene === 'replay';
  const hero = result.victor ? casting(gearIndex(result.victor.id)) : '';
  flag.dataset.side = result.side;
  const main = result.name ? `${result.name} wins` : 'Draw';
  const reel = s.replay.isBest ? 'Best play' : 'Replay';
  flag.innerHTML = replay
    ? `<div><small><em>${reel}</em> ${result.headline}</small>
       <b>${result.name ? result.identity + ' · ' + main : 'No winner'}</b></div>
       <i id="tapeProgress"></i>`
    : `${hero}<div><small>${result.victor ? crown : ''}${result.headline}</small>
       <b>${main}</b><span>${result.line}</span></div>`;
}
