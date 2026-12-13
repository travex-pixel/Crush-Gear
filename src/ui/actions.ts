import type { Command, Settings, Launch } from '../sim/types.ts';
export interface Actions {
  start(mode: Settings['mode'], quick?: boolean, skip?: boolean, showdown?: boolean): void;
  cue(kind: 'move' | 'confirm' | 'back' | 'preview'): void;
  haptic: boolean;
  reducedMotion: boolean;
  reducedFlashes: boolean;
  assist: boolean;
  toggle(key: 'reducedMotion' | 'reducedFlashes' | 'assist'): void;
  vibrate(): void;
  demo(): void;
  stopDemo(): void;
  configure(patch: Partial<Settings>): void;
  garage(open: boolean): void;
  home(): void;
  pause(): void;
  mute(): void;
  camera(): void;
  muted: boolean;
  director: string;
  exportCode(): string;
  importCode(code: string): boolean;
  command(key: Command, down: boolean): void;
  launch(kind: Launch): void;
  perfect(): void;
  pit(action: 'wheel' | 'vt' | 'patch' | 'go'): void;
}
