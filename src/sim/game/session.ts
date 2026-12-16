import { manualOrder, launchHeading } from '../ai/pilot.ts';
import { assemble } from './workshop.ts';
import { RetryDrill } from './retryDrill.ts';
import { SecondChance } from './secondChance.ts';
import { Career } from './career.ts';
import { Highlight } from './highlight.ts';
import { command, resetCombat, stepCombat } from '../combatResolver.ts';
import { mechanics } from '../combat/state.ts';
import { createWorld } from './world.ts';
import { defaults, Ladder, roster, validBuild } from './tournament.ts';
import { gears } from '../data/gears.ts';
import type { Command, Launch, Mode, Settings, World } from '../types.ts';

export const DT = 1 / 60;
type Screen = 'title' | 'garage' | 'launch' | 'fight' | 'pit' | 'results' | 'finish';

export class Session {
  readonly secondChance = new SecondChance();
  drill: RetryDrill | undefined = undefined;
  drillReport = '';
  drillWon = false;

  retryMoment() {
    const cue = this.secondChance.offer(this);
    if (!cue) return false;
    const practice = this.secondChance.retry(this);
    if (!practice) return false;
    // Keep the stable session handle held by the HUD, input and renderer.
    // Swap its own state as a unit. All mutable physics, tape, AI and career
    // objects belong to the independent branch until the restore callback.
    const original = { ...this };
    Object.assign(this, practice);
    this.drill = new RetryDrill(cue, this.world.events.count, () => Object.assign(this, original));
    return true;
  }

  readonly career = new Career();
  quick = false;
  showdown = false;
  practice = false;
  guided = false;
  rookieWins = 0;
  private exposedHits = 0;
  private unusedSpirit = 0;
  readonly replay = new Highlight();
  watch(best = false) {
    if ((this.screen === 'results' || this.screen === 'pit') && !this.paused) this.replay.start(best);
  }
  world: World;
  settings = { ...defaults };
  ladder = new Ladder();
  screen: Screen = 'title';
  paused = false;
  clock = 90;
  remaining = 0;
  shortLaunch = false;
  // Rematches start just before the same 300 ms gold window. No free boost.
  quickRestart() {
    if (this.screen !== 'launch' || this.remaining !== 2.8) return;
    this.shortLaunch = true;
    this.remaining = 0.8;
    this.world.events.emit('ready', 0, -1, 0, 0, 0, 'Ready!');
  }
  wins = [0, 0, 0, 0];
  patched = false;
  // The last bout and the series can have different winners in team matches.
  private readonly lastWin = [-1,-1,-1,-1];
  get winningGear() {
    return gears[this.lastWin[this.winner]] ?? this.world.fighters[this.winner]?.gear;
  }
  roundWinner = -1;
  winner = -1;
  get matchComplete() {
    return this.complete;
  }
  reason = '';
  tip = '';
  seed: number;
  private wear = [0, 0];
  get incomingWear() {
    return this.wear[0] || 0;
  }
  private accumulator = 0;
  private demoDelay = 0;
  private complete = false;
  private launchAttempt = false;
  private signatureCount = 0;
  private spentChassis = false;

  constructor(seed = 42) {
    this.seed = seed;
    this.world = createWorld([1, 8], 0, seed);
    this.home();
  }
  configure(patch: Partial<Settings>) {
    const next = { ...this.settings, ...patch };
    if (!gears[next.gear]) return false;
    if (next.gear !== this.settings.gear) {
      next.swap = patch.swap ?? false;
      next.paint = patch.paint ?? 0;
      next.frame = patch.frame ?? 'stock';
      next.motor = patch.motor ?? 'stock';
      next.decal = patch.decal ?? 'stock';
    }
    if (next.gear !== this.settings.gear && patch.move === undefined) next.move = 0;
    if (!gears[next.gear].tornado && next.launch === 'tornado') next.launch = 'center';
    if (!validBuild(next)) return false;
    Object.assign(this.settings, next);
    if (this.screen === 'garage') this.garage();
    return true;
  }
  private replace(ids: number[], arena: number, round = 1) {
    const old = this.world;
    const w = createWorld(ids, arena, ++this.seed);
    w.events = old.events;
    w.round = round;
    this.world = w;
    this.replay.stop();
    this.paused = false;
    this.accumulator = 0;
  }
  home() {
    this.drill?.restore();
    this.showdown = this.practice = this.guided = false;
    this.screen = 'title';
    this.replace([1, 8], 0);
    this.demoDelay = 0;
    resetCombat(this.world);
    this.go();
  }
  garage() {
    this.screen = 'garage';
    const s = this.settings;
    this.replace([s.gear], s.arena);
    const f = this.world.fighters[0];
    f.gear = assemble(f.gear, s);
    f.x = 4;
    f.z = f.yaw = 0;
    f.rpm = 1800;
    f.vt = s.vt;
    f.wheel = s.wheel;
    resetCombat(this.world);
  }
  start(mode: Mode, quick = false, showdown = false, practice = false, lesson?: 1 | 2) {
    this.drill?.restore();
    this.drillReport = '';
    this.drillWon = false;
    this.practice = practice && mode === 'singles' && quick && !showdown;
    this.guided = this.practice;
    this.quick = quick && mode === 'singles';
    this.career.reset(this.world);
    const s = this.settings;
    s.mode = mode;
    if (mode === 'tournament') {
      if (this.ladder.champion) this.ladder.restore(0);
      s.arena = this.ladder.stage.arena;
      s.rival = this.ladder.rival;
      s.tier = this.ladder.tier;
    }
    this.wins.fill(0);
    this.lastWin.fill(-1);
    this.wear.fill(0);
    this.patched = false;
    this.round(1);
    if (this.quick && s.tier === 1 && !practice && !showdown) this.world.lesson = lesson;
    this.showdown = showdown && this.quick && this.world.fighters[0].championship;
  }
  private round(index: number) {
    const old = this.world,
      s = this.settings;
    this.replace(roster(s, index), s.arena, index);
    const w = this.world;
    this.screen = 'launch';
    if (index === 1 || s.mode !== 'team') w.fighters[0].gear = assemble(w.fighters[0].gear, s);
    this.replay.reset(w);
    this.shortLaunch = false;
    this.remaining = 2.8;
    this.clock = 90;
    this.launchAttempt = false;
    this.complete = false;
    this.roundWinner = this.winner = -1;
    this.reason = '';
    this.exposedHits = this.unusedSpirit = this.signatureCount = 0;
    this.spentChassis = false;
    for (const f of w.fighters) {
      f.ai = f.id !== 0 || s.mode === 'spectator';
      f.coach = f.id === 0 && s.mode === 'coach';
      f.tier = this.practice ? 1 : s.tier;
      f.damage = index === 4 ? 85 : this.wear[f.id] || 0;
      if (f.id === 0) {
        f.vt = s.vt;
        f.wheel = s.wheel;
        f.moveIndex = f.gear.moves[s.move] ? s.move : 0;
        f.launch = s.launch === 'tornado' && !f.gear.tornado ? 'center' : s.launch;
      } else {
        f.launch = w.random() < 0.36 ? 'bank' : 'center';
        f.moveIndex = Math.floor(w.random() * f.gear.moves.length);
      }
    }
    resetCombat(w);
    if (index > 1)
      for (const f of w.fighters) {
        const last = old.fighters[f.id];
        if (f.gear === last.gear) mechanics(f).adapt = mechanics(last).adapt;
      }
    w.events.emit('launch', 0, -1, 0, 0, index, 'Gear Fighters!');
  }
  launch(kind: Launch) {
    const f = this.world.fighters[0];
    if (this.screen !== 'launch' || this.paused || f.ai || (kind === 'tornado' && !f.gear.tornado))
      return;
    f.launch = kind;
    if (kind !== 'tornado' || gears[this.settings.gear].tornado) this.settings.launch = kind;
  }
  get waitingForLaunch() {
    return this.screen === 'launch' && !this.launchAttempt;
  }
  perfect() {
    const f = this.world.fighters[0];
    if (this.screen !== 'launch' || this.paused || f.ai || this.launchAttempt) return;
    this.launchAttempt = true;
    if (this.remaining <= 0.30001) {
      f.perfect = true;
      this.world.events.emit('perfect', 0, -1, f.x, f.z, 1, 'PERFECT LAUNCH!');
    }
  }
  private go() {
    const w = this.world;
    for (const f of w.fighters) {
      const tornado = f.launch === 'tornado';
      const boost = (tornado ? 1.25 : 1) * (f.perfect ? 1.15 : 1);
      f.yaw += tornado
        ? -1.15
        : f.launch === 'bank'
          ? 1.02
          : (w.random() - 0.5) * 0.18 + (this.showdown ? 0 : launchHeading(f, w));
      f.vx = Math.sin(f.yaw) * f.gear.speed * 0.78 * boost;
      f.vz = Math.cos(f.yaw) * f.gear.speed * 0.78 * boost;
      f.rpm = 15000 * boost;
      f.spirit = (tornado ? 25 : 20) + (f.perfect ? 15 : 0);
    }
    if (this.screen !== 'title') {
      this.screen = 'fight';
      this.secondChance.begin(this);
      this.remaining = 0;
      w.events.emit('go', 0, -1, 0, 0, 1, 'Go!');
      // Optional exhibition. Spend the real battery and wear costs, and use
      // both launch velocities to seed the same contest as in a normal bout.
      if (this.showdown) {
        this.replay.record();
        for (const f of w.fighters) {
          f.moveIndex = 0;
          f.spirit = 100;
          command(w, f, 'signature');
        }
        this.signatureCount++;
        this.replay.record();
      }
    }
  }
  input(key: Command, down: boolean) {
    if (down && this.world.lesson && (key === 'signature' || (key === 'surge' && !this.world.surgeReady))) return;
    this.secondChance.input(this, key, down);
    const f = this.world.fighters[0];
    if (key === 'surge' && !down) f.surgeHeld = false;
    if (!down || this.paused || this.screen !== 'fight' || f.ai || f.ko) return;
    if (key === 'surge' && f.coach) return;
    this.drill?.press(this, key);
    if (key === 'surge') f.surgeHeld = true;
    if (command(this.world, f, key)) {
      manualOrder(this.world, f, key);
      if (key === 'signature') {
        this.signatureCount++;
        this.spentChassis = f.damage >= 100;
      }
    }
  }
  pit(action: 'wheel' | 'vt' | 'patch' | 'go') {
    if (this.screen !== 'pit' || this.paused) return;
    const s = this.settings;
    if (action === 'go') {
      this.round(this.world.round + 1);
      return;
    }
    if (s.mode === 'spectator') return;
    if (action === 'wheel')
      s.wheel =
        s.wheel === 'NORMAL_BALANCED'
          ? 'HIGH_SPEED_SPIKE'
          : s.wheel === 'HIGH_SPEED_SPIKE'
            ? 'WIDE_GRIP'
            : 'NORMAL_BALANCED';
    if (action === 'vt')
      s.vt = s.vt === 'BALANCED' ? 'FRONT_DASH' : s.vt === 'FRONT_DASH' ? 'REAR_SPIN' : 'BALANCED';
    if (action === 'patch' && !this.patched && s.mode !== 'team') {
      this.wear[0] = Math.max(0, this.wear[0] - 25);
      this.patched = true;
    }
  }
  private finish(last: number, alive: number) {
    const w = this.world,
      s = this.settings;
    if (this.screen === 'title') {
      this.demoDelay = 1.3;
      return;
    }
    let best = Infinity;
    if (alive > 1)
      for (const f of w.fighters) {
        if (f.ko) continue;
        if (f.damage < best) {
          best = f.damage;
          last = f.id;
        } else if (f.damage === best) last = -1;
      }
    const enemy = w.fighters[1],
      owner = w.fighters[0];
    this.roundWinner = this.winner = last;
    this.reason = last < 0 ? 'Draw' : alive > 1 ? 'Time decision' : 'KO';
    if (last >= 0 && alive <= 1) {
      for (let i = w.events.count - 1; i >= Math.max(0, w.events.count - 256); i--) {
        const event = w.events.slots[i & 255];
        if (event.type === 'ko') {
          this.reason = event.text;
          break;
        }
      }
    }
    if (last >= 0) {
      this.wins[last]++;
      this.lastWin[last] = gears.findIndex(g => g.id === w.fighters[last].gear.id);
    }
    this.complete =
      this.quick ||
      s.mode === 'royale' ||
      w.round === 4 ||
      (s.mode === 'team' ? w.round === 3 : this.wins[0] >= 2 || this.wins[1] >= 2);
    if (w.round === 3 && this.wins[0] !== this.wins[1]) this.complete = true;
    if (this.complete && s.mode !== 'royale' && w.round < 4) {
      this.winner = this.wins[0] === this.wins[1] ? -1 : this.wins[0] > this.wins[1] ? 0 : 1;
    }
    if (this.complete && s.mode === 'tournament' && this.winner === 0) this.ladder.win();
    if (s.mode !== 'team')
      for (let i = 0; i < 2; i++) this.wear[i] = Math.round(w.fighters[i].damage * 0.35);
    this.tip =
      owner.ko === 'flip-out'
        ? 'Hold Surge to crawl to the bank when inverted.'
        : owner.ko === 'ring-out'
          ? 'Try Wide Grip and switch to Spin near the rail.'
          : enemy.gear.id === 'mach'
            ? 'Mach Turbo drafts behind you. Spin to catch the pass.'
            : owner.battery < 25
              ? 'Save battery by holding one VT stance longer.'
              : !this.signatureCount
                ? 'Fire Signature at full Spirit before wear builds up.'
                : 'Watch for the flash. Tap Surge to turn their charge around.';
    for (const f of w.fighters) f.echo = 0;
    if (owner.ko !== 'flip-out' && owner.ko !== 'ring-out') {
      if (this.exposedHits >= 2)
        this.tip =
          enemy.gear.name +
          ' caught you exposed ' +
          this.exposedHits +
          ' times. Spin before the next charge.';
      else if (this.unusedSpirit > 3 && !this.signatureCount)
        this.tip =
          'Spirit stayed full for ' +
          Math.floor(this.unusedSpirit) +
          's. Tap Signature when your rival commits.';
    }
    if (mechanics(owner).overrun > 0 && owner.ko)
      this.tip = 'Caught with no TP. Keep one point to dodge, then Dash for free.';
    if (this.spentChassis && owner.ko === 'destruction')
      this.tip = 'Your Signature broke the chassis. When it says Self KO, use Spin to deflect.';
    if (this.quick && !this.showdown && !this.practice && this.winner === 0 && s.tier === 1)
      this.rookieWins++;
    if (s.mode !== 'spectator' && !this.showdown && !this.practice)
      this.career.endRound(w, this.winner, this.complete, this.ladder.champion);
    this.screen = 'finish';
    this.remaining = 1.85;
    if (w.scale >= 0.25) {
      w.scale = 0.25;
      w.slow = 0.86;
    }
    w.events.emit('win', Math.max(0, last), -1, 0, 0, w.round, this.reason);
  }
  private countdown(elapsed: number) {
    const w = this.world;
    if (this.screen === 'pit') {
      this.remaining -= elapsed;
      if (this.remaining <= 1e-6) this.pit('go');
      return;
    }
    if (this.screen === 'launch') {
      const before = this.remaining;
      this.remaining -= elapsed;
      for (const f of w.fighters) f.rpm = Math.min(11000, 1000 + 3900 * (2.8 - this.remaining));
      if (before > 1.95 && this.remaining <= 1.95) w.events.emit('setup', 0, -1, 0, 0, 0, 'Set Up!');
      if (before > 1.05 && this.remaining <= 1.05) w.events.emit('ready', 0, -1, 0, 0, 0, 'Ready!');
      if (this.remaining <= 1e-6) this.go();
      return;
    }
  }
  private tick() {
    const w = this.world;
    if (this.screen === 'finish') {
      this.remaining -= DT / w.scale;
      for (const f of w.fighters) {
        if (!f.ko) {
          f.x += f.vx * DT * 0.33;
          f.z += f.vz * DT * 0.33;
          f.vx *= 0.91;
          f.vz *= 0.91;
          f.rpm *= 0.95;
        } else if (f.ko === 'ring-out') {
          f.y += f.vy * DT;
          f.vy -= 14 * DT;
          f.x += f.vx * DT;
          f.z += f.vz * DT;
          f.spin += DT * 9;
        }
      }
      if (this.remaining > 0.8) this.replay.record();
      if (this.remaining <= 1e-6) {
        this.screen = this.complete ? 'results' : 'pit';
        this.remaining = this.complete ? 0 : 10;
      }
      return;
    }
    if (this.screen !== 'fight' && this.screen !== 'title') return;
    if (this.demoDelay > 0) {
      this.demoDelay -= DT;
      if (this.demoDelay <= 0) this.home();
      return;
    }
    w.time += DT;
    const first = w.events.count;
    stepCombat(w, DT);
    // In the two-button lesson the pilot handles emergencies. Give both
    // machines the same reaction delay and use the ordinary contact rules.
    if (w.lesson && !w.surgeReady) {
      if (w.lesson === 2 && w.fighters[0].clash > 0) {
        w.surgeReady = true;
      } else {
        for (const f of w.fighters) {
          f.surgeHeld = !!((f.clash && f.clash < mechanics(f).clashTime - 0.18) ||
            (f.inverted && f.inverted < 4.82) || (f.rim && f.rim < 0.27));
          if (f.surgeHeld) command(w, f, 'surge');
        }
      }
    }
    if (this.quick && !this.showdown && !this.practice) this.career.follow(w);
    if (w.fighters[0].spirit >= 100) this.unusedSpirit += DT;
    for (let i = first; i < w.events.count; i++) {
      const e = w.events.slots[i & 255];
      if (e.type === 'impact' && e.target === 0 && e.text === 'PUNISH') this.exposedHits++;
    }
    let alive = 0,
      last = -1;
    for (const f of w.fighters)
      if (!f.ko) {
        alive++;
        last = f.id;
      }
    this.clock = Math.max(0, 90 - w.time);
    if (alive <= 1 || this.clock < 1e-6) this.finish(last, alive);
    if (this.screen !== 'title') this.replay.record();
  }
  // Wall time enters only here. Freeze periods use wall seconds, motor/contact
  // integration always uses DT and discards excess backlog after a slow frame.
  advance(elapsed: number) {
    if (this.paused) return;
    if (this.replay.playing) {
      this.replay.advance(elapsed);
      return;
    }
    if (this.screen === 'garage' || this.screen === 'results') return;
    const w = this.world;
    if (this.screen === 'launch' || this.screen === 'pit') {
      this.countdown(Math.min(elapsed, 0.5));
      return;
    }
    this.secondChance.frame(this, elapsed);
    const speed =
      this.settings.mode === 'spectator' && this.screen === 'fight' ? this.settings.speed : 1;
    const wall = Math.min(elapsed * speed, 2 * DT);
    this.accumulator += wall * w.scale;
    if (w.slow > 0) w.slow = Math.max(0, w.slow - wall);
    for (let i = 0; i < 2 && this.accumulator >= DT - 1e-10; i++) {
      this.accumulator -= DT;
      this.tick();
      if (this.world !== w || w.scale < 1) break;
    }
    this.drill?.step(this);
    if (w.slow === 0) {
      w.scale = 1;
      if (this.screen === 'finish' && this.remaining > 1) {
        w.scale = 0.25;
        w.slow = this.remaining - 1;
      }
    }
  }
}
