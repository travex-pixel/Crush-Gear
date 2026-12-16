import { medals } from '../sim/game/career.ts';
import { canSwap } from '../sim/game/workshop.ts';
import { gears } from '../sim/data/gears.ts';
import type { Gear, Settings, Mode } from '../sim/types.ts';
import type { Session } from '../sim/game/session.ts';
import { modes, wheels, biases, level, countLabel, btn, choices } from './menu.ts';

export { installDriveBench } from './driveBench.ts';

export function trophyRoom(s: Session) {
  const book = s.career.book;
  const next = gears.findIndex((_,i) => !book.collection.includes(i) && i !== s.settings.gear);
  const prize = next < 0 ? gears.findIndex((_,i) => !book.collection.includes(i)) : next;
  return (
    '<h2>Trophy room</h2><p>Earn a perfect launch, a Spin-to-Dash reversal and a Signature hit. Medals count even on a loss.</p><p>' +
    countLabel(book.wins, 'win') +
    ' · ' +
    countLabel(book.matches, 'fight') +
    ' · ' +
    book.bestStreak +
    ' best streak</p><p>' +
    (book.bestTime
      ? 'Fastest win ' + book.bestTime.toFixed(2) + ' s · Best score ' + book.bestRating
      : 'Win a match to collect a tuned rival machine.') +
    '</p><div class="medals">' +
    medals
      .map(
        (name) =>
          '<span class="' + (book.medals.includes(name) ? 'won' : '') + '">' + name + '</span>',
      )
      .join('') +
    '</div><b>Prize machines · ' +
    book.collection.length +
    ' / ' +
    gears.length +
    '</b>' +
    (prize < 0 ? '<b>All prize builds collected!</b>' :
      btn('hunt:' + prize, 'Challenge ' + gears[prize].name + ' →')) +
    book.collection.map((i) => btn('use:' + i, gears[i].name + ' · Equip')).join('')
  );
}

const modenames: Mode[] = ['singles', 'team', 'royale', 'coach', 'spectator'];

export function settingsPane(
  tab: 'parts' | 'tune' | 'rules',
  cfg: Settings,
  gear: Gear,
  owner: Gear,
  split: boolean,
) {
  const name = gear.name;
  const tuned = cfg.swap || gear !== owner || (cfg.decal && cfg.decal !== 'stock') || cfg.paint;
  if (tab === 'parts')
    return `<div class="settings-pane parts-pane">
 <div>${btn('explode', split ? 'Assemble' : 'Explode')}${btn('stock', 'Restore stock')}</div>
 <small>${name} · ${tuned ? 'Custom kit' : 'Stock kit'}</small>
 ${
   canSwap(gear)
     ? `<div>${choices('kit', { stock: gear.id === 'phoenix' ? 'Trident + wing' : 'Wedge rollers', swap: gear.id === 'phoenix' ? 'Wedge rollers' : 'Trident + wing' }, cfg.swap ? 'swap' : 'stock')}</div>
 <p>${!cfg.swap ? 'Swap the weapon assembly to test a hybrid.' : gear.id === 'phoenix' ? '+9% power · −9% speed · no rim save' : '+9% speed · −9% power · rim save'}</p>`
     : '<p>' + gear.weapon.replaceAll('_', ' ') + '</p>'
 }
 <small>Paint</small><div>${choices('paint', { '0': 'Factory', '1': 'I', '2': 'II', '3': 'III' }, String(cfg.paint ?? 0))}</div>
 <div>${btn('tab:tune', 'Wheels & VT')}${btn('tune-drive', 'Motor & chassis')}${btn('codes', 'Build code')}</div></div>`;
  if (tab === 'tune')
    return `<div class="settings-pane"><small>Wheels</small><div>${choices('setwheel', wheels, cfg.wheel)}</div>
 <p>${{ NORMAL_BALANCED: 'Neutral grip and acceleration', HIGH_SPEED_SPIKE: '+21% top speed · reduced traction', WIDE_GRIP: 'More grip · lower top speed' }[cfg.wheel]}</p>
 <small>Battery position</small><div>${choices('setvt', biases, cfg.vt)}</div>
 <small>Finisher</small><div>${owner.moves.map((m, i) => `<button data-do="move:${i}" aria-pressed="${i === cfg.move}">${m}</button>`).join('')}</div>
 ${btn('codes', 'Import / export build', 'textkey')}</div>`;
  return `<div class="settings-pane"><small>Match format</small><div class="formats">${modenames.map((m) => `<button aria-pressed="${m === cfg.mode}" data-do="mode:${m}">${modes[m]}</button>`).join('')}</div><small>Rival level</small><div>${level.map((l, i) => `<button data-do="level:${i + 1}" aria-pressed="${cfg.tier === i + 1}">${l}</button>`).join('')}</div>${cfg.mode === 'spectator' ? '<small>Playback speed</small><div>' + choices('speed', { '0.5': '½×', '1': '1×', '2': '2×' }, String(cfg.speed)) + '</div>' : ''}</div>`;
}
