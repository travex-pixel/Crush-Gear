import type { Actions } from './actions.ts';
import type { Session } from '../sim/game/session.ts';
import type { Command, Launch, GearState, World } from '../sim/types.ts';
import type { SimEvent } from '../sim/events.ts';
import { TP_SECONDS, waitFor, cost } from '../sim/combat/tactics.ts';
import { mechanics } from '../sim/combat/state.ts';
import { pilotLine, pilotPortrait, type Mood } from './pilots.ts';
import {
  CLASH_WINDOW,
  DODGE_WINDOW,
  onBeat,
  showdownProgress,
} from '../sim/combat/choreography.ts';
import { canSidestep, surgeLabel } from '../sim/combatResolver.ts';
import { challengeRemaining, signatureCanDuel } from '../sim/combat/challenge.ts';
import { signatureCost } from '../sim/combat/signatures.ts';
import { asset, BADGES } from '../render/assetManifest.ts';
import { objective } from '../sim/game/retryDrill.ts';
import { Guidance } from './guidance.ts';
import { suggestion } from '../sim/game/guidance.ts';
import '../styles/fightDeck.css';

const $ = (id: string) => document.getElementById(id)!;
const text = (el: Element, value: string) => {
  if (el.textContent !== value) el.textContent = value;
};
const attr = (el: Element, name: string, value: string) => {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
};
const visible = (el: HTMLElement, on: boolean) => {
  if (el.hidden === on) el.hidden = !on;
};
const pad = (n: number) => String(n).padStart(2, '0');
const percents = Array.from({length:101}, (_, i) => i + '%');
const clocks = Array.from({length:91}, (_, i) => pad(Math.floor(i / 60)) + ':' + pad(i % 60));
const pct = (n: number) => percents[Math.max(0, Math.min(100, Math.floor(n)))];
const keys: Partial<Record<string, Command>> = {
  KeyQ: 'dash',
  Digit1: 'dash',
  KeyW: 'spin',
  Digit2: 'spin',
  KeyE: 'surge',
  Digit3: 'surge',
  Space: 'surge',
  KeyR: 'signature',
  Digit4: 'signature',
};
const commands: Command[] = ['dash', 'spin', 'surge', 'signature'];
const svg = (d: string) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const lines = [
  ['center', 'Center charge', 'M12 21V3m-7 7 7-7 7 7M5 17l7-7 7 7'],
  ['bank', 'Bank sling', 'M4 21C4 11 28 18 15 4M14 10l1-6h6'],
  ['tornado', 'Tornado', 'M9 8a5 5 0 1 1-1 7 M3 12a9 9 0 0 0 18 0C21 2 12 2 9 4M3 18v-6l6 2'],
];
const actions: Record<Command, string> = {
  dash: 'Burst forward',
  spin: 'Deflect a dash',
  surge: 'Cut toward your rival or react to danger',
  signature: 'Spend full spirit on a finisher',
};

// Cache the nodes so the live scoreboard never replaces a control under a thumb.
class Plate {
  private root: HTMLElement;
  private portrait = document.createElement('div');
  private pilot?: GearState;
  private lastDamage = 0;
  private hurtUntil = 0;
  private cells: NodeListOf<HTMLElement>;
  private data: NodeListOf<HTMLElement>;
  private readings: HTMLElement;
  constructor(id: string) {
    const root = (this.root = $(id));
    root.className = 'fight-plate';
    root.innerHTML = `<div class="fight-name"><b></b><small></small></div>
  <div class="fight-meter"><span>Damage</span><i><u></u></i><strong></strong></div>
  <div class="fight-meter fight-spirit"><span>Spirit</span><i><u></u></i><strong></strong></div>

  <div class="fight-readings" hidden>${['Battery', 'Voltage', 'Motor', 'Weapon', 'Body', 'Wheels', 'Spirit', 'Tactics'].map((name) => `<div>${name}<b></b></div>`).join('')}</div>`;
    this.cells = root.querySelectorAll('.fight-name > *, u, strong');
    this.readings = root.lastElementChild as HTMLElement;
    this.readings.dataset.side = id;
    this.data = this.readings.querySelectorAll('b');
    this.portrait.className = 'fight-pilot';
    this.portrait.dataset.side = id;
    root.after(this.portrait);
    root.parentElement!.append(this.readings);
  }
  // Expressions track real damage and action states. Populate only once per
  // pilot switch so a string of impacts doesn't reconstruct SVGs mid-fight.
  private expression(f: GearState, winner: number) {
    const badge = this.portrait;
    if (this.pilot !== f) {
      this.pilot = f;
      this.hurtUntil = 0;
      this.lastDamage = f.damage;
      badge.innerHTML = (['focus', 'shout', 'hurt', 'win'] as const)
        .map((mood) => pilotPortrait(f.gear.id, mood))
        .join('');
      badge.setAttribute('aria-label', f.gear.fighter);
      badge.setAttribute('role', 'img');
    }
    if (f.damage - this.lastDamage >= 2 && !f.phase) this.hurtUntil = f.timer + 0.44;
    this.lastDamage = f.damage;
    const mood: Mood = f.ko
      ? 'hurt'
      : f.id === winner
        ? 'win'
        : f.inverted || f.rim || f.timer < this.hurtUntil
          ? 'hurt'
          : f.clash || f.counter || f.telegraph || (f.phase && f.phase !== 'RECOVERY')
            ? 'shout'
            : 'focus';
    attr(badge, 'data-mood', mood);
  }
  paint(f: GearState, expanded: boolean, winner: number) {
    this.expression(f, winner);
    const el = this.cells;
    text(el[0], f.gear.name);
    text(el[1], f.gear.code);
    const dmg = pct(f.damage), spirit = pct(f.spirit);
    if (el[3].textContent !== dmg) {
      el[2].style.width = dmg;
      text(el[3], dmg);
    }
    if (el[5].textContent !== spirit) {
      el[4].style.width = spirit;
      text(el[5], spirit);
    }
    this.root.classList.toggle('worn', f.damage > 65);
    this.root.classList.toggle('critical', f.damage >= 85);
    this.root.classList.toggle('charged', f.spirit >= 100);
    this.root.classList.toggle('draining', f.battery < 25);
    this.root.classList.toggle('winding', f.telegraph > 0);
    visible(this.readings, expanded);
    if (expanded) {
      const v = this.data;
      text(v[0], pct(f.battery));
      text(v[1], f.voltage.toFixed(2) + ' V');
      text(v[2], Math.round(f.rpm) + ' RPM');
      text(v[3], pct(f.weaponDamage));
      text(v[4], pct(f.bodyDamage));
      text(v[5], pct(f.wheelDamage));
      text(v[6], spirit);
      text(v[7], mechanics(f).tp.toFixed(1) + ' TP');
    }
  }
}

export class FightDeck {
  private s: Session;
  private a: Actions;
  private board = $('board');
  private bay = $('launchBay');
  private plates = [new Plate('leftGear'), new Plate('rightGear')];
  private readonly points = document.createElement('div');
  private buttons: HTMLButtonElement[];
  private launchButton: HTMLButtonElement;
  private lines: NodeListOf<HTMLButtonElement>;
  private world?: World;
  private locked = false;
  private expanded = false;
  private unseen = new Set<Command>(commands);
  private held = new Map<string, Command>();
  private eventUntil = 0;
  private eventLabel = '';
  private eventRank = 0;
  private lastLine = -10;
  private canEvade = false;
  private opening = false;
  private challenge = 0;
  private bothPrimed = false;
  private primedUntil = 0;
  private primedHintShown = false;
  private detailDelay = 0;
  private surge = '';
  private armed = false;
  private pointsKnown = false;
  private routes = false;
  private featUntil = 0;
  private readonly feat = document.createElement('div');
  private lethal = false;
  private shownDamage = -1;
  private charged = false;
  readonly guide = new Guidance();

  constructor(s: Session, a: Actions) {
    this.s = s;
    this.a = a;
    $('leftGear').parentElement!.className = 'fight-bug';
    $('clock').parentElement!.className = 'fight-clock';
    $('eventTicker').innerHTML = '<span></span><i aria-hidden="true"></i>';
    const tools = $('pauseBtn').parentElement!;
    tools.className = 'fight-tools';
    tools.innerHTML = `
   <button id="speedBtn" aria-label="Change broadcast speed" hidden>1×</button>
   <button id="muteBtn" aria-label="Mute sound">${svg('M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14')}</button>
   <button id="cameraBtn" aria-label="Change camera">${svg('M2 6h13v12H2zM15 10l7-4v12l-7-4')}<span></span></button>
   <button id="telemetryBtn" aria-label="Show machine telemetry" aria-expanded="false">${svg('M2 13h5l3-9 4 16 3-7h5')}</button>
   <button id="cleanBtn" aria-label="Hide broadcast graphics" aria-pressed="false" aria-keyshortcuts="H" hidden>${svg('M1 12Q12 -3 23 12Q12 27 1 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0')}</button>
   <button id="pauseBtn"  aria-label="Pause match">${svg('M8 5v14M16 5v14')}</button>`;
    $('speedBtn').onclick = () => {
      const speed = s.settings.speed;
      a.configure({ speed: speed === 1 ? 2 : speed === 2 ? 0.5 : 1 });
    };
    $('cleanBtn').onclick = () => {
      const clean = this.board.classList.toggle('clean-feed');
      attr($('cleanBtn'), 'aria-pressed', String(clean));
      attr(
        $('cleanBtn'),
        'aria-label',
        clean ? 'Show broadcast graphics' : 'Hide broadcast graphics',
      );
    };
    $('muteBtn').onclick = () => a.mute();
    $('cameraBtn').onclick = () => a.camera();
    $('pauseBtn').onclick = () => a.pause();
    $('telemetryBtn').onclick = () => {
      this.expanded = !this.expanded;
      this.detailDelay = 0;
      a.cue('move');
    };
    this.points.id = 'points';
    this.points.innerHTML = '<strong>Tactics</strong><i></i><i></i><i></i><span></span>';
    this.board.append(this.points);
    $('tactics').innerHTML = commands
      .map(
        (
          key,
          i,
        ) => `<button data-command="${key}" title="${actions[key]}" aria-keyshortcuts="${'QWER'[i]} ${i + 1}">
   <kbd>${'QWER'[i]}</kbd><em class="tp-cost" aria-hidden="true"></em>
   <i>${i === 2 ? svg('M15 2 3 14h8l-2 8 12-13h-8z') : i === 3 ? svg('M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z') : ''}</i>
   <b>${key}</b><small></small></button>`,
      )
      .join('');
    this.buttons = Array.from($('tactics').querySelectorAll('button'));
    this.buttons[0].querySelector('i')!.append(asset(BADGES.vtDash));
    this.buttons[1].querySelector('i')!.append(asset(BADGES.vtSpin));
    this.buttons.forEach((button, i) => {
      const key = commands[i];
      button.onpointerdown = (e) => {
        if (e.button !== 0) return;
        button.setPointerCapture(e.pointerId);
        this.press('p' + e.pointerId, key);
      };
      button.onlostpointercapture =
        button.onpointercancel =
        button.onpointerup =
          (e) => this.release('p' + e.pointerId);
      button.onclick = (e) => {
        if (!e.detail) {
          this.press('click', key);
          this.release('click');
        }
      };
    });
    this.feat.id = 'playCall';
    this.feat.hidden = true;
    this.board.append(this.feat);
    this.bay.innerHTML = `<div id="launchPrompt" aria-live="polite"><b id="setupCall"></b><i class="launch-track" aria-hidden="true"></i></div>
  <div id="rookieBrief" hidden><button id="routesKey" aria-expanded="false">Routes</button><span>Tap Launch <strong>on gold!</strong></span><button id="skipGuide">Skip guide</button></div>
  <div class="launch-inputs">${lines.map(([id, name, path]) => `<button data-do="line-${id}">${svg(path)}${name}</button>`).join('')}
  <button id="releaseGear" aria-label="Launch, release on gold" aria-keyshortcuts="Space"><i></i><span>Launch<small>Release on gold</small></span></button></div>`;
    $('launchPrompt').prepend(asset(BADGES.perfectLaunch));
    $('routesKey').onclick = () => {
      this.routes = !this.routes;
      a.cue('move');
      this.launch();
    };
    $('skipGuide').onclick = () => {
      a.cue('back');
      if (s.guided) a.toggle('guidance');
      this.launch();
    };
    this.lines = this.bay.querySelectorAll('button[data-do]');
    for (const line of this.lines)
      line.onclick = () => {
        a.launch(line.dataset.do!.slice(5) as Launch);
        a.cue('move');
        this.launch();
      };
    const b = (this.launchButton = $('releaseGear') as HTMLButtonElement);
    b.onpointerdown = (e) => {
      if (e.button === 0) {
        b.setPointerCapture(e.pointerId);
        b.classList.add('held');
      }
    };
    b.onpointerup = () => this.lock();
    b.onlostpointercapture = b.onpointercancel = () => b.classList.remove('held');
    b.onclick = (e) => {
      if (!e.detail) this.lock();
    };
    window.addEventListener('keydown', (e) => {
      if (
        this.board.hidden ||
        s.paused ||
        s.replay.playing ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.defaultPrevented
      )
        return;
      const code = e.code;
      const key = keys[code];
      if (code === 'KeyH' && s.settings.mode === 'spectator' && !e.repeat) {
        $('cleanBtn').click();
        return;
      }
      if (!key && code !== 'KeyC' && code !== 'KeyM' && code !== 'KeyP' && code !== 'Escape')
        return;
      e.preventDefault();
      if (e.repeat) return;
      if (code === 'KeyC') a.camera();
      else if (code === 'KeyM') a.mute();
      else if (code === 'KeyP' || code === 'Escape') a.pause();
      else if (code === 'Space' && s.screen === 'launch' && !this.locked && !s.world.fighters[0].ai)
        b.classList.add('held');
      else if (key) this.press(code, key);
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' && b.classList.contains('held')) this.lock();
      this.release(e.code);
    });
    window.addEventListener('blur', () => this.clearInput());
  }
  private press(source: string, key: Command) {
    const f = this.s.world.fighters[0];
    if (
      this.s.screen !== 'fight' ||
      this.s.paused ||
      this.board.hidden ||
      this.buttons[commands.indexOf(key)].hidden ||
      f.ai ||
      f.ko ||
      (f.coach && key === 'surge')
    )
      return;
    this.held.set(source, key);
    this.buttons[commands.indexOf(key)].classList.add('pressed');
    if (this.s.guided) this.guide.input(key, suggestion(this.s.world));
    this.a.command(key, true);
    this.detailDelay = 0;
    this.unseen.delete(key);
    if (
      key !== 'signature' &&
      !f.clash &&
      !f.inverted &&
      !f.rim &&
      this.buttons[commands.indexOf(key)].classList.contains('out-tp')
    )
      this.say('Tactics points refill automatically', 1, 1);
    if (key === 'signature' && !f.phase && !f.clash && !f.rim && !f.inverted) {
      if (f.damage >= 99) this.say('Chassis cracked · Signature offline', 2);
      else if (f.battery < signatureCost(f))
        this.say('Signature needs ' + signatureCost(f) + '% battery', 2);
      else if (f.spirit < 100) this.say('Hit or counter for Spirit', 1);
    }
  }
  private release(source: string) {
    const key = this.held.get(source);
    if (!key) return;
    this.held.delete(source);
    for (const other of this.held.values()) if (other === key) return;
    this.buttons[commands.indexOf(key)].classList.remove('pressed');
    this.a.command(key, false);
  }
  private clearInput() {
    for (const source of this.held.keys()) this.release(source);
    this.launchButton.classList.remove('held');
  }
  suspend() {
    if (this.board.hidden) return;
    this.clearInput();
    this.board.hidden = this.bay.hidden = true;
  }
  private lock() {
    this.launchButton.classList.remove('held');
    if (
      this.locked ||
      this.board.hidden ||
      this.s.screen !== 'launch' ||
      this.s.paused ||
      this.s.world.fighters[0].ai
    )
      return;
    this.locked = true;
    this.a.perfect();
    this.launch();
  }
  private launch() {
    const s = this.s,
      f = s.world.fighters[0],
      left = s.remaining;
    const go = s.screen === 'fight',
      perfect = f.perfect;
    const bay = this.bay;
    // GO! lives in the world effects pass. Only the earned medal carries over.
    if (perfect) this.locked = true;
    visible(
      bay,
      !go || (perfect && !f.phase && s.world.time < 0.94 && !(s.guided && suggestion(s.world))),
    );
    if (bay.hidden) return;
    const simple = s.guided && !this.routes;
    bay.classList.toggle('solo-release', simple);
    visible($('rookieBrief'), s.guided && !go && !f.ai);
    attr($('routesKey'), 'aria-expanded', String(this.routes));
    text($('routesKey'), this.routes ? 'Close' : 'Routes');
    visible(bay.lastElementChild as HTMLElement, !go && !f.ai);
    const track = bay.querySelector<HTMLElement>('.launch-track')!;
    visible(track, !f.ai && !go && !this.locked);
    if (!track.hidden) track.style.setProperty('--cursor', pct(100 * (1 - left / 2.8)));
    const sweet = left <= 0.30001 && !this.locked && !f.ai;
    text(
      $('setupCall'),
      perfect
        ? 'Perfect launch!'
        : sweet
          ? this.launchButton.classList.contains('held')
            ? 'Release!'
            : 'Tap now!'
          : left > 1.95
            ? 'Gear fighters!'
            : left > 1.05
              ? 'Set up!'
              : 'Ready!',
    );
    bay.classList.toggle('gold', sweet || perfect);
    visible($('launchPrompt').firstElementChild as HTMLElement, perfect);
    if (go || f.ai) return;
    visible(this.lines[2], f.gear.tornado);
    for (const line of this.lines) {
      if (line.disabled !== this.locked) line.disabled = this.locked;
      attr(line, 'aria-pressed', String(line.dataset.do === 'line-' + f.launch));
    }
    const b = this.launchButton;
    if (b.disabled !== this.locked) b.disabled = this.locked;
    text(
      b.querySelector('small')!,
      this.locked
        ? perfect
          ? 'Perfect!'
          : 'Early · Auto launch'
        : sweet
          ? 'Now!'
          : b.classList.contains('held')
            ? 'Release on gold'
            : s.guided
              ? 'Tap on gold'
              : 'Release on gold',
    );
    b.style.setProperty('--ring', String(1 + Math.max(0, left - 0.3) * 0.34));
  }
  private say(label: string, priority: number, duration = 1.45) {
    const now = performance.now();
    if (now < this.eventUntil && priority < this.eventRank) return;
    this.eventLabel = label;
    this.eventRank = priority;
    this.eventUntil = now + duration * 1000;
  }
  event(e: SimEvent) {
    const s = this.s;
    if (s.screen !== 'fight' && s.screen !== 'finish') return;
    const f = s.world.fighters[e.actor];
    if (!f) return;
    const mine = !f.ai && !f.ko;
    const rival = s.world.fighters[e.target];
    if (mine && s.quick && !s.showdown && !s.replay.playing) {
      const call =
        e.type === 'reversal'
          ? 'Reversal!' + (!s.world.lesson && e.value >= 1 ? '  +' + Math.floor(e.value) + ' Spirit' : '')
          : e.type === 'recover' && e.value
            ? 'Back on wheels!'
            : e.type === 'save'
              ? 'Claw save!'
              : e.type === 'impact' && f.gear.moves.includes(e.text)
                ? 'Signature hit!'
                : '';
      if (call && performance.now() >= this.featUntil) {
        text(this.feat, call);
        this.featUntil = performance.now() + 1220;
      }
    }
    if (s.world.lesson && e.type === 'vt') return;
    if (s.guided && !s.replay.playing) {
      const praise = this.guide.acknowledge(e);
      if (praise) {
        this.say(praise, 3, 1);
        return;
      }
    }
    if (e.type === 'block') {
      this.say(
        mine ? (e.value ? 'Blocked! +1 TP' : 'Brace set · Hold ground') : f.gear.name + ' blocks',
        3,
        1,
      );
    } else if (e.type === 'signature') {
      this.say(f.gear.fighter.split(' ')[0] + ' · ' + e.text + '!', 3, 1.25);
    } else if (e.type === 'impact' && e.text === 'COUNTER RAM') {
      this.say(f.gear.fighter.split(' ')[0] + ' · ' + pilotLine(f.gear.id, 'counter'), 3);
      this.lastLine = s.world.time;
    } else if (
      e.type === 'impact' &&
      rival &&
      e.value >= 12 &&
      e.text === 'DIRECT HIT' &&
      s.world.time - this.lastLine > 6
    ) {
      this.say(rival.gear.fighter.split(' ')[0] + ' · ' + pilotLine(rival.gear.id, 'hit'), 2);
      this.lastLine = s.world.time;
    } else if ((e.type === 'grind' || e.type === 'impact') && e.text === 'DEFLECTION') {
      this.say(f.gear.name + ' · Deflected!', 2, 0.85);
    } else if (e.type === 'evade')
      this.say(mine ? 'Evaded! · Dash back in' : f.gear.name + ' evades', 2);
    else if (e.type === 'impact' && e.text === 'PUNISH') this.say(f.gear.name + ' · Punish!', 2);
    else if (e.type === 'whiff') this.say(f.gear.name + ' missed · Opening!', 2);
    else if (
      e.type === 'vault' ||
      e.type === 'counter' ||
      e.type === 'clash-win' ||
      e.type === 'save' ||
      e.type === 'recover'
    )
      this.say(f.gear.name + ' · ' + e.text.replaceAll('_', ' '), 2);
    else if (e.type === 'ko') this.say(f.gear.name + ' · ' + e.text.replaceAll('-', ' '), 4);
    else if (mine && e.type === 'snap') this.say('Snap cut · Pursuit', 1, 0.9);
    else if (mine && e.type === 'vt')
      this.say(f.vt === 'FRONT_DASH' ? 'Forward VT · Ram' : 'Rear VT · Deflect', 1, 0.9);
  }
  private ticker(f: GearState, context: string) {
    const t = $('eventTicker'),
      s = this.s;
    const w = s.world,
      rival = w.fighters[f.target];
    const driving = !f.ai && !f.ko;
    const pilot = driving && !f.coach;
    const beat = showdownProgress(f);
    let line = '',
      cue = '',
      fraction = 0;
    if (s.screen === 'fight' && (!this.expanded || this.challenge > 0 || beat >= 0)) {
      // Only offer a response while the simulator still accepts it.
      if (pilot && w.lesson && !w.surgeReady && (f.clash || f.inverted || f.rim)) {
        line = f.clash ? 'Weapon lock · Pilot pushing' : 'Pilot recovering';
      } else if (pilot && beat >= 0) {
        cue = 'beat';
        fraction = beat;
        line = mechanics(f).beatHit
          ? 'Perfect timing! · Hold Surge'
          : onBeat(f)
            ? 'Tap Surge now!'
            : beat < 0.43
              ? 'Hold Surge · Tap on gold'
              : 'Hold Surge · Push!';
      } else if (
        pilot &&
        !f.phase &&
        !f.clash &&
        !f.rim &&
        !f.inverted &&
        !this.challenge &&
        mechanics(f).blockUntil > w.time
      ) {
        line = 'Braced · Holding ground';
      } else if (pilot && !s.guided && context === 'BLOCK!' && !this.challenge) {
        line = 'Surge blocks · Spin dodges late';
        fraction = (rival.phaseTime - DODGE_WINDOW) / 1.15;
        cue = 'surge';
      } else if (pilot && s.guided) {
        const tip = suggestion(w);
        const retry = s.drill;
        if (retry?.success) line = retry.success;
        else if (retry && w.time < retry.cue.at - 0.04 && tip?.id !== retry.cue.id)
          line = objective(retry.cue);
        else if (tip) {
          cue = tip.key;
          line =
            tip.hold && f.surgeHeld
              ? tip.id === 'recover'
                ? 'Keep holding · Wheels turning'
                : 'Keep holding Surge!'
              : tip.id === 'punish' && mechanics(f).returnUntil > w.time
                ? 'Dash now · Reversal!'
                : this.guide.line(tip);
          fraction = tip.duration ? tip.seconds / tip.duration : 1;
        } else if (context === 'BLOCK!') line = 'Block now or wait for Spin';
        else if (mechanics(f).overrun > 0) line = 'Exposed · Save one point';
        else if (performance.now() < this.eventUntil) line = this.eventLabel;
        else if (!f.phase && f.battery < 20) line = 'Low battery · Conserve power';
        else if (!f.phase && !f.stun && !f.airborne) {
          if (!w.lesson && s.career.book.matches === 2 && w.time < 4)
            line = 'Hits charge your Signature';
          else if (w.time < 2.8) line = 'Spin dodges · Dash strikes back';
          else if (mechanics(f).returnRam > w.time) line = 'Dash committed!';

        }
      } else if (pilot && context === 'CLASH!') {
        cue = 'surge';
        fraction = f.clash / mechanics(f).clashTime;
        line = 'Weapon lock · Hold Surge';
      } else if (pilot && context === 'RECOVER!') {
        cue = 'surge';
        fraction = f.inverted / 5;
        line = 'Hold Surge to self-right';
      } else if (pilot && context === 'RIM SAVE!') {
        cue = 'surge';
        fraction = f.rim / 0.45;
        line = 'Tap Surge to hook the rim!';
      } else if (driving && this.challenge) {
        cue = 'signature';
        fraction = this.challenge / CLASH_WINDOW;
        line = 'Tap Signature to duel!';
      } else if (pilot && context === 'COUNTER!') {
        cue = 'surge';
        fraction = rival.telegraph / 0.32;
        line = this.canEvade ? 'Spin to dodge · Surge to counter' : 'Surge now · Counter!';
      } else if (driving && this.canEvade) {
        cue = 'spin';
        fraction = rival.phase ? rival.phaseTime / DODGE_WINDOW : rival.telegraph / 0.32;
        line = 'Spin now · Dodge!';
      } else if (
        driving &&
        !f.phase &&
        !f.clash &&
        !f.inverted &&
        !f.rim &&
        rival?.phase === 'APEX' &&
        rival.phaseTime > DODGE_WINDOW &&
        !waitFor(w, f, 'spin') &&
        w.time >= mechanics(f).slipReady &&
        !rival.clash &&
        !f.stun &&
        !f.airborne
      ) {
        line = 'Get ready to dodge';
      } else if (driving && this.opening) {
        cue = 'dash';
        fraction = Math.max(rival.opening, rival.phase === 'RECOVERY' ? rival.phaseTime : 0) / 0.65;
        line = 'Opening · Dash now!';
      } else if (
        driving &&
        !f.phase &&
        !f.clash &&
        !f.inverted &&
        !f.rim &&
        rival?.telegraph > 0 &&
        !rival.phase &&
        rival.target === f.id &&
        !waitFor(w, f, 'spin') &&
        f.vt !== 'REAR_SPIN'
      ) {
        cue = 'spin';
        fraction = rival.telegraph / 0.32;
        line = 'Incoming · Spin to deflect';
      } else if (driving && mechanics(f).overrun > 0) line = 'Exposed · Save one point';
      else if (driving && !w.lesson && this.bothPrimed && w.time < this.primedUntil) {
        line = 'Both charged · Tap Signature on gold';
      } else if (performance.now() < this.eventUntil) line = this.eventLabel;
      else if (!f.phase && pilot && f.battery < 20) line = 'Low battery · Conserve power';
      else if (
        this.a.guidance &&
        !f.phase &&
        pilot &&
        w.time > 1 &&
        w.time < 4.5 &&
        !waitFor(w, f, 'dash') &&
        this.unseen.has('dash')
      )
        line = 'Dash to ram · Spin to deflect';
      else if (
        this.a.guidance &&
        !f.phase &&
        pilot &&
        w.time > 5 &&
        w.time < 9 &&
        (!w.lesson || w.surgeReady) &&
        !waitFor(w, f, 'surge') &&
        this.unseen.has('surge') &&
        f.stun <= 0.28
      )
        line = 'Surge turns toward your rival';
    }
    if (!s.drill && pilot) {
      const reminder = line !== this.eventLabel;
      const message = this.guide.reminder(reminder ? line : '');
      if (reminder) line = message;
    }
    // Clear expired instructions, including the live region for screen readers.
    const highlight = s.guided ? (cue === 'beat' ? 'surge' : cue) : '';
    for (let i = 0; i < this.buttons.length; i++)
      this.buttons[i].classList.toggle('suggested', commands[i] === highlight);
    text(t.firstElementChild!, line);
    attr(t, 'data-cue', cue);
    t.classList.toggle('on', !!line);
    t.classList.toggle('on-beat', cue === 'beat' && onBeat(f));
    if (cue) t.style.setProperty('--cursor', pct(fraction * 100));
  }
  private paintPlates(f: GearState) {
    const s = this.s,
      w = s.world;
    const rival = w.fighters[f.clash > 0 ? mechanics(f).clashEnemy : f.target] || w.fighters[1];
    this.plates[0].paint(f, this.expanded, s.winner);
    if (rival) this.plates[1].paint(rival, this.expanded, s.winner);
    const lock = f.clash > 0 && w.fighters[mechanics(f).clashEnemy];
    text(
      $('boutNo'),
      lock
        ? 'Pressure'
        : s.quick
          ? s.practice
            ? s.drill
              ? 'Retry play'
              : 'Practice'
            : s.settings.tier === 1
              ? 'Rookie'
              : 'Quick battle'
          : w.round === 4
            ? 'Sudden death'
            : 'Round ' + w.round,
    );
    const score = $('score');
    score.classList.toggle('pressure', !!lock);
    if (!lock && score.hasAttribute('aria-label')) score.removeAttribute('aria-label');
    if (lock) {
      // Both meters include the capped motor impulse. At zero pressure the
      // center mark stays neutral until the first contact input.
      const a = mechanics(f),
        b = mechanics(lock);
      const own = a.clashScore + a.impulse;
      const total = own + b.clashScore + b.impulse;
      const share = pct(total ? (100 * own) / total : 50);
      text(score, '');
      score.style.setProperty('--share', share);
      attr(score, 'aria-label', f.gear.name + ' pressure ' + share);
    } else if (s.drill) {
      text(score, 'Practice');
    } else if (w.lesson) {
      text(score, '');
    } else if (s.quick && !s.showdown && !s.practice) {
      const c = s.career;
      text(
        score,
        (f.perfect ? '★' : '☆') + ' ' + (c.reversals ? '★' : '☆') + ' ' + (c.strikes ? '★' : '☆'),
      );
    } else if (w.fighters.length > 2) {
      let alive = 0;
      for (const fighter of w.fighters) if (!fighter.ko) alive++;
      text(score, alive + ' alive');
    } else {
      text(
        score,
        (s.wins[0] === 0 ? '○ ○' : s.wins[0] === 1 ? '● ○' : '● ●') +
          '   /   ' +
          (s.wins[1] === 0 ? '○ ○' : s.wins[1] === 1 ? '○ ●' : '● ●'),
      );
    }
    const speed = $('speedBtn');
    visible(speed, s.settings.mode === 'spectator');
    visible($('cleanBtn'), s.settings.mode === 'spectator');
    if (!speed.hidden) text(speed, s.settings.speed + '×');
    attr($('muteBtn'), 'aria-pressed', String(this.a.muted));
    attr($('muteBtn'), 'aria-label', this.a.muted ? 'Unmute sound' : 'Mute sound');
    attr($('telemetryBtn'), 'aria-expanded', String(this.expanded));
    text($('cameraBtn').lastElementChild!, this.a.director.replaceAll('_', ' '));
    attr($('cameraBtn'), 'aria-label', 'Change camera, currently ' + this.a.director);
  }
  private paintButtons(f: GearState, context: string) {
    const situational = context !== 'SNAP CUT';
    const rival = this.s.world.fighters[f.target];
    const locked = !!(f.clash || f.rim || f.inverted || f.phase);
    const canEvade = (this.canEvade = !locked && canSidestep(this.s.world, f));
    this.opening = !!(
      rival &&
      !rival.ko &&
      (rival.opening > 0 || rival.phase === 'RECOVERY') &&
      !locked &&
      !waitFor(this.s.world, f, 'dash') &&
      !f.stun &&
      !f.airborne
    );
    const low = f.battery < signatureCost(f);
    const risk = f.damage > 65 || f.battery < 25;
    const ready = !this.s.world.lesson && f.spirit >= 100 && !low && f.damage < 99 && !locked;
    // At full charge with the controls unlocked, the duel check tests whether
    // the pilot can survive the exact wear and battery cost of this move.
    const lethal = ready && !f.ko && !signatureCanDuel(f);
    const warning = 'Signature would break your gear';
    if (lethal && !this.lethal) this.say(warning, 3, 2.2);
    if (!lethal && this.eventLabel === warning) this.eventUntil = 0;
    this.lethal = lethal;
    const both = !!(!this.s.world.lesson && rival && signatureCanDuel(f) && signatureCanDuel(rival));
    if (both && !this.bothPrimed && !this.primedHintShown) {
      this.primedUntil = this.s.world.time + 1.8;
      this.primedHintShown = true;
    }
    this.bothPrimed = both;
    const signature = this.buttons[3];
    attr(signature, 'data-duel', this.challenge > 0 ? 'answer' : both ? 'primed' : '');
    if (!this.s.guided && ready && !lethal && !this.armed && !both && !this.challenge) {
      this.say(risk ? 'Signature ready · Wear risk!' : '100% Spirit · Tap Signature', 2);
    }
    // Losing control to a lock and regaining it isn't a fresh charge.
    if (ready || f.spirit < 100) this.armed = ready;
    const showdown = showdownProgress(f) >= 0;
    const w = this.s.world,
      motor = mechanics(f);
    const chain = motor.returnUntil > w.time && !f.cooldown && !locked && !f.stun;
    for (let n = 0; n < 3; n++) {
      const cell = this.points.children[n + 1] as HTMLElement;
      const fill = pct((motor.tp - n) * 100);
      if (cell.style.getPropertyValue('--fill') !== fill) cell.style.setProperty('--fill', fill);
      cell.classList.toggle('full', motor.tp >= n + 1);
    }
    if (motor.tp < 2 || chain) this.pointsKnown = true;
    const emergency = (!w.lesson || w.surgeReady) && (f.clash || f.rim || f.inverted);
    const state = emergency
      ? 'Free Surge'
      : chain
        ? 'Free Dash'
        : motor.overrun > 0
          ? 'Exposed!'
          : motor.tp < 1
            ? 'Recharging'
            : motor.tp < 2
              ? 'Last point'
              : 'Points';
    text(this.points.lastElementChild!, state);
    attr(this.points, 'data-state', state);
    const timedTap = showdown && onBeat(f) && !mechanics(f).beatHit;
    for (let i = 0; i < this.buttons.length; i++) {
      const b = this.buttons[i];
      if (i === 2) visible(b, !f.coach && (!w.lesson || !!w.surgeReady));
      if (i === 3) visible(b, !w.lesson);
      if (b.hidden) {
        b.classList.remove('suggested', 'armed');
        continue;
      }
      const active = (i === 0 && f.vt === 'FRONT_DASH') || (i === 1 && f.vt === 'REAR_SPIN');
      const key = commands[i];
      const cd = waitFor(w, f, key);
      const fee = i === 0 && chain ? 0 : cost(f, key);
      const pips = !this.pointsKnown ? '' : fee === 2 ? '◆◆' : fee ? '◆' : '';
      text(b.querySelector('.tp-cost')!, pips);
      const empty = fee > motor.tp;
      b.classList.toggle('out-tp', empty);
      const remaining =
        i === 3 ? 100 - f.spirit : (cd * 100) / (empty ? fee * TP_SECONDS : i === 0 ? 1.18 : 1.8);
      const cool = pct(remaining);
      if (b.style.getPropertyValue('--cool') !== cool) b.style.setProperty('--cool', cool);
      if (i < 2) attr(b, 'aria-pressed', String(active));
      if (i === 2) {
        const hold = this.s.guided && (f.inverted > 0 || !!f.clash) && !showdown;
        text(
          b.querySelector('b')!,
          timedTap ? 'Tap!' : hold ? 'Hold!' : situational ? context : 'Surge',
        );
      }
      let hint: string;
      if (i === 0)
        hint = chain ? 'Return!' : this.opening ? 'Punish!' : 'Ram';
      else if (i === 1) hint = canEvade ? 'Evade!' : 'Deflect';
      else if (i === 2) hint = situational ? 'Surge' : 'Snap cut';
      else if (f.phase) hint = 'Active';
      else if (this.challenge > 0) hint = 'Duel ' + Math.max(0.01, this.challenge).toFixed(2) + 's';
      else if (low) hint = 'Low power';
      else if (f.damage >= 99) hint = 'Cracked';
      else if (lethal) hint = 'Self KO';
      else if (ready && risk) hint = 'Wear risk!';
      else if (both) hint = 'Duel ready';
      else hint = ready ? 'Ready!' : 'Spirit ' + pct(f.spirit);
      text(
        b.querySelector('small')!,
        empty ? (fee === 1 ? '1 point' : '2 points') : cd > 0 ? Math.max(0.1, cd).toFixed(1) + ' s' : hint,
      );
      b.classList.toggle(
        'armed',
        !this.s.guided &&
          ((i === 0 && this.opening) ||
            (i === 1 && canEvade) ||
            (i === 2 && situational) ||
            (i === 3 && ready && !lethal)),
      );
      b.classList.toggle('warn', i === 3 && ready && risk && !lethal);
      if (i === 3) b.classList.toggle('lethal', lethal);
      attr(
        b,
        'aria-disabled',
        String(
          i === 3
            ? !ready
            : i === 2
              ? !situational && (cd > 0 || !!f.phase || f.stun > 0.28)
              : locked ||
                cd > 0 ||
                (i === 0 && !!f.stun) ||
                (i === 1 && active && !canEvade && !rival?.telegraph),
        ),
      );
    }
  }
  update(dt: number) {
    const s = this.s,
      w = s.world,
      f = w.fighters[0];
    if (
      s.paused ||
      s.replay.playing ||
      !(s.screen === 'launch' || s.screen === 'fight' || s.screen === 'finish')
    ) {
      this.suspend();
      return;
    }
    if (w !== this.world) {
      this.clearInput();
      this.world = w;
      this.guide.input();
      this.guide.reminder('');
      this.pointsKnown = !s.quick || s.showdown || s.practice || !s.guided || this.a.allCommands;
      this.board.classList.toggle('lesson', !!w.lesson);
      if (this.board.classList.contains('clean-feed') && s.settings.mode !== 'spectator')
        $('cleanBtn').click();
      this.featUntil = 0;
      this.routes = false;
      this.armed = this.lethal = this.locked = this.expanded = false;
      this.challenge = this.primedUntil = 0;
      this.bothPrimed = this.primedHintShown = false;
      this.eventUntil = 0;
      this.lastLine = -10;
      this.surge = '';
      this.detailDelay = 0;
    }
    this.board.classList.toggle('guided', s.guided);
    visible(this.board, true);
    const playing = s.screen === 'fight' && !f.ai && !f.ko;
    this.board.classList.toggle('during-launch', s.screen === 'launch' && !f.ai);
    visible(this.feat, playing && performance.now() < this.featUntil);
    if (playing && $('tactics').hidden) this.detailDelay = 0;
    visible($('tactics'), playing);
    if (s.screen === 'launch' || (s.screen === 'fight' && w.time < 1.2)) this.launch();
    else visible(this.bay, false);
    const seconds = Math.max(0, Math.ceil(s.clock));
    text($('clock'), clocks[seconds]);
    const context = playing && (!w.lesson || w.surgeReady) ? surgeLabel(f, w) : '';
    // Read the same clock as the resolver. Respond on the first displayed
    // frame of a challenge and retire the invitation immediately on expiry.
    const challenge = playing && !w.lesson ? challengeRemaining(w, f) : 0;
    const changed = challenge > 0 !== this.challenge > 0;
    this.challenge = challenge;
    this.detailDelay -= dt;
    // A hit can turn a ready finisher into a self KO between telemetry updates.
    const charged = f.spirit >= 100;
    const hit = this.shownDamage !== f.damage || this.charged !== charged;
    if (changed || hit || this.detailDelay <= 0 || context !== this.surge) {
      this.shownDamage = f.damage;
      this.charged = charged;
      this.surge = context;
      const rival = w.fighters[f.target];
      this.detailDelay =
        f.clash || f.rim || rival?.phase || rival?.telegraph || rival?.opening ? 0.025 : 0.075;
      this.paintPlates(f);
      if (playing) this.paintButtons(f, context);
      this.ticker(f, context);
    }
    visible(this.points, playing && this.pointsKnown);
  }
}
