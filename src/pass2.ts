import { Quality, installReport } from './performance.ts';
import { drawContacts } from './render/contactOverlay.ts';
import type { Spirits, Effects, Stadium } from './render/battleScene.ts';
import { decisionRate } from './sim/game/workshop.ts';
import { fixture } from './qa.ts';
import { Showroom } from './render/showroom.ts';
import { preloadBroadcast } from './render/assetManifest.ts';
import { ZenithRig } from './vfx/zenith.ts';
import * as THREE from 'three';
import { Session } from './sim/game/session.ts';
import { validBuild, defaults } from './sim/game/tournament.ts';
import { GearModel } from './render/gears.ts';
import { ContactShadows } from './render/contactShadows.ts';
import { CameraDirector } from './camera/cameraDirector.ts';
import { installOpening } from './audio/opening.ts';
import { CrushAudio } from './audio/crushAudio.ts';
import { ArcadeUI } from './ui/arcade.ts';
import type { Actions } from './ui/actions.ts';
import type { World, Settings } from './sim/types.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const overlay = document.querySelector<HTMLCanvasElement>('#fx')!;
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, 1, 0.075, 150);
const zenith = new ZenithRig(scene);
let spirits: Spirits;
let fx: Effects;
let battle: typeof import('./render/battleScene.ts') | undefined;
let loading: Promise<void> | undefined;
function prepareBattle() {
  return loading ??= import('./render/battleScene.ts').then((module) => {
    spirits = new module.Spirits(scene);
    fx = new module.Effects(overlay, camera);
    battle = module;
    motion();
  }).catch(() => {
    const reload = document.createElement('dialog');
    reload.innerHTML = '<p>The arena could not load. Check your connection and try again.</p><button>Reload</button>';
    reload.querySelector('button')!.onclick = () => location.reload();
    document.body.append(reload);
    reload.showModal();
  });
}
const showroom = new Showroom();
const scenario = new URLSearchParams(location.search).get('qa') || '';
let demo: Session | undefined;
let demoTime = 0;
const director = new CameraDirector(camera);
const audio = new CrushAudio();
const shadows = new ContactShadows(scene);
const qa = new URLSearchParams(location.search).has('qa');
const inspectContacts = qa && new URLSearchParams(location.search).has('contacts');
const session = new Session(qa ? 1776 : crypto.getRandomValues(new Uint32Array(1))[0]);
const storage = 'gearFight.pass2.v1';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function motion() {
  director.reducedMotion = reduced.matches || actions.reducedMotion;
  const flashes = actions.reducedFlashes || director.reducedMotion;
  if (fx) {
    fx.reducedMotion = director.reducedMotion;
    fx.reducedFlashes = flashes;
  }
  document.body.classList.toggle('still', director.reducedMotion);
  document.body.classList.toggle('low-flash', flashes);
}
reduced.addEventListener('change', motion);
function restoreBuild(s: Settings) {
  if (!validBuild(s) || Object.keys(s).some((k) => !Object.hasOwn(defaults, k))) return false;
  return session.configure({ ...defaults, ...s });
}
function persist() {
  if (scenario || session.drill) return;
  try {
    localStorage.setItem(
      storage,
      JSON.stringify({
        settings: session.settings,
        points: session.ladder.points,
        muted: actions.muted,
        book: session.career.book,
        haptic: actions.haptic,
        director: director.mode,
        reducedMotion: actions.reducedMotion,
        reducedFlashes: actions.reducedFlashes,
        assist: actions.assist,
        guidance: actions.guidance,
        allCommands: actions.allCommands,
        rookieWins: session.rookieWins,
      }),
    );
  } catch {}
}
function unpause() {
  session.paused = false;
  audio.pause(false);
}
// Session-only. Reloading brings back introductions without affecting saves.
const introductions = new Set<string>();
const actions: Actions = {
  haptic: false,
  reducedMotion: false,
  reducedFlashes: false,
  assist: true,
  guidance: true,
  allCommands: !!scenario,
  practice() {
    opening.menu(false);
    showroom.resetReveal();
    this.stopDemo();
    this.guidance = true;
    unpause();
    audio.spectator(false);
    audio.select('confirm');
    launchCursor = session.world.events.count;
    session.start('singles', true, false, true);
    ui.startIntro(true);
    persist();
  },
  retryMoment() {
    if (!session.retryMoment()) {
      session.drillReport = 'Replay unavailable · Try a rematch';
      return;
    }
    audio.stop();
    audio.select('confirm');
    consumed = session.world.events.count;
    launchCursor = undefined;
    ui.startIntro(true);
  },
  leaveDrill() {
    session.drill?.restore();
    unpause();
    audio.stop();
    persist();
  },
  graduate() {
    this.configure({ tier: 2 });
    this.start('singles', true, true);
  },
  toggle(key) {
    this[key] = !this[key];
    if (key === 'guidance')
      session.guided =
        this.guidance &&
        (session.practice || (session.settings.tier === 1 && session.quick && !session.showdown));
    motion();
    persist();
  },
  vibrate() {
    this.haptic = !this.haptic;
    audio.haptics(this.haptic);
    persist();
  },
  cue(kind) {
    audio.select(kind);
  },
  demo() {
    opening.menu(false);
    audio.select('preview');
    demo = new Session(30);
    demo.configure({
      ...session.settings,
      mode: 'singles',
      gear: ui.hero,
      move: !ui.showdownOpening && ui.hero === session.settings.gear ? session.settings.move : 0,
      rival: ui.hero === 8 ? 1 : 8,
      swap: ui.hero === session.settings.gear && session.settings.swap,
      launch: 'center',
    });
    demo.start('singles');
    for (let i = 0; i < 6; i++) demo.advance(0.5);
    const [f, r] = demo.world.fighters;
    f.spirit = 100;
    r.ai = false;
    f.x = -3;
    r.x = 3;
    f.z = r.z = 0;
    f.yaw = Math.PI / 2;
    r.yaw = -Math.PI / 2;
    f.vx = r.vx = f.vz = r.vz = 0;
    sync(demo.world);
    // Only the attack belongs in the preview, not the simulated countdown.
    consumed = demo.world.events.count;
    demo.input('signature', true);
    demoTime = 0;
  },
  stopDemo() {
    demo = undefined;
    ui.preview = false;
    audio.stop();
  },
  start(mode, quick = false, skip = false, showdown = false) {
    opening.menu(false);
    showroom.resetReveal();
    this.stopDemo();
    audio.spectator(mode === 'spectator');
    audio.select('confirm');
    const rematch = skip && session.screen === 'results';
    unpause();
    // The last rendered world may belong to a preview or highlight.
    // Carry this launch across the cut without replaying stale event tails.
    launchCursor = session.world.events.count;
    const lesson = this.allCommands ? undefined : session.career.book.matches === 0 ? 1
      : session.career.book.matches === 1 ? 2 : undefined;
    session.start(mode, quick, showdown, false, lesson);
    session.guided = this.guidance && session.quick && !session.showdown && session.settings.tier === 1;
    const debut = session.world.fighters.some(f => !introductions.has(f.gear.id));
    for (const f of session.world.fighters) introductions.add(f.gear.id);
    if (rematch) session.quickRestart();
    if (!skip && debut) audio.versus();
    ui.startIntro(skip);
    if (!skip && !debut) ui.intro = 0.45;
    persist();
  },
  configure(patch) {
    if (session.configure(patch)) persist();
  },
  garage(open) {
    audio.spectator(false);
    unpause();
    audio.stop();
    if (open) {
      void prepareBattle();
      session.garage();
    } else session.home();
  },
  home() {
    audio.spectator(false);
    unpause();
    audio.stop();
    session.home();
  },
  pause() {
    if (session.screen === 'garage' || session.screen === 'title' || session.screen === 'results')
      return;
    session.paused = !session.paused;
    session.input('surge', false);
    audio.pause(session.paused);
  },
  muted: false,
  mute() {
    this.muted = !this.muted;
    audio.mute(this.muted);
    opening.mute(this.muted);
    persist();
  },
  camera() {
    director.mode = director.mode === 'FULL' ? 'LITE' : director.mode === 'LITE' ? 'TACTICAL' : 'FULL';
    persist();
  },
  get director() {
    return director.mode;
  },
  exportCode() {
    return btoa(JSON.stringify(session.settings));
  },
  importCode(code) {
    if (code.length > 2048) return false;
    try {
      if (restoreBuild(JSON.parse(atob(code)))) {
        persist();
        return true;
      }
    } catch {}
    return false;
  },
  command(key, down) {
    session.input(key, down);
  },
  launch(kind) {
    session.launch(kind);
    persist();
  },
  perfect() {
    session.perfect();
  },
  pit(action) {
    session.pit(action);
    persist();
  },
};
let returning = false;
try {
  const saved = scenario ? {} : JSON.parse(localStorage.getItem(storage) || '{}');
  session.ladder.restore(saved.points);
  session.career.restore(saved.book);
  actions.haptic = saved.haptic === true;
  actions.reducedMotion = saved.reducedMotion === true;
  actions.reducedFlashes = saved.reducedFlashes === true;
  actions.assist = saved.assist !== false;
  actions.guidance = saved.guidance !== false;
  // Previously active players retain immediate access to every command.
  actions.allCommands = !!scenario || (saved.allCommands ?? session.career.book.matches > 0) === true;
  if (Number.isSafeInteger(saved.rookieWins) && saved.rookieWins >= 0)
    session.rookieWins = saved.rookieWins;
  audio.haptics(actions.haptic);
  if (saved.settings) returning = restoreBuild(saved.settings);
  if (saved.muted === true) {
    actions.muted = true;
    audio.mute(true);
  }
  if (['FULL', 'LITE', 'TACTICAL'].includes(saved.director)) director.mode = saved.director;
} catch {}
if (!returning) session.configure({ tier: 1 });
motion();
const opening = installOpening(actions.muted, !qa);
const ui = new ArcadeUI(session, actions, returning);
const models: GearModel[] = [];
let previous: World | undefined, stadium: Stadium;
let launchCursor: number | undefined;
const fingers = new Map<number, { x: number; y: number }>();
function span() {
  const points = [...fingers.values()];
  return Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
}
canvas.addEventListener('lostpointercapture', (e) => fingers.delete(e.pointerId));
canvas.addEventListener('dblclick', () => {
  if (ui.rotate) showroom.inspect();
});
canvas.addEventListener('pointerdown', (e) => {
  if (!ui.rotate) return;
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
canvas.addEventListener('pointermove', (e) => {
  if (!ui.rotate || !canvas.hasPointerCapture(e.pointerId)) return;
  const point = fingers.get(e.pointerId);
  if (!point) return;
  const before = fingers.size === 2 ? span() : 0;
  if (fingers.size === 1) showroom.turn(e.clientX - point.x, e.clientY - point.y);
  point.x = e.clientX;
  point.y = e.clientY;
  if (before > 0) showroom.magnify(span() / before);
});
function sync(w: World) {
  if (!battle || previous === w) return;
  if (w.arena !== previous?.arena) {
    stadium?.dispose();
    stadium = new battle.Stadium(scene, w.arena);
  }
  for (let i = 0; i < Math.max(models.length, w.fighters.length); i++) {
    const gear = w.fighters[i]?.gear;
    if (previous?.fighters[i]?.gear === gear) continue;
    models[i]?.dispose();
    if (gear) models[i] = new GearModel(scene, gear);
  }
  models.length = w.fighters.length;
  camera.clearViewOffset();
  spirits.reset();
  fx.reset();
  director.reset();
  if (previous && w.events !== previous.events) consumed = w.events.count;
  if (w === session.world && launchCursor !== undefined) {
    consumed = launchCursor;
    launchCursor = undefined;
  }
  previous = w;
}
// Drop the optical pass and reduce spark density before reducing pixels.
// Only ?perf creates a report. Keep the device label out of storage.
const gl = renderer.getContext();
const driver = gl.getExtension('WEBGL_debug_renderer_info');
const gpu = String(gl.getParameter(driver ? driver.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
const qualityKey = 'gearFight.quality.v1:' + Math.min(1.75, devicePixelRatio);
let initialTier = /SwiftShader|llvmpipe/i.test(gpu) ? 3 : 0;
try {
  const saved = localStorage.getItem(qualityKey);
  if (saved !== null) initialTier = Number(saved);
} catch {}
const quality = new Quality(initialTier);
const meter = new URLSearchParams(location.search).has('perf') ? installReport(gpu, quality) : null;
let previousFight = false;
function resize() {
  const width = window.innerWidth,
    height = window.innerHeight;
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio) * quality.scale);
  renderer.setSize(width, height, false);
  overlay.width = canvas.width;
  overlay.height = canvas.height;
  camera.aspect = width / height;
  camera.clearViewOffset();
}
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => {
  fingers.clear();
  requestAnimationFrame(resize);
});
window.addEventListener('pageshow', () => {
  last = performance.now();
  resize();
  audio.pause(session.paused);
});
function unlock(event: Event) {
  audio.unlock();
  if (!(event.target instanceof HTMLAudioElement)) opening.unlock();
}
window.addEventListener('pointerdown', unlock, true);
window.addEventListener('pointerup', unlock, true);
window.addEventListener('keydown', unlock, true);
document.addEventListener('visibilitychange', () => {
  last = performance.now();
  previousFight = false;
  fingers.clear();
  if (document.hidden) {
    if (ui.clip.recording) ui.clip.cancel();
    session.replay.stop();
    if (demo) actions.stopDemo();
  }
  if (document.hidden && !session.paused) actions.pause();
  if (document.hidden) audio.pause(true);
  else audio.pause(session.paused);
});
let consumed = 0;
function events(w: World) {
  const bus = w.events;
  consumed = Math.max(consumed, bus.count - 256);
  while (consumed < bus.count) {
    const e = bus.slots[consumed++ & 255];
    stadium.event(e);
    director.event(e);
    if (e.type === 'impact' || e.type === 'grind') {
      for (const f of w.fighters)
        if (f.id === e.actor || f.id === e.target) models[f.id]?.impact(e, f);
    }
    if (session.screen === 'title') continue;
    fx.event(e);
    // A replay is not a second victory. A club can also lose the last bout
    // but win the series. The cadence should follow the official outcome.
    if (e.type === 'win') {
      if (!session.replay.playing) audio.event({
        ...e, actor: Math.max(0, session.winner), text: session.winner < 0 ? 'Draw' : 'Win',
      });
    } else audio.event(e, w.fighters[e.actor]?.gear.id);
    if (demo || session.replay.playing) continue;
    ui.event(e);
    if (e.type === 'win') persist();
  }
}
let frozen = false,
  freezeAge = 0;
let last = performance.now();
let zenithActive = false;
let wasReplaying = false;
function resumeFixture() {
  frozen = false;
  last = performance.now();
}
function frame(now: number) {
  const wall = session.paused ? 0 : Math.max(0, (now - last) * 0.001);
  const dt = frozen ? Math.min(1 / 30, Math.max(0, 0.24 - freezeAge)) : Math.min(1 / 30, wall);
  if (frozen) freezeAge += dt;
  last = now;
  const fighting = session.screen === 'fight' && !demo && !session.replay.playing &&
    !document.hidden && !session.paused && !frozen;
  // A rAF delta and draw counters describe the previous frame. Exclude
  // menu, replay, pause and app-switch time even at screen boundaries.
  const fightFrame = previousFight && fighting;
  meter?.(wall * 1000, renderer.info.render.calls, fightFrame);
  previousFight = fighting;
  if (fightFrame && quality.sample(wall * 1000)) {
    try { localStorage.setItem(qualityKey, String(quality.tier)); } catch {}
    if (renderer.getPixelRatio() !== Math.min(1.75, devicePixelRatio) * quality.scale) resize();
  }
  // The picker normally hides the transfer. On a very slow connection keep
  // the showroom responsive and hold simulation time until we can draw a fight.
  if (!battle && (!ui.exhibit || ui.viewingRing || session.screen === 'launch')) {
    void prepareBattle();
    return;
  }
  const inDrill = session.drill;
  const finishing = session.screen === 'finish';
  if (demo) {
    demo.advance(wall);
    demoTime += dt;
    if ((demoTime > 1 && !demo.world.fighters[0].phase) || demoTime > 6 || demo.screen === 'pit')
      actions.stopDemo();
  } else if (ui.intro > 0) ui.intro = Math.max(0, ui.intro - Math.min(0.1, wall));
  else if (!frozen) {
    const rate =
      actions.assist && session.screen === 'fight' ? decisionRate(session.world, session.guided) : 1;
    // Let a new player react to gold even when a frame arrives late.
    // As soon as they release, resume the normal launch beat.
    if (session.screen === 'launch' && !session.shortLaunch && actions.assist && session.guided && session.waitingForLaunch) {
      const untilGold = Math.max(0, session.remaining - 0.3);
      session.advance(Math.min(wall, untilGold) + Math.min(0.1, Math.max(0, wall - untilGold) * 0.46));
    } else session.advance(wall * rate);
  }
  if (inDrill && !session.drill) {
    audio.stop();
    audio.select(session.drillWon ? 'confirm' : 'back');
    persist();
  }
  // Run the recorded finish once on a live, decisive KO. Entering the
  // results screen directly or closing a replay never starts it again.
  if (
    finishing &&
    session.screen === 'results' &&
    session.winner >= 0 &&
    session.winner === session.roundWinner &&
    session.reason !== 'Time decision' &&
    director.mode === 'FULL' &&
    !director.reducedMotion
  )
    session.watch();
  if (wasReplaying && !session.replay.playing) {
    // A recording can leave a shared canvas backing buffer in the browser.
    // Drop its pixels before the next match, even if the next effects pass
    // has no visible ink (e.g. the first off-screen frame of a callout).
    // Same-size assignments can reuse a recorded surface. Explicitly
    // release the old bitmap once per replay before restoring its width.
    overlay.width = 0;
    overlay.width = canvas.width;
    // Repeated highlights must start with a clean lens and audio bed.
    audio.stop();
    fx.reset();
    director.reset();
  }
  wasReplaying = session.replay.playing;
  if (ui.clip.recording && !session.replay.playing) void ui.clip.finish();
  opening.menu(!demo && (session.screen === 'title' || session.screen === 'garage'));
  const view = ui.exhibit;
  if (view && !ui.viewingRing) {
    ui.update(dt);
    if (session.paused) return;
    zenith.reset();
    spirits?.reset();
    zenithActive = false;
    overlay.hidden = true;
    if (view !== 'versus') {
      consumed = session.world.events.count;
      launchCursor = undefined;
    }
    showroom.exploded = ui.exploded;
    showroom.update(view, ui.hero, ui.opponent, session.settings, dt, director.reducedMotion);
    renderer.render(showroom.scene, showroom.camera);
    return;
  }
  const w = demo?.world ?? (session.replay.playing ? session.replay.view : session.world);
  sync(w);
  fx.lean = quality.tier > 0;
  events(w);
  ui.update(dt);
  if (session.paused) return;
  const garage = !demo && session.screen === 'garage',
    title = session.screen === 'title';
  stadium.update(w, dt, quality.tier > 0);
  for (const f of w.fighters) {
    const customized =
      f.id === 0 &&
      !title &&
      !(session.settings.mode === 'team' && w.round > 1) &&
      (!demo || ui.hero === session.settings.gear);
    models[f.id].decal = customized
      ? session.settings.decal === 'racing'
        ? 1
        : session.settings.decal === 'bolt'
          ? 2
          : 0
      : 0;
    models[f.id].paint = customized ? (session.settings.paint ?? 0) : 0;
    models[f.id].update(f, dt * w.scale, director.reducedMotion);
  }
  spirits.update(w, fx.reducedFlashes);
  shadows.update(w);
  if (garage) {
    const tall = innerHeight > innerWidth * 1.1;
    const scale = Math.max(1, (tall ? 1.28 : 1.65) / camera.aspect);
    camera.position.set(6 * scale, 15 * scale, 17 * scale);
    camera.lookAt(0, 0, 0);
    camera.fov = 54;
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      tall ? 0 : -innerWidth * 0.18,
      innerHeight * (tall ? 0.21 : 0.03),
      innerWidth,
      innerHeight,
    );
  } else {
    director.update(w, dt, session.replay.playing, session.screen === 'finish' && session.winner !== session.roundWinner);
    if (title) {
      const wide = innerWidth > innerHeight;
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        wide ? -innerWidth * 0.205 : 0,
        wide ? 0 : innerHeight * 0.06,
        innerWidth,
        innerHeight,
      );
    }
  }
  const ending = session.screen === 'finish' || session.replay.playing;
  const light = ending && !!director.zenith;
  if (light && !zenithActive) audio.zenith();
  zenithActive = light;
  zenith.update(camera, director.zenith, ending && !fx.reducedFlashes && !fx.lean);
  renderer.render(scene, camera);
  overlay.hidden = garage || title;
  if (!overlay.hidden) {
    fx.update(w, dt, session.screen === 'finish' && !session.replay.playing);
    if (inspectContacts) drawContacts(w, overlay, camera);
    audio.update(w, dt);
    if (ui.clip.recording) ui.clip.frame(canvas, overlay);
  }
}
function inspectFixture(name: string) {
  freezeAge = 0;
  resumeFixture();
  if (scenario) frozen = fixture(name, session, actions, sync);
}
if (!qa) renderer.setAnimationLoop(frame);
else void prepareBattle().then(() => {
  if (!battle) return;
  if (scenario) inspectFixture(scenario);
  renderer.setAnimationLoop(frame);
  Object.assign(window, {
    turbo: {
      session,
      actions,
      renderer,
      director,
      audio,
      frame,
      ui,
      zenith,
      showroom,
      spirits,
      inspectFixture,
      resumeFixture,
      get modelIds() {
        return models.map((m) => m.root.userData.localModel ?? null);
      },
      get stadium() {
        return stadium;
      },
    },
  });
});
requestAnimationFrame(() => setTimeout(() => preloadBroadcast(), 100));
