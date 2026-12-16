import { changePack, isServer, modelSource, restorePack } from '../render/gearPack.ts';
import { ReplayClip } from './replayClip.ts';
import { pilotPortrait, pilotLine } from './pilots.ts';
import { assemble, canSwap } from '../sim/game/workshop.ts';
import { gears } from '../sim/data/gears.ts';
import { arenas } from '../sim/data/arenas.ts';
import { stages } from '../sim/game/tournament.ts';
import { medals, tuning } from '../sim/game/career.ts';
import type { Session } from '../sim/game/session.ts';
import type { SimEvent } from '../sim/events.ts';
import type { Mode, Settings } from '../sim/types.ts';
import type { Actions } from './actions.ts';
import { asset } from '../render/assetManifest.ts';
import type { Exhibit } from '../render/showroom.ts';
import { FightDeck } from './fightDeck.ts';
import { casting, catalog, gearIndex } from './machineCard.ts';
import { objective } from '../sim/game/retryDrill.ts';
import { showVerdict } from './verdict.ts';
import { outcome } from './outcome.ts';
import '../styles/guidance.css';
import '../styles/podium.css';
import '../styles/opener.css';
import '../styles/tactics.css';

const $ = (id: string) => document.getElementById(id)!;
const icon = (path: string) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg>`;
const icons = {
  back: icon('M21 12H3l8-8M3 12l8 8'),
  options: icon('M2 6h5m4 0h11M2 18h11m4 0h5M9 3v6m6 6v6'),
  garage: icon('M13 4a6 6 0 0 0-2 7L3 19l2 2 8-8a6 6 0 0 0 7-7l-4 4-3-3 3-4z'),
  tour: icon('M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 6 5 6m11-6h4q0 6-5 6m-5 4v5m-5 1h10'),
  spectate: icon('M1 12Q12 -3 23 12Q12 27 1 12z M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0'),
  prev: icon('m15 4-8 8 8 8'),
  next: icon('m9 4 8 8-8 8'),
  records: icon('m12 1 3 7 7 1-5 5 2 8-7-4-7 4 2-8-5-5 7-1z'),
};
const roles: Record<string, string[]> = {
  striker: ['All-rounder', 'Cut in with Surge, then Dash through the opening.'],
  heavy: ['Heavy hitter', 'Take the centre. Your weight wins close shoves.'],
  spinner: ['Blade specialist', 'Spin across the rival’s flank to carve through armour.'],
  flanker: ['Flank attack', 'Circle wide, then strike across the wheels.'],
  ambush: ['Counterweight', 'Hold the centre and scoop a charging rival.'],
  draft: ['Speed', 'Draft behind your rival and send them sideways.'],
  stealth: ['Stealth', 'Vanish on approach. Watch for wind attacks.'],
  vault: ['Aerial', 'Vault an incoming ram and strike on landing.'],
  adaptive: ['Tactician', 'Read their approach and switch between Spin and Dash.'],
};
// One short scouting read per fighting style, kept off the launch controls.
const scout: Record<string,string> = {
  striker: 'Spin as the nose lines up',
  heavy: 'Dodge the heavy charge',
  spinner: 'Dash after the sweep',
  flanker: 'Spin to guard your side',
  ambush: 'Bait a charge, then Spin',
  draft: 'Spin as they pass',
  stealth: 'Save TP for the reveal',
  vault: 'Dash as they land',
  adaptive: 'Vary your approach',
};
const modes: Record<Mode, string> = {
  singles: 'Best of three',
  royale: 'Battle royale',
  coach: 'Coach',
  team: 'Club team',
  spectator: 'Spectator',
  tournament: 'Championship',
};
const wheels = {
  NORMAL_BALANCED: 'Balanced',
  HIGH_SPEED_SPIKE: 'Speed spike',
  WIDE_GRIP: 'Wide grip',
};
const biases = { BALANCED: 'Balanced', FRONT_DASH: 'Dash', REAR_SPIN: 'Spin' };
const level = ['Rookie', 'Club', 'Champion', 'World class'];
const countLabel = (n: number, noun: string) => n + ' ' + noun + (n === 1 ? '' : 's');
const num = (v: number) => String(v).padStart(2, '0');
const tone = (v: number) => '#' + v.toString(16).padStart(6, '0');
const art = (stem: string) =>
  `<canvas width="160" height="80" data-art="${stem}" aria-hidden="true"></canvas>`;
function ink(root: HTMLElement) {
  for (const target of root.querySelectorAll<HTMLCanvasElement>('canvas[data-art]')) {
    const source = asset(target.dataset.art!);
    target.height = (target.width * source.height) / source.width;
    target.getContext('2d')!.drawImage(source, 0, 0, target.width, target.height);
    if (!source.dataset.watched) {
      source.dataset.watched = '1';
      source.addEventListener('assetready', () => {
        ink($('paddock'));
        ink($('utilityBody'));
      });
    }
  }
}
const btn = (action: string, label: string, cls = 'metal') =>
  `<button class="${cls}" data-do="${action}">${label}</button>`;
const primary = (action: string, label: string, id = '') =>
  `<button ${id ? 'id="' + id + '"' : ''} class="ignite" data-do="${action}">${label}<i class="chevs"></i></button>`;
const top = (text: string, tag: string, back = 'home') =>
  `<div class="show-head"><button class="notch" data-do="${back}" aria-label="Back">${icons.back}</button><div><small>${tag}</small><h2>${text}</h2></div></div>`;
type Tab = 'parts' | 'gear' | 'rival' | 'venue' | 'tune' | 'rules';
const tabs: Record<Exclude<Tab, 'parts'>, string> = {
  gear: 'Machine',
  rival: 'Rival',
  venue: 'Ring',
  tune: 'Tune',
  rules: 'Format',
};
const modenames: Mode[] = ['singles', 'team', 'royale', 'coach', 'spectator'];
const grade = (score: number) => (score >= 90 ? 'S' : score >= 75 ? 'A' : score >= 55 ? 'B' : 'C');
function choices<T extends string>(type: string, labels: Record<T, string>, chosen: T) {
  return (Object.keys(labels) as T[])
    .map((k) => `<button aria-pressed="${k === chosen}" data-do="${type}:${k}">${labels[k]}</button>`)
    .join('');
}
export class ArcadeUI {
  private a: Actions;
  private s: Session;
  private deck: FightDeck;
  private tab: Tab = 'gear';
  private pick = false;
  private exhibition = false;
  get showdownOpening() {
    return this.exhibition && this.pick;
  }
  readonly clip = new ReplayClip();
  private ladder = false;
  private stamp = '';
  private lastClock = -1;
  private touch?: { x: number; y: number };
  private idle = 0;
  private featured = true;
  private split = true;
  get exploded() {
    return this.tab === 'parts' && this.split && !this.preview;
  }
  intro = 0;
  preview = false;
  get exhibit(): Exhibit | null {
    if (this.preview || this.s.replay.playing) return null;
    if (this.intro > 0 && this.s.screen === 'launch') return 'versus';
    if (this.ladder) return 'ladder';
    if (this.s.screen === 'garage')
      return this.pick ? 'choose' : this.tab === 'rival' ? 'opponent' : 'garage';
    if (this.s.screen === 'title' && this.idle < 23.5) return 'home';
    if (this.s.screen === 'results' && this.s.drillWon) return 'victory';
    if (this.s.screen === 'results') return this.s.winner < 0 ? 'draw' : this.s.winner === 0 ? 'victory' : 'defeat';
    return null;
  }
  get viewingRing() {
    return this.s.screen === 'garage' && this.tab === 'venue' && !this.preview;
  }
  get hero() {
    if (this.ladder) return this.s.ladder.rival;
    if (this.s.screen === 'title' && this.featured) return 1;
    if (this.s.screen === 'results' && this.s.drillWon) return this.s.settings.gear;
    if (this.s.screen === 'results' || this.s.screen === 'launch')
      return gearIndex(this.s.winningGear?.id ?? this.s.world.fighters[0].gear.id);
    return this.s.screen === 'garage' && this.tab === 'rival'
      ? this.s.settings.rival
      : this.s.settings.gear;
  }
  get opponent() {
    if (this.s.screen === 'results' || this.s.screen === 'launch')
      return gearIndex(this.s.world.fighters[this.s.winner > 0 ? 0 : 1].gear.id);
    return this.s.settings.rival;
  }
  constructor(s: Session, a: Actions, returning = false) {
    this.featured = !returning;
    void restorePack();
    // Only intercept local file drops on the title and workshop.
    const canDrop = (e: DragEvent) =>
      !isServer &&
      (s.screen === 'title' || s.screen === 'garage') &&
      e.dataTransfer?.types.includes('Files');
    window.addEventListener('dragover', (e) => {
      if (canDrop(e)) e.preventDefault();
    });
    window.addEventListener('drop', (e) => {
      if (!canDrop(e)) return;
      e.preventDefault();
      if (e.dataTransfer?.files.length) void this.installModels(e.dataTransfer.files);
    });
    $('showName').dataset.do = 'featured';
    this.a = a;
    this.s = s;
    this.deck = new FightDeck(s, a);
    for (const key of ['garage', 'tour', 'spectate'] as const)
      document.querySelector('[data-do="' + key + '"]')!.insertAdjacentHTML('afterbegin', icons[key]);
    document.querySelector('.cog')!.innerHTML = icons.options;
    document.addEventListener('click', (e) => {
      const element = (e.target as Element).closest<HTMLElement>('[data-do]');
      if (!element || element.closest('#board,#launchBay')) return;
      this.act(element.dataset.do!);
    });
    window.addEventListener('keydown', (e) => {
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLAudioElement ||
        ($('utility') as HTMLDialogElement).open
      )
        return;
      if (s.replay.playing) {
        if (e.key === 'Escape' || e.code === 'Space') {
          e.preventDefault();
          this.act('skip-replay');
        }
        return;
      }
      if (this.preview || this.intro > 0) {
        if (['Escape', 'Space', 'Enter'].includes(e.code)) {
          e.preventDefault();
          this.act(this.preview ? 'end-preview' : 'skip');
        }
        return;
      }
      if ((e.code === 'KeyP' || e.key === 'Escape') && (s.paused || s.screen === 'pit')) {
        e.preventDefault();
        a.pause();
        this.update(0);
        return;
      }
      if (s.screen !== 'garage' && s.screen !== 'title') return;
      if (e.key === 'Escape') this.act('home');
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        this.act(e.key === 'ArrowLeft' ? 'prev' : 'next');
      }
      if (e.key === 'Enter' && !(e.target as HTMLElement).closest('button,a')) {
        e.preventDefault();
        this.act(this.ladder ? 'enter-tour' : s.screen === 'garage' ? 'enter' : 'quick');
      }
    });
    const canvas = $('view');
    canvas.addEventListener('pointerdown', (e) => {
      this.touch = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointerup', (e) => {
      if (!this.touch || s.screen !== 'garage' || this.preview) return;
      const dx = e.clientX - this.touch.x;
      if (
        (this.pick || this.tab === 'rival' || this.tab === 'venue') &&
        Math.abs(dx) > 42 &&
        Math.abs(dx) > Math.abs(e.clientY - this.touch.y)
      )
        this.act(dx > 0 ? 'prev' : 'next');
      this.touch = undefined;
    });
    this.update(0);
  }
  get rotate() {
    return (
      this.s.screen === 'garage' &&
      !this.pick &&
      this.tab !== 'rival' &&
      !this.viewingRing &&
      !this.preview
    );
  }
  startIntro(skip: boolean) {
    this.ladder = false;
    this.preview = false;
    this.clip.cancel();
    this.intro = skip ? 0 : 1.72;
    this.stamp = '';
    this.update(0);
  }
  private open(pick: boolean, mode?: Mode) {
    this.ladder = false;
    this.tab = 'gear';
    this.pick = pick;
    this.exhibition = false;
    if (this.featured && (pick || mode === 'spectator'))
      this.a.configure({ gear: 1, rival: 8, move: 0 });
    this.featured = false;
    if (mode) this.a.configure({ mode, ...(pick ? { arena: 0 } : {}) });
    this.a.garage(true);
  }
  refreshParts() {
    if (this.s.screen === 'garage' && this.tab === 'parts') this.setup();
  }
  private act(action: string) {
    const [verb, value] = action.split(':');
    const { a, s } = this,
      c = s.settings;
    if (verb === 'tune-drive') return;
    this.idle = 0;
    if (!['enter', 'again', 'enter-tour', 'preview', 'mute'].includes(verb))
      a.cue(verb === 'home' ? 'back' : 'move');
    if (verb === 'home') {
      this.clip.cancel();
      this.ladder = false;
      this.intro = 0;
      this.preview = false;
      a.home();
    } else if (verb === 'quick') this.open(true, 'singles');
    else if (verb === 'featured') {
      if (this.featured) a.configure({ gear: 1, rival: 8 });
      this.open(false, c.mode === 'tournament' ? 'singles' : undefined);
    } else if (verb === 'garage') this.open(false, c.mode === 'tournament' ? 'singles' : undefined);
    else if (verb === 'spectate') this.open(false, 'spectator');
    else if (verb === 'tour') {
      a.home();
      this.ladder = true;
    } else if (verb === 'tab') {
      this.tab = value as Tab;
    } else if (verb === 'explode') this.split = !this.split;
    else if (verb === 'paint') a.configure({ paint: Number(value) });
    else if (verb === 'kit') a.configure({ swap: value === 'swap' });
    else if (verb === 'stock')
      a.configure({
        paint: 0,
        swap: false,
        motor: 'stock',
        frame: 'stock',
        decal: 'stock',
        wheel: 'NORMAL_BALANCED',
        vt: 'BALANCED',
        move: 0,
      });
    else if (verb === 'tune') {
      this.pick = false;
      this.tab = 'tune';
    } else if (verb === 'hunt') {
      ($('utility') as HTMLDialogElement).close();
      const rival = Number(value);
      a.configure({ mode:'singles', rival, gear:c.gear === rival ? 0 : c.gear });
      a.start('singles',true);
    } else if (verb === 'use') {
      a.configure(tuning(Number(value)));
      this.open(false, 'singles');
      ($('utility') as HTMLDialogElement).close();
    } else if (['next', 'prev', 'pick'].includes(verb)) {
      if (verb === 'pick') ($('utility') as HTMLDialogElement).close();
      const field = this.tab === 'venue' ? 'arena' : this.tab === 'rival' ? 'rival' : 'gear';
      const n = field === 'arena' ? arenas.length : gears.length;
      const index = verb === 'pick' ? Number(value) : (c[field] + (verb === 'next' ? 1 : n - 1)) % n;
      a.configure({ [field]: index });
      if (this.pick && (index === c.rival || index === 1 || index === 8))
        a.configure({ rival: index === 8 ? 1 : 8 });
    } else if (verb === 'opening') {
      if (value === 'featured') a.configure({ gear: 1, rival: 8, move: 0, swap: false, paint: 0 });
      this.exhibition = value !== 'normal';
    } else if (verb === 'enter') a.start(c.mode, this.pick, false, this.pick && this.exhibition);
    else if (verb === 'enter-tour') a.start('tournament');
    else if (verb === 'skip') this.intro = 0;
    else if (verb === 'practice' || verb === 'replay-guide' || (verb === 'again' && s.practice)) {
      if (verb === 'replay-guide') this.deck.guide.reset();
      const keepSkipped = verb === 'again' && !a.guidance;
      ($('utility') as HTMLDialogElement).close();
      a.practice();
      if (keepSkipped) a.toggle('guidance');
    } else if (verb === 'retry-moment') a.retryMoment();
    else if (verb === 'leave-drill') a.leaveDrill();
    else if (verb === 'graduate') a.graduate();
    else if (verb === 'skip-guidance') a.toggle('guidance');
    else if (verb === 'again') a.start(c.mode, s.quick, true, s.showdown);
    else if (verb === 'challenger') {
      let next = (c.rival + 1) % gears.length;
      if (next === c.gear) next = (next + 1) % gears.length;
      a.configure({
        rival: next,
        arena: (c.arena + 1) % arenas.length,
        tier: s.quick && c.tier === 1 ? 1 : Math.min(4, c.tier + (s.winner === 0 ? 1 : 0)),
      });
      a.start(c.mode, s.quick);
    } else if (verb === 'preview') {
      a.demo();
      this.preview = true;
    } else if (verb === 'end-preview') {
      a.stopDemo();
      this.preview = false;
    } else if (verb === 'watch') s.watch();
    else if (verb === 'best') s.watch(true);
    else if (verb === 'clip') this.clip.start(s);
    else if (verb === 'share' || verb === 'download') this.clip.send(verb === 'share');
    else if (verb === 'skip-replay') {
      if (this.clip.recording) this.clip.cancel();
      s.replay.stop();
    } else if (verb === 'resume' || verb === 'pause') a.pause();
    else if (['wheel', 'vt', 'patch', 'go'].includes(verb))
      a.pit(verb as 'wheel' | 'vt' | 'patch' | 'go');
    else if (verb === 'setwheel') a.configure({ wheel: value as Settings['wheel'] });
    else if (verb === 'setvt') a.configure({ vt: value as Settings['vt'] });
    else if (verb === 'move') a.configure({ move: Number(value) });
    else if (verb === 'mode') a.configure({ mode: value as Mode });
    else if (verb === 'level') a.configure({ tier: Number(value) });
    else if (verb === 'speed') a.configure({ speed: Number(value) });
    else if (
      verb === 'reducedMotion' ||
      verb === 'reducedFlashes' ||
      verb === 'assist' ||
      verb === 'allCommands' ||
      verb === 'guidance'
    ) {
      a.toggle(verb);
      this.dialog('options');
    } else if (verb === 'mute' || verb === 'lens' || verb === 'haptic') {
      if (verb === 'mute') a.mute();
      else if (verb === 'lens') a.camera();
      else a.vibrate();
      this.dialog('options');
    } else if (verb === 'models') this.dialog('models');
    else if (verb === 'choose-zip' || verb === 'choose-folder') {
      const input = document.createElement('input');
      input.type = 'file';
      if (verb === 'choose-zip') input.accept = '.zip,application/zip';
      else input.setAttribute('webkitdirectory', '');
      input.onchange = () => {
        if (input.files?.length) void this.installModels(input.files);
      };
      input.click();
    } else if (verb === 'clear-models') void this.installModels();
    else if (verb === 'close-models') ($('utility') as HTMLDialogElement).close();
    else if (verb === 'export' || verb === 'import') {
      const field = $('buildCode') as HTMLInputElement;
      if (verb === 'export') {
        field.value = a.exportCode();
        field.select();
        $('codeMsg').textContent = 'Code ready to copy';
      } else if (a.importCode(field.value.trim())) ($('utility') as HTMLDialogElement).close();
      else $('codeMsg').textContent = 'Invalid build code';
    } else if (['records', 'options', 'guide', 'codes', 'roster'].includes(verb)) this.dialog(verb);
    this.stamp = '';
    this.update(0);
  }
  private async installModels(selection?: FileList) {
    if (modelSource.busy) return;
    this.dialog('models');
    const msg = $('modelMessage');
    msg.textContent = selection ? 'Checking local parts…' : 'Restoring built-in machines…';
    try {
      const status = await changePack(selection);
      if (msg.isConnected) {
        this.dialog('models');
        $('modelMessage').textContent = status;
      }
      this.a.cue('confirm');
    } catch (error) {
      msg.textContent =
        error instanceof Error && error.message.startsWith('Choose')
          ? error.message
          : 'Could not verify this pack. Choose the original GearBuilder v1 ZIP or game folder.';
    }
  }
  private dialog(kind: string) {
    const dlg = $('utility') as HTMLDialogElement;
    const { s, a } = this,
      book = s.career.book;
    let body = '';
    if (kind === 'options')
      body =
        '<h2>Settings <small>v3.1 · 16 Dec</small></h2>' +
        (book.matches < 2 ? btn('allCommands', 'Next fight · ' + (a.allCommands ? 'All commands' : 'Learn in stages')) : '') +
        btn('models', 'GearBuilder · ' + (modelSource.enabled ? 'Active' : 'Import models')) +
        btn('mute', 'Sound · ' + (a.muted ? 'Off' : 'On')) +
        btn('lens', 'Camera · ' + { FULL: 'Anime', LITE: 'Player', TACTICAL: 'Tactical' }[a.director]) +
        btn('guidance', 'Rookie guide · ' + (a.guidance ? 'On' : 'Off')) +
        btn('assist', 'Decision time · ' + (a.assist ? 'Slow on threat' : 'Real time')) +
        btn('reducedMotion', 'Reduce motion · ' + (a.reducedMotion ? 'On' : 'Off')) +
        btn('reducedFlashes', 'Reduce flashes · ' + (a.reducedFlashes ? 'On' : 'Off')) +
        btn('haptic', 'Haptics · ' + (a.haptic ? 'On' : 'Off')) +
        '<p>Haptics require a supported device. P pauses, M mutes and C switches cameras.</p>';
    if (kind === 'models') {
      body =
        '<h2>GearBuilder</h2><small>Machine models</small>' +
        '<p role="status" id="modelMessage">' +
        (modelSource.enabled
          ? modelSource.count + ' stock machines active.'
          : 'Use your GearBuilder v1 ZIP or select its game folder.') +
        '</p>' +
        (isServer
          ? ''
          : btn('choose-zip', 'Choose ZIP') +
            btn('choose-folder', 'Choose folder') +
            (modelSource.enabled ? btn('clear-models', 'Remove local models') : '')) +
        '<p>Includes Phoenix, Gaiki and Eagle. Other machines keep their built-in look where no match exists.</p>' +
        '<p>Files stay on this device. Only import models you have permission to use.</p>' +
        btn('close-models', 'Done');
    }
    if (kind === 'guide')
      body =
        '<h2>How to fight</h2><p>Your pilot steers. Launch on gold. Rookie starts with Dash and Spin. Fight two adds Surge at a lock. Fight three adds Signature. Each diamond spends one tactics point. Save the last point for a response or risk exposing your gear.</p>' +
        [
          'Q / 1 · Dash at an opening · Free after a dodge',
          'W / 2 · Spin late to dodge · Dash back for Spirit',
          'E / 3 / Space · Surge to counter or block a finisher',
          'R / 4 · Signature at full Spirit',
        ]
          .map((x) => '<b>' + x + '</b>')
          .join('') +
        '<p>Rescues cost no TP. Hold Surge in a lock or flip. Tap it to hook the rim. Win by ring-out, destruction or a five-second flip.</p>' +
        '<small>Rookie guide · ' +
        this.deck.guide.count +
        ' / 4 moves tried</small>' +
        btn('replay-guide', 'Replay guide · Free practice');
    if (kind === 'codes')
      body =
        '<h2>Build codes</h2><input id="buildCode" aria-label="Build code" placeholder="Paste a build code"><p id="codeMsg">Share your tuning and match settings.</p>' +
        btn('export', 'Export') +
        btn('import', 'Import');
    if (kind === 'records') {
      const next = gears.findIndex((_,i) => !book.collection.includes(i) && i !== s.settings.gear);
      const prize = next < 0 ? gears.findIndex((_,i) => !book.collection.includes(i)) : next;
      body =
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
        book.collection.map((i) => btn('use:' + i, gears[i].name + ' · Equip')).join('');
    }
    dlg.classList.toggle('catalog', kind === 'roster');
    if (kind === 'roster') body = catalog(this.hero, this.tab === 'rival', book.collection);
    $('utilityBody').innerHTML = body;
    ink($('utilityBody'));
    if (!dlg.open) dlg.showModal();
  }
  private title() {
    const b = this.s.career.book,
      g = gears[this.hero];
    $('pilot').innerHTML =
      icons.records +
      '<span><b>Trophy room</b><small>' +
      (b.matches ? countLabel(b.wins, 'win') + '&nbsp; / &nbsp;' + countLabel(b.medals.length, 'medal') : 'First challenge') +
      '</small></span>';
    $('showName').innerHTML =
      '<small>' +
      (this.featured
        ? 'First duel &nbsp; / &nbsp; vs Gaiki'
        : [g.code,roles[g.personality][0]].filter(Boolean).join(' &nbsp; / &nbsp; ')) +
      '</small><b>' +
      g.name +
      '</b>' +
      icons.next;
    $('quickBattle').innerHTML = '<i class="go-arrow"></i>Battle<i class="chevs"></i>';
  }
  private setup() {
    const cfg = this.s.settings;
    const rival = this.tab === 'rival',
      venue = this.tab === 'venue',
      index = this.hero;
    const gear = rival ? gears[index] : assemble(gears[index], cfg),
      arena = arenas[cfg.arena],
      role = roles[gear.personality];
    const rivalry =
      this.pick && ((cfg.gear === 1 && cfg.rival === 8) || (cfg.gear === 8 && cfg.rival === 1));
    if (!rivalry) this.exhibition = false;
    const tabsForQuick = rivalry
      ? '<div class="opening-tabs" aria-label="Opening">' +
        choices(
          'opening',
          { normal: 'Standard', duel: 'Showdown' },
          this.exhibition ? 'duel' : 'normal',
        ) +
        '</div>'
      : btn('opening:featured', 'Phoenix vs Gaiki · Showdown', 'rival-key');
    const heading =
      this.tab === 'parts'
        ? 'Parts & paint'
        : this.pick
          ? 'Choose your gear'
          : cfg.mode === 'spectator'
            ? 'Broadcast booth'
            : 'Machine garage';
    const id = venue ? cfg.arena : index,
      count = venue ? arenas.length : gears.length;
    const head = top(
      heading,
      this.tab === 'parts'
        ? 'Drag to rotate / Pinch to zoom'
        : this.pick
          ? this.exhibition
            ? 'Showdown / Unranked'
            : 'Quick battle / ' + level[cfg.tier - 1]
          : modes[cfg.mode] + ' / Setup',
    );
    const lineup = [-2, -1, 0, 1, 2]
      .map((d) => {
        const k = (id + count + d) % count;
        const image = venue ? art(arenas[k].mural) : casting(k);
        return `<button data-do="pick:${k}" aria-label="${venue ? arenas[k].name : gears[k].name}" aria-pressed="${!d}" style="--gear:${venue ? '#55c9ff' : tone(gears[k].accent)}">${image}<small>${num(k + 1)}</small></button>`;
      })
      .join('');
    const name = venue ? arena.name : gear.name;
    const stats = [
      ['Speed', gear.speed / 14],
      ['Power', gear.power / 1.55],
      ['Weight', gear.mass / 1.6],
    ] as const;
    const owner = gears[cfg.gear];
    const lesson = this.pick && cfg.tier === 1 && !this.a.allCommands && !this.exhibition
      ? this.s.career.book.matches + 1 : 0;
    const profile = lesson === 1 ? 'Your pilot steers. Spin, then Dash.'
      : lesson === 2 ? 'Weapon lock? Hold Surge to push.'
      : lesson === 3 ? 'Full Spirit? Tap Signature!'
      : this.exhibition
      ? 'Open in mid-air. Hold Surge, then tap again on gold.'
      : this.pick && cfg.tier === 1 && this.a.guidance
        ? 'Your gear drives itself. Spin to dodge, then Dash.'
        : venue
          ? [
              'A clean oval with room to learn',
              'Ride the bank under the blazing crest',
              'Dodge the moving bar and rising bumpers',
              'Use the pyramid to right a flipped gear',
              'Corner speed strips and a central ramp',
            ][id]
          : gear.id === 'phoenix'
            ? 'Slip past the charge with Spin. Dash into the flank.'
            : gear.id === 'gaiki'
              ? 'Hold the centre. Surge just as they charge.'
              : role[1];
    const challenge = this.pick && !this.exhibition;
    const medalsWon = this.s.career.book.medals;
    const targets = lesson === 1 ? ['Perfect launch', 'Reversal']
      : lesson === 2 ? ['Reversal', 'Lock breaker'] : ['Perfect launch', 'Reversal', 'Signature hit'];
    const quests = '<div class="duel-targets">' + targets.map((goal) =>
      '<span class="' + (medalsWon.includes(goal) ? 'scored' : '') + '"><i></i>' + goal + '</span>'
    ).join('') + '</div>';
    const block = `<div class="idplate"><span>${venue ? 'VENUE ' + num(id + 1) : [gear.code, gear.team].filter(Boolean).join(' &nbsp; / &nbsp; ')}</span><h2>${name}</h2>
 <b>${venue ? '' : gear.fighter + ' &nbsp; · &nbsp; ' + role[0]}</b></div>
 ${challenge ? quests : `<div class="benchStats">${venue ? '' : stats.map(([k, v]) => `<label>${k}<i style="--fill:${v * 100}%"></i></label>`).join('')}</div>`}
 <p class="principle">${profile}</p>`;
    const preview = btn(
      'preview',
      art(gear.spirit) +
        '<span><small>Signature preview</small>' +
        gear.moves[rival || this.exhibition ? 0 : cfg.move] +
        '</span>' +
        icons.next,
      'preview-btn',
    );
    const tuned = cfg.swap || gear !== gears[index] || (cfg.decal && cfg.decal !== 'stock') || cfg.paint;
    const panes = {
      parts: `<div class="settings-pane parts-pane">
 <div>${btn('explode', this.split ? 'Assemble' : 'Explode')}${btn('stock', 'Restore stock')}</div>
 <small>${name} · ${tuned ? 'Custom kit' : 'Stock kit'}</small>
 ${
   canSwap(gear)
     ? `<div>${choices('kit', { stock: gear.id === 'phoenix' ? 'Trident + wing' : 'Wedge rollers', swap: gear.id === 'phoenix' ? 'Wedge rollers' : 'Trident + wing' }, cfg.swap ? 'swap' : 'stock')}</div>
 <p>${!cfg.swap ? 'Swap the weapon assembly to test a hybrid.' : gear.id === 'phoenix' ? '+9% power · −9% speed · no rim save' : '+9% speed · −9% power · rim save'}</p>`
     : '<p>' + gear.weapon.replaceAll('_', ' ') + '</p>'
 }
 <small>Paint</small><div>${choices('paint', { '0': 'Factory', '1': 'I', '2': 'II', '3': 'III' }, String(cfg.paint ?? 0))}</div>
 <div>${btn('tab:tune', 'Wheels & VT')}${btn('tune-drive', 'Motor & chassis')}${btn('codes', 'Build code')}</div></div>`,
      gear: block + preview,
      rival: block + preview,
      venue: block,
      tune: `<div class="settings-pane"><small>Wheels</small><div>${choices('setwheel', wheels, cfg.wheel)}</div>
 <p>${{ NORMAL_BALANCED: 'Neutral grip and acceleration', HIGH_SPEED_SPIKE: '+21% top speed · reduced traction', WIDE_GRIP: 'More grip · lower top speed' }[cfg.wheel]}</p>
 <small>Battery position</small><div>${choices('setvt', biases, cfg.vt)}</div>
 <small>Finisher</small><div>${owner.moves.map((m, i) => `<button data-do="move:${i}" aria-pressed="${i === cfg.move}">${m}</button>`).join('')}</div>
 ${btn('codes', 'Import / export build', 'textkey')}</div>`,
      rules: `<div class="settings-pane"><small>Match format</small><div class="formats">${modenames.map((m) => `<button aria-pressed="${m === cfg.mode}" data-do="mode:${m}">${modes[m]}</button>`).join('')}</div><small>Rival level</small><div>${level.map((l, i) => `<button data-do="level:${i + 1}" aria-pressed="${cfg.tier === i + 1}">${l}</button>`).join('')}</div>${cfg.mode === 'spectator' ? '<small>Playback speed</small><div>' + choices('speed', { '0.5': '½×', '1': '1×', '2': '2×' }, String(cfg.speed)) + '</div>' : ''}</div>`,
    };
    $('paddock').innerHTML =
      head +
      `<div class="turn-zone">${btn('prev', icons.prev, 'previous')}${btn('next', icons.next, 'following')}${this.rotate ? btn(this.tab === 'parts' ? 'tab:gear' : 'tab:parts', this.tab === 'parts' ? 'Back to gear' : 'Parts & paint', 'parts-key') : '<small>' + (venue ? 'Venue' : this.pick || rival ? 'Swipe' : 'Drag to rotate') + ' &nbsp; ' + num(id + 1) + ' / ' + num(count) + '</small>'}</div>
 <div class="workbench">
 <div class="benchTabs">${this.pick ? tabsForQuick + btn('tune', 'Tune gear', 'textkey') : choices('tab', tabs, this.tab === 'parts' ? 'gear' : this.tab)}</div>
 <div class="benchContent">${panes[this.tab]}</div>
 ${this.tab === 'gear' || rival || venue ? '<div class="lineup">' + lineup + (venue ? '' : btn('roster', 'All', 'all')) + '</div>' : ''}
 <div class="ready-row"><small>VS &nbsp; ${gears[cfg.rival].name} &nbsp; / &nbsp; ${arena.name}</small>${primary('enter', cfg.mode === 'spectator' ? 'Start broadcast' : this.exhibition ? 'Clash now' : 'Fight', 'enterMatch')}</div></div>`;
    ink($('paddock'));
  }
  private ladderPage() {
    const l = this.s.ladder,
      g = gears[l.rival];
    $('ladderBody').innerHTML =
      top('Championship', l.points + ' cup points') +
      `<div class="workbench"><div class="idplate"><span>${l.champion ? 'Cup defended' : 'Next challenger'}</span><h2>${g.name}</h2><b>${g.fighter}</b></div><ol class="stages">${stages.map((st, i) => `<li class="${l.champion || l.tier > i + 1 ? 'done' : l.tier === i + 1 ? 'active' : ''}"><small>0${i + 1}</small> ${st.name}</li>`).join('')}</ol>${primary('enter-tour', l.champion ? 'Defend title' : 'Enter cup')}</div>`;
  }
  private versus() {
    const w = this.s.world;
    const headToHead = w.fighters.length === 2;
    $('versus').classList.toggle('duo', headToHead);
    $('versus').innerHTML =
      (headToHead
        ? '<aside>' +
          w.fighters
            .map(
              (f) =>
                '<figure>' +
                pilotPortrait(f.gear.id, 'shout') +
                '<figcaption>' +
                pilotLine(f.gear.id, 'intro') +
                '</figcaption></figure>',
            )
            .join('') +
          '</aside>'
        : '') +
      '<small>' +
      w.arena.name +
      '</small><strong>VS</strong><div>' +
      w.fighters
        .map(
          (f, i) =>
            `<span style="--c:${tone(f.gear.accent)}"><small>${f.gear.fighter}</small><b>${f.gear.name}</b><i>${headToHead && i === 1 && !w.fighters[0].ai ? scout[f.gear.personality] : roles[f.gear.personality][0]}</i></span>`,
        )
        .join('') +
      '</div>' +
      btn('skip', 'Skip', 'textkey');
  }
  private pit() {
    const s = this.s,
      c = s.settings;
    const observer = c.mode === 'spectator',
      fresh = c.mode === 'team';
    const result = outcome(s);
    $('intermissionBody').innerHTML =
      `<div class="pit-heading"><h2>${result.headline}<small>${result.name || 'Draw'} · ${result.score}</small></h2>${btn('watch', 'Replay')}${btn('pause', 'Pause')}</div><p class="lead">${observer ? result.line : s.tip}</p><div class="pit-adjust">
 <button data-do="wheel" ${observer ? 'disabled' : ''}><small>Wheels</small><b>${wheels[c.wheel]}</b></button>
 <button data-do="vt" ${observer ? 'disabled' : ''}><small>VT bias</small><b>${biases[c.vt]}</b></button>
 <button data-do="patch" ${s.patched || observer || fresh || s.incomingWear <= 0 ? 'disabled' : ''}><small>Wear ${s.incomingWear}%</small><b>${fresh ? 'Fresh gear' : s.patched ? 'Patched' : 'Patch −25'}</b></button>
 </div>${primary('go', (observer ? 'Next round ' : 'Fight now ') + '<span id="pitClock"></span>')}`;
    this.lastClock = -1;
  }
  private results() {
    const s = this.s,
      c = s.career,
      b = c.book,
      win = s.winner === 0,
      watch = s.settings.mode === 'spectator',
      cup = s.settings.mode === 'tournament';
    const decision = outcome(s);
    const { victor } = decision;
    const prize = gears[c.acquired];
    const rookie = s.quick && !s.showdown && !s.practice && s.settings.tier === 1;
    const eligible = rookie && win && s.rookieWins >= 3;
    const retry = s.secondChance.offer(s);
    const clips = `<div class="highlight-keys"><button data-do="best"><small>▶ Best play</small><b>${s.replay.label || s.reason}</b></button><span id="clipKeys">${this.clip.controls()}</span></div>`;
    if (s.drillReport) {
      const pilot = gears[s.settings.gear];
      const badge = s.drillWon ? pilot : victor;
      $('intermissionBody').innerHTML =
        `<div class="result-copy" data-side="${s.drillWon ? 'win' : 'draw'}">
          <small>Practice · Unranked</small>
          <h2>${s.drillWon ? 'Play cleared!' : 'Try again'}</h2>
          <div class="podium-name">${badge ? pilotPortrait(badge.id, 'win') : ''}
            <div><h3>${s.drillReport}</h3><small>Original match · ${decision.name} won</small></div>
          </div>
         </div>
         ${primary('again', 'Rematch')}
         ${clips}
         <div class="result-keys">${btn('retry-moment', 'Retry play', 'metal replay-lesson')}${btn('watch', 'Replay')}${btn('garage', 'Garage')}${btn('home', 'Home')}</div>`;
      return;
    }
    const secondary = retry
      ? btn('retry-moment', 'Retry play', 'metal replay-lesson')
      : cup
      ? btn(win ? 'again' : 'tour', win ? 'Fight again' : 'Ladder')
      : s.practice
        ? btn('quick', 'Battle')
        : eligible
          ? btn('graduate', 'Play Club')
          : s.quick && !s.showdown && !win
            ? btn('practice', 'Practice')
            : btn('challenger', 'Next rival');
    const result = retry
      ? 'Retry play · ' + objective(retry)
      : s.world.lesson === 1
        ? 'Next fight · Surge breaks weapon locks'
        : s.world.lesson === 2
          ? 'Next fight · Signature at full Spirit'
      : watch
      ? 'Broadcast complete'
      : s.showdown
        ? 'Showdown · Unranked'
        : s.practice && win
          ? this.deck.guide.count + ' / 4 moves tried · Ready for battle'
          : s.practice || (!win && s.quick)
            ? s.tip
            : cup
              ? s.ladder.points + ' cup points'
              : prize
                ? prize.name + ' build unlocked'
                : c.earned.length
                  ? c.earned.join(' · ')
                  : win
                    ? countLabel(b.wins, 'win') + ' · ' + b.bestStreak + ' best streak'
                    : s.tip;
    const summary = s.practice
      ? 'Practice · Unranked'
      : eligible
        ? 'Club challenge ready'
        : rookie && win
          ? s.rookieWins + ' / 3 wins to Club'
          : '';
    const resultLabel = s.winner < 0 ? 'Draw' : watch ? 'Winner' : win ? 'You win' : 'You lose';
    const victoryLine = victor ? `${decision.name} wins` : 'No winner';
    const label = victor ? `${decision.identity} · ${victor.fighter}` : 'Match drawn';
    $('intermissionBody').innerHTML =
      `<div class="result-copy" data-side="${decision.side}">
 <small>${decision.line}${summary ? ' · ' + summary : ''}</small>
 <h2>${resultLabel}</h2>
 <div class="podium-name">${victor ? pilotPortrait(victor.id, 'win') : ''}
 <div><h3>${victoryLine}</h3><small>${label}</small></div></div>
 ${s.quick && !s.practice && !s.showdown && c.earned.length ? `<aside class="reaction reward"><i>★ ${c.earned[0]}${c.earned.length>1?' +'+(c.earned.length-1):''}</i></aside>` : victor ? `<aside class="reaction"><i>“${pilotLine(victor.id, 'win')}”</i></aside>` : ''}
 ${watch || s.showdown || s.practice || s.world.lesson ? '' : `<div class="rating"><b>${grade(c.rating)}</b><span>${c.rating} / 100 &nbsp; · &nbsp; ${b.streak} streak<br>${countLabel(c.counters, 'counter')} &nbsp; · &nbsp; ${countLabel(c.locks, 'lock')} won</span></div>`}
 <p>${result}</p></div>
 ${primary(cup && win ? 'tour' : 'again', cup && win ? 'Next round' : 'Rematch')}
 ${clips}
 <div class="result-keys">${secondary}${btn('watch', 'Replay')}${btn('garage', 'Garage')}${btn('home', 'Home')}</div>`;
  }
  event(e: SimEvent) {
    this.deck.event(e);
  }
  update(dt: number) {
    const s = this.s;
    if (s.screen === 'title' && !this.ladder) this.idle = (this.idle + dt) % 34;
    if (this.intro > 0 && (s.screen !== 'launch' || s.remaining < 2.799)) this.intro = 0;
    const scene = s.replay.playing
      ? 'replay'
      : this.preview
        ? 'preview'
        : s.paused
          ? 'paused'
          : this.intro > 0
            ? 'versus'
            : this.ladder
              ? 'ladder'
              : s.screen;
    const stamp = scene + '-' + s.world.round;
    if (this.stamp !== stamp) {
      this.stamp = stamp;
      for (const k of ['home', 'paddock', 'ladder', 'versus', 'intermission', 'skipReplay', 'stopDemo'])
        $(k).hidden = true;
      $('intermission').classList.toggle('endcard', scene === 'results');
      document.body.dataset.page = scene;
      showVerdict(s, scene);
      if (scene !== 'launch' && scene !== 'fight' && scene !== 'finish') this.deck.suspend();
      if (scene === 'title') {
        this.title();
        $('home').hidden = false;
      }
      if (scene === 'garage') {
        this.setup();
        $('paddock').hidden = false;
      }
      if (scene === 'versus') {
        this.versus();
        $('versus').hidden = false;
      }
      if (scene === 'ladder') {
        this.ladderPage();
        $('ladder').hidden = false;
      }
      if (scene === 'preview') $('stopDemo').hidden = false;
      if (scene === 'replay') {
        $('skipReplay').textContent = this.clip.recording ? 'Cancel clip' : 'Skip ››';
        $('skipReplay').hidden = false;
      }
      if (['pit', 'results', 'paused'].includes(scene)) {
        $('intermission').hidden = false;
        if (scene === 'pit') this.pit();
        if (scene === 'results') this.results();
        if (scene === 'paused')
          $('intermissionBody').innerHTML =
            '<h2>Paused</h2>' +
            primary('resume', 'Resume') +
            (s.drill ? btn('leave-drill', 'Back to result') : s.guided ? btn('skip-guidance', 'Skip guide') : '') +
            btn('options', 'Settings') +
            btn('home', 'Leave match');
      }
    }
    if (scene === 'replay') $('tapeProgress').style.transform = 'scaleX(' + s.replay.progress + ')';
    if (scene === 'pit' && this.lastClock !== Math.ceil(s.remaining))
      $('pitClock').textContent = (this.lastClock = Math.ceil(s.remaining)) + 's';
    if (scene === 'fight' || scene === 'launch' || scene === 'finish') this.deck.update(dt);
  }
}
