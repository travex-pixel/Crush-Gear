import * as THREE from 'three';
import { Session } from './sim/game/session.ts';
import { validBuild, defaults } from './sim/game/tournament.ts';
import { GearModel } from './render/gears.ts';
import { Stadium } from './render/arena.ts';
import { ContactShadows } from './render/contactShadows.ts';
import { CameraDirector } from './camera/cameraDirector.ts';
import { CrushAudio } from './audio/crushAudio.ts';
import { Effects } from './vfx/effects.ts';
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
const director = new CameraDirector(camera);
const audio = new CrushAudio();
const fx = new Effects(overlay, camera);
const shadows = new ContactShadows(scene);
const qa = new URLSearchParams(location.search).has('qa');
const session = new Session(qa ? 1776 : crypto.getRandomValues(new Uint32Array(1))[0]);
const storage = 'gearFight.pass2.v1';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function motion() {
  director.reducedMotion = fx.reducedMotion = reduced.matches;
}
motion();
reduced.addEventListener('change', motion);
function restoreBuild(s: Settings) {
  if (!validBuild(s) || Object.keys(s).some((k) => !Object.hasOwn(defaults, k))) return false;
  return session.configure(s);
}
function persist() {
  try {
    localStorage.setItem(
      storage,
      JSON.stringify({
        settings: session.settings,
        points: session.ladder.points,
        muted: actions.muted,
        director: director.mode,
      }),
    );
  } catch {}
}
function unpause() {
  session.paused = false;
  audio.pause(false);
}
const actions: Actions = {
  start(mode) {
    unpause();
    session.start(mode);
    persist();
  },
  configure(patch) {
    if (session.configure(patch)) persist();
  },
  garage(open) {
    unpause();
    audio.stop();
    if (open) session.garage();
    else session.home();
  },
  home() {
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
try {
  const saved = JSON.parse(localStorage.getItem(storage) || '{}');
  session.ladder.restore(saved.points);
  if (saved.settings) restoreBuild(saved.settings);
  if (saved.muted === true) {
    actions.muted = true;
    audio.mute(true);
  }
  if (['FULL', 'LITE', 'TACTICAL'].includes(saved.director)) director.mode = saved.director;
} catch {}
const ui = new ArcadeUI(session, actions);
const models: GearModel[] = [];
let previous: World | undefined, stadium: Stadium;
let angle = -0.72,
  elevation = 0.47,
  dragX = 0,
  dragY = 0,
  lastDrag = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (session.screen !== 'garage') return;
  canvas.setPointerCapture(e.pointerId);
  dragX = e.clientX;
  dragY = e.clientY;
});
canvas.addEventListener('pointermove', (e) => {
  if (session.screen !== 'garage' || !canvas.hasPointerCapture(e.pointerId)) return;
  angle -= (e.clientX - dragX) * 0.012;
  elevation = THREE.MathUtils.clamp(elevation + (e.clientY - dragY) * 0.007, 0.09, 1.53);
  dragX = e.clientX;
  dragY = e.clientY;
  lastDrag = performance.now();
});
function sync(w: World) {
  if (previous === w) return;
  if (w.arena !== previous?.arena) {
    stadium?.dispose();
    stadium = new Stadium(scene, w.arena);
  }
  for (let i = 0; i < Math.max(models.length, w.fighters.length); i++) {
    const gear = w.fighters[i]?.gear;
    if (previous?.fighters[i]?.gear === gear) continue;
    models[i]?.dispose();
    if (gear) models[i] = new GearModel(scene, gear);
  }
  models.length = w.fighters.length;
  camera.clearViewOffset();
  fx.reset();
  director.reset();
  if (previous && w.events !== previous.events) consumed = w.events.count;
  previous = w;
}
let quality = 1;
let slowFrames = 0,
  fastFrames = 0;
function resize() {
  const width = window.innerWidth,
    height = window.innerHeight;
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio) * quality);
  renderer.setSize(width, height, false);
  overlay.width = canvas.width;
  overlay.height = canvas.height;
  camera.aspect = width / height;
  camera.clearViewOffset();
}
resize();
window.addEventListener('resize', resize);
function unlock() {
  audio.unlock();
}
window.addEventListener('pointerdown', unlock, true);
window.addEventListener('keydown', unlock, true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) session.replay.stop();
  if (document.hidden && !session.paused) actions.pause();
  if (document.hidden) audio.pause(true);
  else audio.pause(session.paused);
});
function preview(w: World, dt: number) {
  const portrait = innerWidth <= 700 && innerWidth < innerHeight;
  const f = w.fighters[0];
  if (performance.now() - lastDrag > 2000 && !reduced.matches) angle += dt * 0.225;
  const distance = portrait ? 9.9 : Math.max(4.65, 7.7 / camera.aspect);
  const h = distance * Math.cos(elevation);
  camera.position.set(
    f.x + Math.sin(angle) * h,
    0.56 + distance * Math.sin(elevation),
    f.z + Math.cos(angle) * h,
  );
  camera.lookAt(f.x, 0.55, f.z);
  camera.fov = 44;
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    portrait ? 0 : -innerWidth * 0.194,
    innerHeight * (portrait ? 0.32 : 0.065),
    innerWidth,
    innerHeight,
  );
}
let consumed = 0;
function events(w: World) {
  const bus = w.events;
  consumed = Math.max(consumed, bus.count - 256);
  while (consumed < bus.count) {
    const e = bus.slots[consumed++ & 255];
    stadium.event(e);
    director.event(e);
    if (session.screen === 'title') continue;
    fx.event(e);
    audio.event(e);
    if (session.replay.playing) continue;
    ui.event(e);
    if (e.type === 'win') persist();
  }
}
let last = performance.now();
function frame(now: number) {
  const wall = session.paused ? 0 : Math.max(0, (now - last) * 0.001);
  const dt = Math.min(1 / 30, wall);
  last = now;
  // Sustained GPU pressure lowers raster cost without altering fixed steps.
  if (wall > 0) {
    slowFrames = wall > 0.028 ? slowFrames + 1 : 0;
    fastFrames = wall < 0.019 ? fastFrames + 1 : 0;
    if (slowFrames >= 24 && quality > 0.61) {
      quality -= 0.2;
      slowFrames = 0;
      resize();
    } else if (fastFrames >= 300 && quality < 0.99) {
      quality += 0.2;
      fastFrames = 0;
      resize();
    }
  }
  session.advance(wall);
  const w = session.replay.playing ? session.replay.view : session.world;
  sync(w);
  events(w);
  ui.update(dt);
  if (session.paused) return;
  const garage = session.screen === 'garage',
    title = session.screen === 'title';
  stadium.update(w, dt);
  for (const f of w.fighters) models[f.id].update(f, dt * w.scale);
  shadows.update(w);
  if (garage) preview(w, dt);
  else {
    director.update(w, dt);
    if (
      session.replay.playing &&
      director.shot !== 'ZENITH_FLOODLIGHT_KO' &&
      director.shot !== 'VICTORY_HERO_SKID'
    ) {
      // Reverse the broadcast axis for a second look from the opposite stand.
      let x = 0,
        z = 0;
      for (const f of w.fighters) {
        x += f.x;
        z += f.z;
      }
      x /= w.fighters.length;
      z /= w.fighters.length;
      const radius =
        Math.max(5.8, Math.hypot(w.fighters[0].x - x, w.fighters[0].z - z) * 1.8 + 4) /
        Math.min(1, camera.aspect * 1.35);
      const yaw = 2.8 + 0.22 * w.time;
      camera.position.set(x + Math.sin(yaw) * radius, radius * 0.55, z + Math.cos(yaw) * radius);
      camera.lookAt(x, 0.62, z);
      camera.fov = 51;
      camera.updateProjectionMatrix();
    }
    if (title) {
      const wide = innerWidth > innerHeight;
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        wide ? -innerWidth * 0.205 : 0,
        wide ? 0 : innerHeight * 0.17,
        innerWidth,
        innerHeight,
      );
    }
  }
  renderer.render(scene, camera);
  overlay.hidden = garage || title;
  if (!overlay.hidden) {
    fx.update(w, dt);
    audio.update(w, dt);
  }
}
renderer.setAnimationLoop(frame);
if (qa) {
  Object.assign(window, { turbo: { session, actions, renderer, director, audio, frame } });
}
