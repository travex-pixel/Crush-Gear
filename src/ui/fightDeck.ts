import type { Actions } from './actions.ts';
import type { Session } from '../sim/game/session.ts';
import type { Command, Launch, GearState, World } from '../sim/types.ts';
import type { SimEvent } from '../sim/events.ts';
import { mechanics } from '../sim/combat/state.ts';
import { surgeLabel } from '../sim/combatResolver.ts';
import { signatureCost } from '../sim/combat/signatures.ts';
import { asset, BADGES } from '../render/assetManifest.ts';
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
const pct = (n: number) => Math.max(0, Math.min(100, Math.floor(n))) + '%';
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
  private cells: NodeListOf<HTMLElement>;
  private data: NodeListOf<HTMLElement>;
  private readings: HTMLElement;
  constructor(id: string) {
    const root = (this.root = $(id));
    root.className = 'fight-plate';
    root.innerHTML = `<div class="fight-name"><b></b><small></small></div>
  <div class="fight-meter"><span>DMG</span><i><u></u></i><strong></strong></div>
  <div class="fight-meter fight-spirit"><span>Spirit</span><i><u></u></i><strong></strong></div>
  <div class="fight-live"><em></em><i><u></u></i><small></small></div>
  <div class="fight-readings" hidden>${['Battery', 'Voltage', 'Motor', 'Weapon', 'Body', 'Wheels', 'Spirit'].map((name) => `<div>${name}<b></b></div>`).join('')}</div>`;
    this.cells = root.querySelectorAll('.fight-name > *, u, strong, em, .fight-live small');
    this.readings = root.lastElementChild as HTMLElement;
    this.readings.dataset.side = id;
    this.data = this.readings.querySelectorAll('b');
    root.parentElement!.append(this.readings);
  }
  paint(f: GearState, expanded: boolean) {
    const el = this.cells;
    text(el[0], f.gear.name);
    text(el[1], f.gear.code);
    const dmg = pct(f.damage),
      spirit = pct(f.spirit),
      bat = pct(f.battery);
    if (el[3].textContent !== dmg) {
      el[2].style.width = dmg;
      text(el[3], dmg);
    }
    if (el[5].textContent !== spirit) {
      el[4].style.width = spirit;
      text(el[5], spirit);
    }
    text(el[6], f.ko ? 'OUT' : f.vt === 'FRONT_DASH' ? 'DASH' : f.vt === 'REAR_SPIN' ? 'SPIN' : 'BAL');
    if (el[7].style.width !== bat) el[7].style.width = bat;
    const rpm = Math.round(f.rpm) + ' RPM';
    text(el[8], rpm);
    this.root.classList.toggle('worn', f.damage > 65);
    this.root.classList.toggle('critical', f.damage >= 85);
    this.root.classList.toggle('charged', f.spirit >= 100);
    this.root.classList.toggle('draining', f.battery < 25);
    this.root.classList.toggle('winding', f.telegraph > 0);
    visible(this.readings, expanded);
    if (expanded) {
      const v = this.data;
      text(v[0], bat);
      text(v[1], f.voltage.toFixed(2) + ' V');
      text(v[2], rpm);
      text(v[3], pct(f.weaponDamage));
      text(v[4], pct(f.bodyDamage));
      text(v[5], pct(f.wheelDamage));
      text(v[6], spirit);
    }
  }
}

export class FightDeck {
  private s: Session;
  private a: Actions;
  private board = $('board');
  private bay = $('launchBay');
  private plates = [new Plate('leftGear'), new Plate('rightGear')];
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
  private detailDelay = 0;
  private surge = '';
  private armed = false;

  constructor(s: Session, a: Actions) {
    this.s = s;
    this.a = a;
    $('leftGear').parentElement!.className = 'fight-bug';
    $('clock').parentElement!.className = 'fight-clock';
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
      attr($('cleanBtn'), 'aria-label', clean ? 'Show broadcast graphics' : 'Hide broadcast graphics');
    };
    $('muteBtn').onclick = () => a.mute();
    $('cameraBtn').onclick = () => a.camera();
    $('pauseBtn').onclick = () => a.pause();
    $('telemetryBtn').onclick = () => {
      this.expanded = !this.expanded;
      this.detailDelay = 0;
      a.cue('move');
    };
    $('tactics').innerHTML = commands
      .map(
        (
          key,
          i,
        ) => `<button data-command="${key}" title="${actions[key]}" aria-keyshortcuts="${'QWER'[i]} ${i + 1}">
   <kbd>${'QWER'[i]}</kbd>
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
    this.bay.innerHTML = `<div id="launchPrompt" aria-live="polite"><b id="setupCall"></b></div>
  <div class="launch-inputs">${lines.map(([id, name, path]) => `<button data-do="line-${id}">${svg(path)}${name}</button>`).join('')}
  <button id="releaseGear" aria-label="Launch, release on gold" aria-keyshortcuts="Space"><i></i><span>Launch<small>Release on gold</small></span></button></div>`;
    $('launchPrompt').prepend(asset(BADGES.perfectLaunch));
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
      if (!key && code !== 'KeyC' && code !== 'KeyM' && code !== 'KeyP' && code !== 'Escape') return;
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
      f.ai ||
      f.ko ||
      (f.coach && key === 'surge')
    )
      return;
    this.held.set(source, key);
    this.buttons[commands.indexOf(key)].classList.add('pressed');
    this.a.command(key, true);
    this.detailDelay = 0;
    this.unseen.delete(key);
    if (key === 'signature' && f.spirit < 100 && !f.phase)
      this.say('Build Spirit with hits and counters', 1);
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
    visible(bay, !go || (perfect && !f.phase && s.world.time < 0.94));
    if (bay.hidden) return;
    visible(bay.lastElementChild as HTMLElement, !go && !f.ai);
    const sweet = left <= 0.30001 && !this.locked && !f.ai;
    text(
      $('setupCall'),
      perfect
        ? 'Perfect launch!'
        : sweet
          ? 'Release!'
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
    text(b.querySelector('small')!, this.locked ? 'Armed' : sweet ? 'Now!' : 'Release on gold');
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
    if (e.type === 'telegraph' && f.ai && e.target === 0 && !s.world.fighters[0].ai) {
      this.say('Incoming dash · Spin to deflect', 2, 0.7);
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
    const pilot = !f.ai && !f.ko && !f.coach;
    let line = '';
    if (!this.expanded && s.screen === 'fight' && (!f.phase || f.clash)) {
      if (pilot && context === 'CLASH!') line = 'Clash! · Tap or hold Surge';
      else if (pilot && context === 'RECOVER!') line = 'Hold Surge to self-right';
      else if (pilot && context === 'RIM SAVE!') line = 'Surge now · Hook the rim!';
      else if (pilot && context === 'COUNTER!') line = 'Surge now · Counter!';
      else if (performance.now() < this.eventUntil) line = this.eventLabel;
      else if (pilot && f.battery < 20) line = 'Low battery · Conserve power';
      else if (pilot && s.world.time > 1 && s.world.time < 4.5 && this.unseen.has('dash'))
        line = 'Dash to ram · Spin to deflect';
      else if (
        pilot &&
        s.world.time > 5 &&
        s.world.time < 9 &&
        this.unseen.has('surge') &&
        f.stun <= 0.28
      )
        line = 'Tap Surge to snap toward your rival';
    }
    if (line) text(t, line);
    t.classList.toggle('on', !!line);
  }
  private paintPlates(f: GearState) {
    const s = this.s,
      w = s.world;
    const rival = w.fighters[f.target] || w.fighters[1];
    this.plates[0].paint(f, this.expanded);
    if (rival) this.plates[1].paint(rival, this.expanded);
    text($('boutNo'), s.quick ? 'Quick battle' : w.round === 4 ? 'Sudden death' : 'Round ' + w.round);
    const score = $('score');
    if (w.fighters.length > 2) {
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
    const canEvade =
      rival &&
      mechanics(f).slipReady <= this.s.world.time &&
      !f.stun &&
      !f.airborne &&
      (rival.phase === 'APEX' || (rival.phase === 'CALLOUT' && rival.phaseTime <= 0.15)) &&
      Math.hypot(rival.x - f.x, rival.z - f.z) <= 8;
    const locked = !!(f.clash || f.rim || f.inverted || f.phase);
    const low = f.battery < signatureCost(f);
    const risk = f.damage > 65 || f.battery < 25;
    const ready = f.spirit >= 100 && !low && f.damage < 99 && !locked;
    if (ready && !this.armed) this.say('Ready · ' + f.gear.moves[f.moveIndex], 2);
    this.armed = ready;
    for (let i = 0; i < this.buttons.length; i++) {
      const b = this.buttons[i];
      const active = (i === 0 && f.vt === 'FRONT_DASH') || (i === 1 && f.vt === 'REAR_SPIN');
      const cd = i === 0 ? f.cooldown : i === 2 && !situational ? mechanics(f).snapCooldown : 0;
      const remaining = i === 3 ? 100 - f.spirit : (cd * 100) / (i === 0 ? 1.18 : 1.8);
      const cool = pct(remaining);
      if (b.style.getPropertyValue('--cool') !== cool) b.style.setProperty('--cool', cool);
      if (i < 2) attr(b, 'aria-pressed', String(active));
      if (i === 2) {
        visible(b, !f.coach);
        text(b.querySelector('b')!, situational ? context : 'Surge');
      }
      const hint =
        i === 0
          ? active
            ? 'Front VT'
            : 'Ram'
          : i === 1
            ? canEvade
              ? 'Evade!'
              : active
                ? 'Rear VT'
                : 'Deflect'
            : i === 2
              ? situational
                ? 'Surge'
                : 'Snap cut'
              : low
                ? 'Low power'
                : f.damage >= 99
                  ? 'Cracked'
                  : risk
                    ? 'Wear risk!'
                    : ready
                      ? 'Ready!'
                      : pct(f.spirit);
      text(b.querySelector('small')!, cd > 0 ? cd.toFixed(1) + ' s' : hint);
      b.classList.toggle(
        'armed',
        (i === 1 && canEvade) || (i === 2 && situational) || (i === 3 && ready),
      );
      b.classList.toggle('warn', i === 3 && risk);
      attr(
        b,
        'aria-disabled',
        String(
          i === 3 ? !ready : i === 2 ? !situational && (cd > 0 || !!f.phase || f.stun > 0.28) : locked,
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
      if (this.board.classList.contains('clean-feed') && s.settings.mode !== 'spectator')
        $('cleanBtn').click();
      this.armed = this.locked = this.expanded = false;
      this.eventUntil = 0;
      this.surge = '';
      this.detailDelay = 0;
    }
    visible(this.board, true);
    const playing = s.screen === 'fight' && !f.ai && !f.ko;
    this.board.classList.toggle('during-launch', s.screen === 'launch' && !f.ai);
    visible($('tactics'), playing);
    if (s.screen === 'launch' || (s.screen === 'fight' && w.time < 1.2)) this.launch();
    else visible(this.bay, false);
    const cs = Math.max(0, Math.ceil(s.clock * 100));
    text(
      $('clock'),
      pad(Math.floor(cs / 6000)) + ':' + pad(Math.floor(cs / 100) % 60) + '.' + pad(cs % 100),
    );
    const context = playing ? surgeLabel(f, w) : '';
    this.detailDelay -= dt;
    if (this.detailDelay <= 0 || context !== this.surge) {
      this.surge = context;
      this.detailDelay = 0.075;
      this.paintPlates(f);
      if (playing) this.paintButtons(f, context);
      this.ticker(f, context);
    }
  }
}
