import { BADGES, BANNERS, FILES, MURALS, SPIRITS, dimensions } from './artSlots.ts';
import { badge, led } from './broadcastMarks.ts';
import { mural } from './broadcastFloor.ts';
import { spirit } from './broadcastSpirit.ts';
export * from './artSlots.ts';

const canvases = new Map<string, HTMLCanvasElement>();
// Vite's public directory is mirrored verbatim. Discover the names at build
// time but never import public PNGs as modules or request absent artwork.
const installed = new Set(
  Object.keys(import.meta.glob('../../public/assets/crush-gear/*.png')).map((path) =>
    path.split('/').pop(),
  ),
);
const base = (key: string) => key.replace(/\.png$/i, '');
export function assetURL(key: string): string | undefined {
  const file = base(key) + '.png';
  if (!installed.has(file)) return;
  const page = new URL(document.baseURI);
  const prefix = /\/play\/(?:index\.html)?$/.test(page.pathname) ? '../' : './';
  return new URL(prefix + 'assets/crush-gear/' + file, page).href;
}

// Keep the returned canvas alive so GPU textures and HUD nodes can display
// new artwork without rebuilding geometry or replacing event targets.
export function asset(key: string): HTMLCanvasElement {
  const stem = base(key);
  const existing = canvases.get(stem);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  const { width, height, alpha } = dimensions(stem);
  canvas.width = width;
  canvas.height = height;
  canvas.dataset.art = stem;
  canvas.dataset.source = 'procedural';
  const c = canvas.getContext('2d', { alpha })!;
  c.save();
  if (stem.startsWith('badge-')) badge(c, stem);
  else if (stem.startsWith('banner-')) led(c);
  else if (stem.startsWith('spirit-')) spirit(c, stem);
  else mural(c, stem);
  c.restore();
  canvases.set(stem, canvas);
  const url = assetURL(stem);
  if (url) {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      // Never stretch an incorrectly sized source across a stadium surface.
      if (image.naturalWidth !== width || image.naturalHeight !== height) {
        canvas.dataset.source = 'wrong-size';
        return;
      }
      c.clearRect(0, 0, width, height);
      c.drawImage(image, 0, 0);
      canvas.dataset.source = 'png';
      canvas.dispatchEvent(new Event('assetready'));
    };
    image.onerror = () => {
      canvas.dataset.source = 'decode-failed';
    };
    image.src = url;
  }
  return canvas;
}
const idle = (draw: () => void) => {
  if (typeof window.requestIdleCallback === 'function')
    window.requestIdleCallback(draw, { timeout: 1000 });
  else window.setTimeout(draw, 100);
};
let queued = false;
export function preloadBroadcast(
  gearSpiritStem: string = SPIRITS.shining_sword,
  arenaMuralStem: string = MURALS.tobita,
) {
  if (queued) return;
  queued = true;
  const priority = [
    arenaMuralStem,
    BANNERS.stadiumLed,
    BADGES.vtDash,
    BADGES.vtSpin,
    gearSpiritStem,
    BADGES.perfectLaunch,
    BADGES.ringOut,
  ];
  // On slower devices defer all optional fallback work until first use.
  const device = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const conserve =
    device.connection?.saveData ||
    (device.deviceMemory ?? 8) <= 4 ||
    window.matchMedia('(pointer: coarse)').matches;
  const optional = conserve ? [] : FILES.filter((file) => installed.has(file));
  const queue = [...new Set([...priority, ...optional].map(base))];
  let index = 0;
  const next = () => {
    while (index < queue.length) {
      const key = queue[index++];
      if (canvases.has(key)) continue;
      asset(key);
      idle(next);
      break;
    }
  };
  idle(next);
}
