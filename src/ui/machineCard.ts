import atlas from '../assets/machines.webp?inline';
import { gears } from '../sim/data/gears.ts';

// tools/machine-atlas.mjs renders five columns using the stock garage materials.
// CSS positions use the difference between the entire bitmap and a single cell.
const columns = 5;
const rows = Math.ceil(gears.length / columns);
const root = document.documentElement.style;
root.setProperty('--casting-atlas', 'url("' + atlas + '")');
root.setProperty('--casting-size', columns * 100 + '% ' + rows * 100 + '%');
export const gearIndex = (id: string) => gears.findIndex((g) => g.id === id);
export function casting(index: number) {
  const x = ((index % columns) * 100) / (columns - 1);
  const y = (Math.floor(index / columns) * 100) / Math.max(1, rows - 1);
  return `<i aria-hidden="true" class="casting" style="background-position:${x}% ${y}%"></i>`;
}

const perPage = 9;
const pages = Math.ceil(gears.length / perPage);
const serial = (n: number) => String(n).padStart(2, '0');
const role: Record<string, string> = {
  striker: 'Balanced',
  heavy: 'Power',
  spinner: 'Spin',
  flanker: 'Flank',
  ambush: 'Counter',
  draft: 'Speed',
  stealth: 'Stealth',
  vault: 'Aerial',
  adaptive: 'Tactics',
};

// The shelf exists only while this dialog is mounted. Its inputs are scoped to
// the element so opening the picker again never stacks global touch handlers.
class MachineShelf extends HTMLElement {
  private change(page: number, focus = false) {
    page = (page + pages) % pages;
    this.dataset.page = String(page);
    for (const key of this.querySelectorAll<HTMLButtonElement>('button[data-shelf]')) {
      const active = Number(key.dataset.shelf) === page;
      key.setAttribute('aria-pressed', String(active));
      if (active && focus) key.focus();
    }
    for (const card of this.querySelectorAll<HTMLElement>('[data-row]')) {
      card.hidden = Number(card.dataset.row) !== page;
    }
  }
  constructor() {
    super();
    let start: number | undefined,
      top = 0,
      moved = false;
    this.onpointerdown = (e) => {
      if (!e.isPrimary) return;
      moved = false;
      start = e.clientX;
      top = e.clientY;
    };
    this.onpointercancel = () => {
      start = undefined;
    };
    this.onpointerup = (e) => {
      if (!e.isPrimary || start === undefined) return;
      const delta = e.clientX - start;
      start = undefined;
      if (Math.abs(delta) < 45 || Math.abs(delta) < Math.abs(e.clientY - top) * 1.3) return;
      moved = true;
      this.change(Number(this.dataset.page) - Math.sign(delta));
    };
    this.onclick = (e) => {
      if (moved && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const key = (e.target as Element).closest<HTMLButtonElement>('[data-shelf]');
      if (key) this.change(Number(key.dataset.shelf));
    };
    this.onkeydown = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      this.change(Number(this.dataset.page) + (e.key === 'ArrowLeft' ? -1 : 1), true);
    };
  }
}
customElements.define('machine-shelf', MachineShelf);

export function catalog(selected: number, rival: boolean, collection: readonly number[] = []) {
  const current = Math.floor(selected / perPage);
  const keys = Array.from({ length: pages }, (_, page) => {
    const start = page * perPage;
    const end = Math.min(gears.length, start + perPage);
    return `<button type="button" data-shelf="${page}" aria-label="Machines ${start + 1} to ${end}" aria-pressed="${page === current}">${serial(start + 1)} – ${serial(end)}</button>`;
  });
  const cards = gears.map((g, i) => {
    const won = collection.includes(i);
    const page = Math.floor(i / perPage);
    return `<button type="button" data-do="pick:${i}" aria-label="${g.name}" aria-pressed="${i === selected}"
       data-row="${page}" ${page === current ? '' : 'hidden'} style="--paint:#${g.color.toString(16).padStart(6, '0')}">
       <small>${serial(i + 1)}</small>${won ? '<span class="prize" title="Tuned build in Trophy Room">★</span>' : ''}
       ${casting(i)}<b>${g.name}</b><em>${role[g.personality]}</em></button>`;
  });
  return `<h2>Choose ${rival ? 'rival' : 'machine'}<span class="prize-count" title="Tuned builds collected">★ ${collection.length}/${gears.length}</span></h2>
     <machine-shelf data-page="${current}">
       <div class="shelf-keys" role="group" aria-label="Machine pages">${keys.join('')}</div>
       <div class="roster-grid">${cards.join('')}</div>
     </machine-shelf>`;
}
