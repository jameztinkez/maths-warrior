import { LEVELS, PLANNED } from './levels';
import { POINTS, bestFor, isOpen, total } from './progress';

// Grid places: [column, row] on wide screens, then on narrow ones.
const TRUNK = '2 / span 2';
const SPOTS: Record<string, [number, number, string, number]> = {
  dash: [1, 2, TRUNK, 1],
  throw: [2, 2, TRUNK, 2],
  wall: [3, 2, TRUNK, 3],
  moon: [4, 1, '1', 4],
  weave: [4, 2, '2', 4],
  chance: [4, 3, '3', 4],
  flow: [4, 4, '4', 4],
  orbits: [5, 1, '1', 5],
  corkscrew: [5, 2, '2', 5],
  electricity: [5, 4, '4', 5],
};

const ICONS: Record<string, string> = {
  dash: '<path class="thin" d="M6 40H58"/><circle cx="9" cy="40" r="3.5"/><circle cx="14" cy="40" r="3.5"/><circle cx="29" cy="40" r="3.5"/><circle cx="54" cy="40" r="3.5"/>',
  throw: '<path class="thin" d="M6 48H58"/><path d="M9 48Q32-14 55 48"/>',
  wall: '<path class="thin" d="M6 48H58"/><rect x="27" y="25" width="10" height="23"/><path d="M9 48Q32-18 55 48"/>',
  moon: '<path class="thin" d="M6 48H58"/><path class="dash" d="M9 48Q14 26 19 48"/><path d="M9 48Q33-10 57 48"/>',
  weave: '<path class="thin" d="M6 32H58"/><path d="M7 32C13 4 20 4 26 32S39 60 45 32 54 12 57 14"/>',
  orbits: '<circle cx="32" cy="32" r="6"/><ellipse cx="32" cy="32" rx="25" ry="13" transform="rotate(-20 32 32)"/>',
  corkscrew: '<path d="M6 40C6 14 22 14 22 34S10 50 14 34 38 14 38 34 26 50 30 34 54 14 56 34"/>',
  chance: '<path class="thin" d="M6 50H58"/><path d="M8 50V46H16V36H24V18H40V36H48V46H56V50"/>',
  electricity: '<path d="M36 6 16 36H31L27 58 48 27H33Z"/>',
  flow: '<path d="M6 16H22C34 16 28 28 58 28M6 48H22C34 48 28 36 58 36"/>',
};

export function drawMap(tree: HTMLElement, open: (id: string) => void) {
  document.getElementById('map-score')!.textContent = String(total());
  document.getElementById('map-max')!.textContent = String(LEVELS.length * POINTS.solve);

  const next = LEVELS.find((l) => isOpen(l.after) && !bestFor(l.id));
  tree.innerHTML = '<svg class="links" aria-hidden="true"></svg>';
  const add = (id: string, title: string, note: string, state: string) => {
    const el = document.createElement('button');
    const [c, r, mc, mr] = SPOTS[id];
    el.className = `node ${state}`;
    el.dataset.id = id;
    el.style.cssText = `--c:${c};--r:${r};--mc:${mc};--mr:${mr}`;
    el.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[id]}</svg><b>${title}</b><span>${note}</span>`;
    if (state === 'locked' || state === 'later') el.disabled = true;
    else el.onclick = () => open(id);
    tree.append(el);
  };
  for (const l of LEVELS) {
    const pts = bestFor(l.id);
    if (!isOpen(l.after)) add(l.id, l.title, 'Locked', 'locked');
    else if (pts) add(l.id, l.title, `${pts} of ${POINTS.solve}`, pts >= POINTS.solve ? 'full' : 'part');
    else add(l.id, l.title, 'Play', l === next ? 'open next' : 'open');
  }
  for (const p of PLANNED) add(p.id, p.title, 'Later', 'later');
  drawLinks(tree);
}

export function drawLinks(tree: HTMLElement) {
  const svg = tree.querySelector('svg.links');
  const box = tree.getBoundingClientRect();
  if (!svg || !box.width) return;
  const mid = (id: string) => {
    const r = tree.querySelector(`[data-id="${id}"] svg`)!.getBoundingClientRect();
    return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
  };
  const wide = matchMedia('(min-width: 760px)').matches;
  svg.innerHTML = [...LEVELS, ...PLANNED]
    .filter((n) => n.after)
    .map((n) => {
      const [x1, y1] = mid(n.after!), [x2, y2] = mid(n.id);
      const later = !LEVELS.some((l) => l.id === n.id);
      const bend = wide
        ? `C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`
        : `C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`;
      return `<path class="${later ? 'later' : ''}" d="M${x1} ${y1}${bend}"/>`;
    })
    .join('');
}
