import type { Command, Settings, Launch } from '../sim/types.ts';
export interface Actions {
  start(mode: Settings['mode']): void;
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
