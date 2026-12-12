// The slots are also consumed by the Node validation tool. Keep this module
// independent of browser APIs, Vite transforms and generated art.
export const MURALS = {
  tobita: 'mural-tobita-club.png',
  manganji: 'mural-manganji-crest.png',
  illusion: 'mural-illusion-cup.png',
  asia: 'mural-asia-cup.png',
  world: 'mural-world-cup.png',
} as const;
export const SPIRITS = {
  shining_sword: 'spirit-shining-sword.png',
  dragon_king: 'spirit-dragon-king.png',
  hurricane_bull: 'spirit-hurricane-bull.png',
  fire_spinner: 'spirit-fire-spinner.png',
  lightning_mirage: 'spirit-lightning-mirage.png',
  tiger_paw: 'spirit-tiger-paw.png',
  kougessen: 'spirit-kougessen.png',
  mach_apex: 'spirit-mach-apex.png',
  misty_strike: 'spirit-misty-strike.png',
  heaven_upper: 'spirit-heaven-upper.png',
} as const;
export const BADGES = {
  vtDash: 'badge-vt-dash.png',
  vtSpin: 'badge-vt-spin.png',
  perfectLaunch: 'badge-perfect-launch.png',
  ringOut: 'badge-ring-out.png',
} as const;
export const BANNERS = { stadiumLed: 'banner-stadium-led.png' } as const;
export const BROADCAST = { ...MURALS, ...SPIRITS, ...BADGES, ...BANNERS };
export type ArtFile = (typeof BROADCAST)[keyof typeof BROADCAST];
export const FILES = Object.values(BROADCAST);
export const ASSET_SLOTS = FILES.map((file) => file.slice(0, -4));
export function dimensions(file: string) {
  if (file.startsWith('mural-')) return { width: 1024, height: 1024, alpha: true };
  if (file.startsWith('spirit-')) return { width: 1024, height: 512, alpha: true };
  if (file.startsWith('banner-')) return { width: 2048, height: 256, alpha: false };
  return { width: 512, height: 512, alpha: true };
}
