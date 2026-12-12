import { stages } from '../sim/game/tournament.ts';
import { mechanics } from '../sim/combat/state.ts';
import { asset } from '../render/assetManifest.ts';
import { gears } from '../sim/data/gears.ts';
import { arenas } from '../sim/data/arenas.ts';
import { surgeLabel } from '../sim/combatResolver.ts';
import type { Session } from '../sim/game/session.ts';
import type { SimEvent } from '../sim/events.ts';
import type { Command, GearState, Launch, Settings, World } from '../sim/types.ts';
import type { Actions } from './actions.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const setText = (element: HTMLElement, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};
const escape = (value: unknown) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
const readable = (value: string) =>
  value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const wheels = {
  NORMAL_BALANCED: 'Normal · Balanced',
  HIGH_SPEED_SPIKE: 'High-speed spike',
  WIDE_GRIP: 'Wide grip',
};
const biases = {
  FRONT_DASH: 'Front dash',
  REAR_SPIN: 'Rear spin',
  BALANCED: 'Balanced',
};
const modes = {
  singles: 'Singles',
  team: 'Team battle',
  royale: 'Battle royale',
  spectator: 'Spectator',
  coach: 'Coach',
  tournament: 'Tournament',
};
const launchNames: Record<Launch, string> = {
  center: 'Center Charge',
  bank: 'Bank Slingshot',
  tornado: 'Tornado Release',
};
const commands: Command[] = ['dash', 'spin', 'surge', 'signature'];
const keys: Record<string, Command> = {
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
const glyphs = {
  dash: '<path d="M3 6h8l7 6-7 6H3l7-6z"/><path d="m15 5 7 7-7 7"/>',
  spin: '<path d="M20 12a8 8 0 1 1-3-6m-1-4 2 5-5 2"/><path d="M15.5 12a3.5 3.5 0 1 1-3-3.5"/>',
  surge: '<path d="m14 2-10 12h7l-1 8L21 9h-8z"/>',
  signature: '<path d="m12 2 2.5 6.5 6 3.5-6 3-2.5 7-2.5-7-6-3 6-3.5z"/><path d="m18 4 1 3 3 1"/>',
  center: '<path d="M12 21V4m-6 6 6-6 6 6"/>',
  bank: '<path d="m4 20 14-8-9-7m6 1L8 4l2 7"/>',
  tornado: '<path d="M3 7c0-5 18-5 18 0 0 4-16 4-16 7 0 2 10 2 10 4l-4 4"/>',
};
const icon = (name: keyof typeof glyphs) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${glyphs[name]}</svg>`;
const navArrow =
  '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 18 6M6 6h12v12"/></svg>';
const backArrow =
  '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>';
const actionButton = (verb: string, label: string, primary = false) =>
  `<button class="${primary ? 'action' : 'compact'}" data-do="${verb}">${label}</button>`;
const labels = <T extends string>(values: Record<T, string>) => Object.entries(values) as [T, string][];
const ids = (names: string[]) => names.map((name, index) => [String(index), name] as [string, string]);
function selectField(
  name: keyof Settings,
  label: string,
  choices: [string, string][],
  selected: unknown,
  wide = false,
) {
  return `<label class="field${wide ? ' wide' : ''}"><span>${label}</span><select name="${name}" aria-label="${label}">${choices.map(([value, text]) => `<option value="${escape(value)}"${String(selected) === value ? ' selected' : ''}>${escape(text)}</option>`).join('')}</select></label>`;
}
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

class Plate {
  root: HTMLElement;
  name: HTMLElement;
  code: HTMLElement;
  damage: HTMLElement;
  rpm: HTMLElement;
  vt: HTMLElement;
  spirit: HTMLElement;
  battery: HTMLElement;
  constructor(root: HTMLElement) {
    this.root = root;
    root.innerHTML =
      '<div class="gear-id"><b></b><small></small></div><div class="dmg-meter"><span>DMG</span><i></i><strong></strong></div><div class="spirit-meter"><span>SP</span><i></i><em></em></div><div class="power-line"><span class="battery" title="Battery remaining"></span><b class="rpm"></b><span class="vt-state"></span></div>';
    this.name = root.querySelector('.gear-id b')!;
    this.code = root.querySelector('.gear-id small')!;
    this.damage = root.querySelector('.dmg-meter strong')!;
    this.rpm = root.querySelector('.rpm')!;
    this.vt = root.querySelector('.vt-state')!;
    this.spirit = root.querySelector('.spirit-meter em')!;
    this.battery = root.querySelector('.battery')!;
  }
  paint(f: GearState) {
    const damage = Math.round(clamp(f.damage, 0, 100)),
      battery = Math.round(clamp(f.battery, 0, 100)),
      spirit = Math.round(clamp(f.spirit, 0, 100));
    setText(this.name, f.gear.name);
    setText(this.code, f.gear.code);
    setText(this.damage, damage + '%');
    setText(this.spirit, spirit + '%');
    setText(
      this.rpm,
      battery < 20
        ? 'LOW ' + battery + '% · ' + Math.round(f.rpm) + ' RPM'
        : Math.round(f.rpm) + ' RPM',
    );
    setText(
      this.vt,
      {
        FRONT_DASH: 'Front dash',
        REAR_SPIN: 'Rear spin',
        BALANCED: 'Balanced',
      }[f.vt],
    );
    this.battery.setAttribute('aria-label', 'Battery ' + battery + '%');
    this.root.classList.toggle('critical', damage >= 85);
    this.root.classList.toggle('charged', spirit >= 100);
    this.root.classList.toggle('low-power', battery < 25);
    const s = this.root.style;
    s.setProperty('--team', hex(f.gear.accent));
    s.setProperty('--damage', damage + '%');
    s.setProperty('--damage-color', damage >= 65 ? '#ff686b' : damage >= 35 ? '#ffbc59' : '#87dbac');
    s.setProperty('--spirit', spirit + '%');
    s.setProperty('--battery', battery + '%');
    s.setProperty('--battery-color', battery < 25 ? '#ff86b1' : '#adcdd7');
  }
}

export class ArcadeUI {
  private s: Session;
  private a: Actions;
  private last = '';
  private overlay: 'ladder' | '' = '';
  private plates = [new Plate($('leftGear')), new Plate($('rightGear'))];
  private ticks = 0;
  private notifyUntil = 0;
  private eventUntil = 0;
  private microHintUntil = 0;
  private seenHint = false;
  private taught = new Set<Command>();
  private hintCommand: Command | null = null;
  private tutorialComplete = false;
  private activeCommands = new Map<string, Command>();
  private buttons: HTMLButtonElement[];
  private previouslyPaused = false;
  private menuDialog = false;
  private releaseWorld: World | null = null;
  constructor(session: Session, actions: Actions) {
    this.s = session;
    this.a = actions;
    $('tactics').innerHTML = commands
      .map(
        (key, i) =>
          `<button class="cmd ${key}" data-command="${key}" aria-label="${readable(key)}" aria-keyshortcuts="${'QWER'[i]} ${i + 1}"><span class="keycap">${'QWER'[i]}</span>${icon(key)}<b>${readable(key)}</b><small></small></button>`,
      )
      .join('');
    this.buttons = Array.from($('tactics').querySelectorAll('button'));
    for (const [i, stem] of ['badge-vt-dash', 'badge-vt-spin'].entries()) {
      const badge = asset(stem);
      badge.setAttribute('aria-hidden', 'true');
      this.buttons[i].querySelector('svg')?.replaceWith(badge);
    }
    this.bindControls();
    document.addEventListener('click', (ev) => {
      const button = (ev.target as Element).closest<HTMLElement>('[data-do]');
      if (button) this.act(button.dataset.do!);
    });
    $('configuration').addEventListener('change', (ev) => this.change(ev.target as HTMLSelectElement));
    $('utility').addEventListener('close', () => {
      if (this.menuDialog && !this.previouslyPaused && this.s.paused) this.a.pause();
      this.menuDialog = false;
    });
    this.update(0);
  }
  private toast(text: string) {
    setText($('toast'), text);
    this.notifyUntil = performance.now() + 1600;
    $('toast').classList.add('on');
  }
  private act(verb: string) {
    const { s, a } = this;
    if (verb === 'watch') {
      s.watch();
      this.update(0);
      return;
    }
    if (verb === 'skip-replay') {
      s.replay.stop();
      this.update(0);
      return;
    }
    if (verb === 'quick') {
      this.overlay = '';
      a.configure({ arena: 0 });
      a.start('singles');
    } else if (verb === 'tour') {
      this.overlay = 'ladder';
      this.ladder();
    } else if (verb === 'enter-tour') {
      this.overlay = '';
      a.start('tournament');
    } else if (verb === 'home') {
      this.overlay = '';
      a.home();
    } else if (verb === 'garage') {
      this.overlay = '';
      a.garage(true);
    } else if (verb === 'enter') a.start(s.settings.mode);
    else if (verb === 'again') a.start(s.settings.mode);
    else if (verb === 'guide' || verb === 'options') this.dialog(verb);
    else if (verb === 'pause' || verb === 'resume') a.pause();
    else if (verb === 'mute') {
      a.mute();
      this.syncTools();
    } else if (verb === 'camera') {
      a.camera();
      this.syncTools();
    } else if (verb === 'speed' && s.settings.mode === 'spectator') {
      const rates = [0.5, 1, 2];
      a.configure({
        speed: rates[(rates.indexOf(s.settings.speed) + 1) % rates.length],
      });
      this.syncTools();
    } else if (verb === 'patch' || verb === 'wheel' || verb === 'vt' || verb === 'go') {
      a.pit(verb);
      if (s.screen === 'pit') this.pit();
    } else if (verb === 'export') {
      const field = $<HTMLInputElement>('buildCode');
      field.value = a.exportCode();
      field.select();
      this.toast('Build code ready to copy');
    } else if (verb === 'import') {
      const code = $<HTMLInputElement>('buildCode').value.trim();
      if (a.importCode(code)) {
        this.garage();
        this.toast('Build loaded');
      } else this.toast('Unrecognised build code');
    } else if (verb.startsWith('line-')) {
      a.launch(verb.slice(5) as Launch);
      this.updateLaunch();
    }
    this.update(1);
  }
  private dialog(kind: string) {
    const dlg = $<HTMLDialogElement>('utility');
    if (dlg.open) return;
    this.previouslyPaused = this.s.paused;
    this.menuDialog = true;
    if (!this.s.paused && ['launch', 'fight', 'pit'].includes(this.s.screen)) this.a.pause();
    $('utilityBody').innerHTML =
      kind === 'guide'
        ? '<small class="kicker">PIT MANUAL</small><h2>Call the fight</h2>' +
          [
            [
              'Launch',
              'Select a launch line. Hold and release Launch or Space as the gold ring closes.',
            ],
            ['Q / Dash', 'Commit to a forward pass. Attack an opening before the rival turns.'],
            ['W / Spin', 'Swing the rear around. Use spin against a rival diving at your flank.'],
            [
              'E / Surge',
              'React to the bowl. Press or hold to recover, counter or push through contact.',
            ],
            [
              'R / Signature',
              'Fill spirit to 100%, then unleash the equipped move. High damage and low battery increase wear risk.',
            ],
            ['Pit stop', 'Between rounds, swap wheels, change VT bias or spend your patch.'],
          ]
            .map(([key, text]) => `<div class="guide-row"><b>${key}</b><span>${text}</span></div>`)
            .join('')
        : `<small class="kicker">BROADCAST DESK</small><h2>Settings</h2><div class="dialog-actions">${actionButton('mute', this.a.muted ? 'Unmute audio' : 'Mute audio')}${actionButton('camera', 'Camera · ' + this.a.director)}</div><p class="profile-copy">Press P to pause, M for sound and C to change camera during a match.</p>`;
    dlg.showModal();
  }
  private change(target: HTMLSelectElement) {
    const name = target.name as keyof Settings;
    if (!name || target.tagName !== 'SELECT') return;
    const number = ['gear', 'rival', 'arena', 'tier', 'speed', 'move'].includes(name);
    this.a.configure({ [name]: number ? Number(target.value) : target.value });
    if (name === 'gear' || name === 'mode' || name === 'arena') this.garage();
  }
  private garage() {
    const cfg = this.s.settings,
      gear = gears[cfg.gear];
    const g = ids(gears.map((x) => x.name)),
      arena = arenas[cfg.arena];
    $('configuration').innerHTML = `<div class="form-grid">
      ${selectField('gear', 'Your machine', g, cfg.gear, true)}
      ${selectField('mode', 'Match format', labels(modes), cfg.mode)}
      ${selectField('rival', 'Rival', g, cfg.rival)}
      ${selectField('arena', 'Venue', ids(arenas.map((x) => x.name)), cfg.arena, true)}
      ${selectField('wheel', 'Wheel set', labels(wheels), cfg.wheel)}
      ${selectField('vt', 'VT bias', labels(biases), cfg.vt)}
      ${selectField('move', 'Signature move', ids(gear.moves), cfg.move, true)}
      ${selectField(
        'tier',
        'Rival tier',
        [
          ['1', 'Rookie'],
          ['2', 'Club'],
          ['3', 'Ace'],
          ['4', 'Champion'],
        ],
        cfg.tier,
      )}
      ${selectField(
        'speed',
        'Speed',
        [
          ['0.5', 'Half speed'],
          ['1', 'Real time'],
          ['2', '2×'],
        ],
        cfg.speed,
      )}
      </div>
      <details><summary>Machine specifications</summary><p class="profile-copy">${escape(gear.team)} · ${readable(gear.personality)}<br>${readable(gear.chassis)} · ${readable(gear.weapon)}${gear.rear ? ' / ' + readable(gear.rear) : ''}<br>Speed ${gear.speed} · Mass ${gear.mass} · Power ${gear.power}</p></details>
      <details><summary>Import or export build</summary><div class="code-row"><input id="buildCode" class="code-input" aria-label="Build code" placeholder="Build code" autocomplete="off" spellcheck="false">${actionButton('export', 'Export')}${actionButton('import', 'Import')}</div></details>`;
    setText($('gearName'), gear.name);
    setText($('gearCode'), gear.code + ' / ' + gear.team);
    setText($('pilotName'), gear.fighter);
    setText($('garageHeading'), 'Machine garage');
    $('enterMatch').innerHTML =
      (cfg.mode === 'spectator' ? 'Start broadcast' : 'To the launch bay') + navArrow;
    $('dossier').style.borderColor = hex(gear.accent);
    $('paddock').setAttribute('aria-label', 'Match setup at ' + arena.name);
  }
  private ladder() {
    const { ladder } = this.s;
    const rival = gears[ladder.rival] || gears[0];
    $('ladderBody').innerHTML =
      `<header class="panel-head"><button class="back" data-do="home" aria-label="Return to title">${backArrow}</button><div><small class="kicker">CHAMPIONSHIP</small><h2>Tournament ladder</h2></div></header><div class="scroll"><ol class="bracket">${stages.map(({ name: label }, i) => `<li class="${ladder.champion || i + 1 < ladder.tier ? 'done' : i + 1 === ladder.tier ? 'current' : ''}"><b>0${i + 1}</b><span>${label}</span><em>${ladder.champion || i + 1 < ladder.tier ? 'Cleared' : i + 1 === ladder.tier ? 'Next' : ''}</em></li>`).join('')}</ol><p class="lead">${ladder.champion ? 'Cup champion' : `Next rival · ${escape(rival.name)}`} · ${ladder.points} points</p></div>${actionButton('enter-tour', (ladder.champion ? 'Defend the cup' : 'Enter tournament') + navArrow, true)}`;
  }
  private drawLaunch() {
    const owner = this.s.world.fighters[0];
    const lines: Launch[] = owner.gear.tornado ? ['center', 'bank', 'tornado'] : ['center', 'bank'];
    $('launchBay').innerHTML =
      `<div class="launch-caption"><small class="kicker">LAUNCH BAY</small><b id="setupCall">Gear fighters!</b></div><div class="launch-choices">${lines.map((k) => `<button data-do="line-${k}" aria-pressed="false">${icon(k)}<span>${launchNames[k]}</span></button>`).join('')}</div><button id="releaseGear" aria-label="Release launch"><span class="ring"><i></i></span><span>Launch <small>Release on gold</small></span></button>`;
    const button = $('releaseGear');
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId);
      button.classList.add('held');
    };
    button.onpointercancel = () => button.classList.remove('held');
    button.onpointerup = () => {
      button.classList.remove('held');
      this.lockLaunch();
    };
    button.onclick = (e) => {
      if (e.detail === 0) this.lockLaunch();
    };
    this.updateLaunch();
  }
  private lockLaunch() {
    if (
      this.releaseWorld === this.s.world ||
      this.s.paused ||
      this.s.screen !== 'launch' ||
      this.s.settings.mode === 'spectator'
    )
      return;
    this.releaseWorld = this.s.world;
    this.a.perfect();
    this.updateLaunch();
  }
  private updateLaunch() {
    const f = this.s.world.fighters[0],
      left = this.s.remaining;
    const locked = this.releaseWorld === this.s.world;
    for (const el of $('launchBay').querySelectorAll<HTMLButtonElement>('button[data-do]')) {
      el.disabled = locked;
      el.setAttribute('aria-pressed', String(el.getAttribute('data-do') === 'line-' + f.launch));
    }
    const button = $<HTMLButtonElement>('releaseGear');
    button.disabled = locked;
    setText(button.querySelector('small')!, locked ? 'Line locked' : 'Release on gold');
    if (this.s.settings.mode === 'spectator') return;
    $('releaseGear').style.setProperty('--shrink', String(0.42 + clamp(left / 2.8, 0, 1) * 0.58));
    $('releaseGear').classList.toggle('sweet', left <= 0.3 || f.perfect);
    setText(
      $('setupCall'),
      f.perfect
        ? 'Perfect launch!'
        : locked
          ? 'Launch armed'
          : left > 1.9
            ? 'Gear fighters!'
            : left > 0.85
              ? 'Set up!'
              : left > 0.3
                ? 'Ready!'
                : 'Release!',
    );
  }
  private pit() {
    const s = this.s;
    const observer = s.settings.mode === 'spectator',
      fresh = s.settings.mode === 'team';
    const incoming = fresh ? 0 : s.incomingWear;
    $('intermissionBody').innerHTML =
      `<small class="kicker">ROUND ${s.world.round} COMPLETE</small><div class="pit-heading"><h2>Pit stop</h2>${actionButton('watch', 'Replay')}<button class="compact" data-do="pause">Pause</button></div><p class="lead">${escape(s.tip)}</p><div class="pit-adjust">
      <button data-do="wheel" ${observer ? 'disabled' : ''}><small>Swap wheels</small><b>${wheels[s.settings.wheel]}</b></button>
      <button data-do="vt" ${observer ? 'disabled' : ''}><small>Change VT</small><b>${biases[s.settings.vt]}</b></button>
      <button data-do="patch" ${s.patched || observer || fresh || incoming <= 0 ? 'disabled' : ''}><small>Incoming wear ${incoming}%</small><b>${fresh ? 'Fresh rider' : s.patched ? 'Patch used' : 'Patch −25'}</b></button>
      </div><button data-do="go" class="action">Fight now <span id="pitClock"></span></button>`;
  }
  private results() {
    const s = this.s,
      f = s.world.fighters[s.winner];
    const spectator = s.settings.mode === 'spectator';
    const headline = f
      ? spectator
        ? f.gear.name + ' wins'
        : s.winner === 0
          ? 'Victory'
          : 'Defeat'
      : 'Draw';
    $('intermissionBody').innerHTML =
      `<small class="kicker">OFFICIAL MATCH RESULT</small><div class="pit-heading"><h2>${escape(headline)}</h2>${actionButton('watch', 'Replay')}</div>
      <div class="scroll"><p class="result-score">${s.wins.slice(0, s.world.fighters.length).join(' — ')}</p><p class="lead">${f ? escape(f.gear.name) + ' · ' : ''}${escape(readable(s.reason || 'Decision'))}</p>
      ${s.settings.mode === 'tournament' ? `<p class="profile-copy">${s.ladder.champion ? 'World Cup champion' : 'Tournament standing'} · ${s.ladder.points} points</p>` : ''}
      <div class="result-list">${s.world.fighters.map((x) => `<div><b>${escape(x.gear.name)}</b><span>${x.ko ? escape(readable(x.ko)) : 'Standing'}</span></div>`).join('')}</div></div>
      <div class="dialog-actions">${actionButton(s.settings.mode === 'tournament' ? 'tour' : 'again', s.settings.mode === 'tournament' ? 'Tournament ladder' : 'Rematch', true)}${actionButton('garage', 'Garage')}${actionButton('home', 'Title')}</div>`;
  }
  private syncTools() {
    $('speedBtn').hidden = this.s.settings.mode !== 'spectator';
    setText($('speedBtn'), this.s.settings.speed + '×');
    setText($('muteBtn'), this.a.muted ? 'Muted' : 'Sound');
    setText($('cameraBtn'), this.a.director);
    $('muteBtn').setAttribute('aria-pressed', String(this.a.muted));
    const open = $<HTMLDialogElement>('utility').open;
    if (open) {
      const audio = $('utilityBody').querySelector<HTMLElement>('[data-do=mute]');
      const camera = $('utilityBody').querySelector<HTMLElement>('[data-do=camera]');
      if (audio) setText(audio, this.a.muted ? 'Unmute audio' : 'Mute audio');
      if (camera) setText(camera, 'Camera · ' + this.a.director);
    }
  }
  private press(id: string, cmd: Command) {
    if (
      this.activeCommands.has(id) ||
      this.s.screen !== 'fight' ||
      this.s.paused ||
      this.s.settings.mode === 'spectator' ||
      (this.s.settings.mode === 'coach' && cmd === 'surge')
    )
      return;
    this.taught.add(cmd);
    if (this.hintCommand === cmd) {
      this.microHintUntil = this.eventUntil = 0;
      this.hintCommand = null;
    }
    this.activeCommands.set(id, cmd);
    this.a.command(cmd, true);
    const button = this.buttons[commands.indexOf(cmd)];
    button.classList.add('pressed');
  }
  private release(id: string) {
    const key = this.activeCommands.get(id);
    if (!key) return;
    this.activeCommands.delete(id);
    if (!Array.from(this.activeCommands.values()).includes(key)) {
      this.a.command(key, false);
      this.buttons[commands.indexOf(key)].classList.remove('pressed');
    }
  }
  private bindControls() {
    for (const button of this.buttons) {
      const cmd = button.dataset.command as Command;
      button.onpointerdown = (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        this.press('pt' + e.pointerId, cmd);
      };
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
        button.addEventListener(type, (e) => this.release('pt' + (e as PointerEvent).pointerId));
      button.onclick = (e) => {
        if (e.detail === 0) {
          this.press('click', cmd);
          this.release('click');
        }
      };
    }
    window.addEventListener('keydown', (e) => {
      if (
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        $<HTMLDialogElement>('utility').open ||
        (e.target as HTMLElement).closest('select,input,textarea')
      )
        return;
      if (this.s.replay.playing) {
        if (e.code === 'Space' || e.code === 'Escape') {
          e.preventDefault();
          this.s.replay.stop();
        }
        return;
      }
      if (
        e.code === 'Space' &&
        (e.target as HTMLElement).closest('button:not([hidden])')?.getClientRects().length
      )
        return;
      if (
        this.s.screen === 'launch' &&
        !this.s.paused &&
        this.s.settings.mode !== 'spectator' &&
        e.code === 'Space'
      ) {
        e.preventDefault();
        $('releaseGear').classList.add('held');
        return;
      }
      if (
        (e.code === 'KeyP' || e.code === 'Escape') &&
        ['launch', 'fight', 'pit', 'finish'].includes(this.s.screen)
      ) {
        e.preventDefault();
        this.a.pause();
        return;
      }
      if (this.s.screen !== 'fight') return;
      if (e.code === 'KeyM') {
        this.a.mute();
        this.syncTools();
        return;
      }
      if (e.code === 'KeyC') {
        this.a.camera();
        this.syncTools();
        return;
      }
      const cmd = keys[e.code];
      if (cmd && !this.s.paused) {
        e.preventDefault();
        this.press(e.code, cmd);
      }
    });
    window.addEventListener('keyup', (e) => {
      if (
        this.s.screen === 'launch' &&
        this.s.settings.mode !== 'spectator' &&
        e.code === 'Space' &&
        !this.s.paused &&
        $('releaseGear').classList.contains('held')
      ) {
        $('releaseGear').classList.remove('held');
        this.lockLaunch();
        e.preventDefault();
      }
      this.release(e.code);
    });
    window.addEventListener('blur', () => this.clearHeld());
  }
  private clearHeld() {
    for (const id of Array.from(this.activeCommands.keys())) this.release(id);
  }
  private paintFight() {
    const s = this.s,
      owner = s.world.fighters[0];
    const rival = s.world.fighters[owner.target] || s.world.fighters[1];
    this.plates[0].paint(owner);
    if (rival) this.plates[1].paint(rival);
    const centi = Math.max(0, Math.ceil(s.clock * 100));
    const pad = (n: number) => String(n).padStart(2, '0');
    setText(
      $('clock'),
      pad(Math.floor(centi / 6000)) + ':' + pad(Math.floor(centi / 100) % 60) + '.' + pad(centi % 100),
    );
    setText($('boutNo'), s.world.round === 4 ? 'Sudden death' : 'Round ' + s.world.round);
    const scoreCode = s.wins.slice(0, s.world.fighters.length).join('-');
    const score = $('score');
    if (score.dataset.score !== scoreCode) {
      score.dataset.score = scoreCode;
      score.setAttribute('aria-label', 'Score ' + scoreCode);
      score.innerHTML = s.wins
        .slice(0, 2)
        .map(
          (v) =>
            '<span>' +
            [0, 1].map((i) => '<i class="' + (i < v ? 'won' : '') + '"></i>').join('') +
            '</span>',
        )
        .join('');
    }
    const surge = surgeLabel(owner, s.world);
    $('tactics').classList.toggle('coach', s.settings.mode === 'coach');
    const details = [
      owner.vt === 'FRONT_DASH' ? 'Front VT' : 'Front weapon',
      owner.vt === 'REAR_SPIN' ? 'Rear VT' : 'Rear weapon',
      readable(surge),
      owner.damage > 65 || owner.battery < 25
        ? 'Wear risk!'
        : owner.spirit >= 100
          ? 'Ready'
          : Math.floor(owner.spirit) + '%',
    ];
    this.buttons.forEach((button, i) => {
      button.hidden = i === 2 && s.settings.mode === 'coach';
      if (i < 2)
        button.setAttribute(
          'aria-pressed',
          String(i === 0 ? owner.vt === 'FRONT_DASH' : owner.vt === 'REAR_SPIN'),
        );
      if (i === 2) setText(button.querySelector('b')!, surge === 'SNAP CUT' ? 'Surge' : surge);
      setText(button.querySelector('small')!, i === 2 && surge !== 'SNAP CUT' ? 'Surge' : details[i]);
      button.classList.toggle(
        'ready',
        (i === 2 && surge !== 'SNAP CUT') || (i === 3 && owner.spirit >= 100),
      );
      button.classList.toggle('risk', i === 3 && (owner.damage > 65 || owner.battery < 25));
      button.style.setProperty(
        '--cool',
        clamp(
          i === 3
            ? 1 - owner.spirit / 100
            : i === 2
              ? owner.clash || owner.inverted || owner.rim
                ? 0
                : mechanics(owner).snapCooldown / 1.8
              : i === 0
                ? owner.cooldown / 1.18
                : 0,
          0,
          1,
        ) *
          100 +
          '%',
      );
    });
  }
  update(dt: number) {
    const s = this.s,
      screen = s.screen,
      now = performance.now();
    if (s.replay.playing) {
      $('intermission').hidden = true;
      $('skipReplay').hidden = false;
      this.last = '';
      return;
    }
    $('skipReplay').hidden = true;
    const stamp = screen + '|' + s.paused + '|' + this.overlay + '|' + s.world.round;
    if (this.last !== stamp) {
      this.last = stamp;
      this.clearHeld();
      const title = screen === 'title',
        fight = screen === 'fight',
        launch = screen === 'launch',
        pit = screen === 'pit',
        results = screen === 'results',
        finish = screen === 'finish';
      $('home').hidden = !title || !!this.overlay;
      $('ladder').hidden = this.overlay !== 'ladder';
      $('paddock').hidden = screen !== 'garage' || !!this.overlay;
      $('board').hidden = !(fight || launch || finish) || s.paused;
      $('tactics').hidden = !fight || s.settings.mode === 'spectator';
      $('launchBay').hidden = !launch || s.paused || s.settings.mode === 'spectator';
      $('intermission').hidden = !(s.paused || pit || results) || !!this.overlay;
      if (s.paused)
        $('intermissionBody').innerHTML =
          `<small class="kicker">GEAR FIGHT CIRCUIT</small><h2>Paused</h2><div class="dialog-actions">${actionButton('resume', 'Resume', true)}${actionButton('options', 'Settings')}${actionButton('home', 'Title')}</div>`;
      else if (this.overlay === 'ladder') this.ladder();
      else if (screen === 'garage') this.garage();
      else if (launch && s.settings.mode !== 'spectator') this.drawLaunch();
      else if (pit) this.pit();
      else if (results) {
        this.results();
        if (s.settings.mode !== 'spectator') this.tutorialComplete = true;
      } else if (fight && !this.seenHint && s.settings.mode !== 'spectator') {
        this.seenHint = true;
        this.microHintUntil = now + 5000;
        setText(
          $('eventTicker'),
          s.settings.mode === 'coach'
            ? 'Choose Dash or Spin. The coach handles Surge.'
            : 'Your gear steers itself. Call Dash, Spin or Surge at contact.',
        );
      }
      if (title) setText($('liveArena'), s.world.arena.name);
      this.syncTools();
      this.ticks = 1;
    }
    this.ticks += dt;
    if (this.ticks >= 0.07) {
      this.ticks = 0;
      if (!s.paused && ['fight', 'launch', 'finish'].includes(screen)) this.paintFight();
      if (
        screen === 'fight' &&
        !s.paused &&
        !this.tutorialComplete &&
        s.settings.mode !== 'spectator' &&
        s.settings.mode !== 'coach' &&
        !this.taught.has('surge') &&
        s.world.time > 2.5 &&
        now > Math.max(this.eventUntil, this.microHintUntil)
      ) {
        this.hint('surge', 'Tap Surge to Snap Cut!');
      }
      if (screen === 'launch' && !s.paused && s.settings.mode !== 'spectator') this.updateLaunch();
      if (screen === 'pit' && !s.paused) setText($('pitClock'), Math.ceil(s.remaining) + ' s');
    }
    $('eventTicker').classList.toggle('on', Math.max(this.eventUntil, this.microHintUntil) > now);
    if (now > this.notifyUntil) $('toast').classList.remove('on');
  }
  private hint(cmd: Command, text: string) {
    this.taught.add(cmd);
    this.hintCommand = cmd;
    this.microHintUntil = performance.now() + 2400;
    setText($('eventTicker'), text);
  }
  event(e: SimEvent) {
    if (this.s.screen === 'title' || this.s.screen === 'garage') return;
    if (
      e.type === 'telegraph' &&
      e.actor !== 0 &&
      this.s.screen === 'fight' &&
      this.s.settings.mode !== 'spectator' &&
      !this.tutorialComplete &&
      !this.taught.has('spin')
    ) {
      this.hint('spin', 'Enemy dashing — hit Spin!');
      return;
    }
    if (this.microHintUntil > performance.now() && !['ko', 'perfect', 'signature'].includes(e.type))
      return;
    const names: Record<string, string> = {
      counter: 'Counter',
      recover: 'Back on wheels',
      save: 'Rim save',
      snap: 'Traction snap',
      signature: 'Signature',
      clash: 'Weapon lock',
      'clash-win': 'Clash won',
      ko: 'Knockout',
      perfect: 'Perfect launch',
      vt: 'VT shift',
      'super-clash': 'Super clash',
    };
    const label = names[e.type];
    if (!label) return;
    const actor = this.s.world.fighters[e.actor]?.gear.name || '';
    setText($('eventTicker'), actor + ' · ' + (e.text ? readable(e.text) : label));
    this.eventUntil = performance.now() + 1600;
  }
}
