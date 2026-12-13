import './driveBench.css';
import { gears } from '../sim/data/gears.ts';
import { assemble } from '../sim/game/workshop.ts';
import type { Session } from '../sim/game/session.ts';
import type { Actions } from './actions.ts';

const options = {
  motor: [
    ['torque', 'Torque'],
    ['stock', 'Stock'],
    ['sprint', 'Sprint'],
  ],
  frame: [
    ['heavy', 'Heavy'],
    ['stock', 'Stock'],
    ['light', 'Light'],
  ],
  decal: [
    ['racing', 'Stripes'],
    ['stock', 'Stock'],
    ['bolt', 'Bolt'],
  ],
} as const;
const stats = ['speed', 'power', 'turn', 'mass'] as const;
export function installDriveBench(s: Session, a: Actions, refresh: () => void) {
  const sheet = document.createElement('dialog');
  sheet.className = 'drive-bench';
  sheet.setAttribute('aria-labelledby', 'driveTitle');
  sheet.innerHTML = `<header><strong id="driveTitle">Drive tuning</strong><button data-op="done">Done</button></header>
    <section aria-live="polite"></section>
    ${Object.entries(options)
      .map(
        ([key, row]) =>
          `<fieldset><legend>${key}</legend>${row.map(([value, label]) => `<button data-option="${key}" value="${value}">${label}</button>`).join('')}</fieldset>`,
      )
      .join('')}
    <small>Compared with stock · Decals apply to built-in shells</small>
    <footer><button data-op="reset">Reset drive</button><button data-op="try">Test run ›</button></footer>`;
  document.body.append(sheet);
  function update() {
    const cfg = s.settings,
      base = gears[cfg.gear],
      kit = assemble(base, cfg);
    sheet.querySelector('section')!.innerHTML = stats
      .map((k) => {
        const delta = Math.round((kit[k] / base[k] - 1) * 1000) / 10;
        return `<span>${k}<b class="${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}">${delta > 0 ? '+' : ''}${delta}%</b></span>`;
      })
      .join('');
    sheet.querySelectorAll<HTMLButtonElement>('button[data-option]').forEach((b) => {
      b.setAttribute(
        'aria-pressed',
        String(b.value === (cfg[b.dataset.option as keyof typeof options] ?? 'stock')),
      );
    });
  }
  document.addEventListener('click', (e) => {
    if (!(e.target as HTMLElement).closest('[data-do="tune-drive"]')) return;
    a.cue('confirm');
    update();
    sheet.showModal();
  });
  sheet.addEventListener('keydown', (e) => e.stopPropagation());
  sheet.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.dataset.op === 'try' || b.dataset.op === 'done') {
      sheet.close();
      if (b.dataset.op === 'try') a.practice();
      else a.cue('back');
      return;
    }
    if (b.dataset.op === 'reset') a.configure({ motor: 'stock', frame: 'stock', decal: 'stock' });
    else if (b.dataset.option) a.configure({ [b.dataset.option]: b.value });
    refresh();
    a.cue('move');
    update();
  });
}
