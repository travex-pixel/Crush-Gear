import atlas from '../assets/machines.webp?inline';
import { gears } from '../sim/data/gears.ts';

// Generated in roster order by tools/machine-atlas.mjs. Keep the image shared
// via CSS so repopulating a carousel does not copy the encoded art into each cell.
document.documentElement.style.setProperty('--casting-atlas', 'url("' + atlas + '")');
export const gearIndex = (id: string) => gears.findIndex((g) => g.id === id);

export function casting(index: number) {
  return `<i aria-hidden="true" class="casting" style="background-position:${(index % 5) * 25}% ${Math.floor(index / 5) * 50}%"></i>`;
}

export function catalog(selected: number, rival: boolean) {
  return `<h2>Choose ${rival ? 'rival' : 'machine'}</h2><div class="roster-grid">${gears
    .map(
      (g, i) =>
        `<button data-do="pick:${i}" aria-label="${g.name}" aria-pressed="${i === selected}" style="--paint:#${g.color.toString(16).padStart(6, '0')}">
      <small>${String(i + 1).padStart(2, '0')}</small>${casting(i)}<b>${g.name}</b></button>`,
    )
    .join('')}</div>`;
}
