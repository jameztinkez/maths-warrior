import { rightMath, type Level } from './core';
import { inLetters } from './formula';
import { BRANCHES, LEVELS } from './levels';
import { POINTS, bestFor, isOpen, total, waitsFor } from './progress';

export const stars = (n: number) => `<span class="stars" role="img" aria-label="${n} out of 5 for difficulty">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;

/** Every level is a curve, so its picture on the map is its own curve. */
function icon(l: Level): string {
  const v = { ...l.explore.given, ...l.explore.answer };
  const pts = l.curve(v);
  // Look from the side, or from above if there's nothing to see from the side.
  const spread = (j: number) => Math.max(...pts.map((p) => p[j])) - Math.min(...pts.map((p) => p[j]));
  const up = spread(1) >= spread(2) ? 1 : 2;
  const w = spread(0), h = spread(up);
  const size = Math.max(w, h, 1e-6);
  const x0 = Math.min(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[up]));
  const every = Math.max(1, Math.floor(pts.length / 60));
  const d = pts.filter((_, i) => i % every === 0 || i === pts.length - 1)
    .map((p) => `${(32 + ((p[0] - x0 - w / 2) / size) * 50).toFixed(1)} ${(32 - ((p[up] - y0 - h / 2) / size) * 50).toFixed(1)}`);
  // Where the path is a straight road, show the dots instead: their spacing is the point.
  if (l.spots) {
    const s = l.spots(v);
    return `<path class="thin" d="M6 36H58"/>${s.map((p) => `<circle cx="${(7 + ((p[0] - x0) / size) * 49).toFixed(1)}" cy="36" r="3.4"/>`).join('')}`;
  }
  return `<path d="M${d.join('L')}"/>`;
}

const icons = new Map<string, string>();

export function drawMap(tree: HTMLElement, open: (id: string) => void) {
  document.getElementById('map-score')!.textContent = String(total());
  document.getElementById('map-max')!.textContent = String(LEVELS.length * POINTS.solve);
  const next = LEVELS.find((l) => isOpen(l) && !bestFor(l.id));

  tree.innerHTML = '<svg class="links" aria-hidden="true"></svg>';
  for (const b of BRANCHES) {
    const levels = LEVELS.filter((l) => l.branch === b.id);
    const done = levels.filter((l) => bestFor(l.id)).length;
    const root = LEVELS.find((l) => l.id === levels[0].after);
    const box = document.createElement('section');
    box.className = `branch ${b.id === 'start' ? 'trunk' : ''}`;
    box.innerHTML = `<h2>${b.title} <small>${done} of ${levels.length}</small></h2><p>${b.about}${root ? ` <span class="from">Grows from ${root.title}.</span>` : ''}</p>`;
    const list = document.createElement('div');
    list.className = 'nodes';
    for (const l of levels) {
      const pts = bestFor(l.id), waits = waitsFor(l);
      const state = waits.length ? 'locked' : pts >= POINTS.solve ? 'full' : pts ? 'part' : l === next ? 'open next' : 'open';
      const far = waits.map((id) => LEVELS.find((x) => x.id === id)!).filter((x) => x.branch !== l.branch);
      const say = waits.length ? (far.length ? `After ${far.map((x) => x.title).join(' and ')}` : 'Locked') : pts ? `${pts} of ${POINTS.solve}` : 'Play';
      const el = document.createElement('button');
      el.className = `node ${state}`;
      el.dataset.id = l.id;
      if (!icons.has(l.id)) icons.set(l.id, icon(l));
      // The formula stays off the map until the level is won, because choosing it is the first question.
      el.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${icons.get(l.id)}</svg><span class="what"><b>${l.title}</b>${stars(l.stars)}${pts ? `<span class="maths">${inLetters(rightMath(l).at(-1)!)}</span>` : ''}<span class="say">${say}</span></span>`;
      if (waits.length) el.disabled = true;
      else el.onclick = () => open(l.id);
      list.append(el);
    }
    box.append(list);
    tree.append(box);
  }
  drawLinks(tree);
}

/** Lines from each level to the one before it. */
export function drawLinks(tree: HTMLElement) {
  const svg = tree.querySelector('svg.links');
  const box = tree.getBoundingClientRect();
  if (!svg || !box.width) return;
  const mid = (id: string) => {
    const r = tree.querySelector(`[data-id="${id}"] svg`)!.getBoundingClientRect();
    return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
  };
  // Between branches, only the top row gets lines. Further down they would run behind other branches.
  const topOf = (id: string) => tree.querySelector(`[data-id="${id}"]`)!.closest('.branch')!.getBoundingClientRect().top;
  const first = Math.min(...[...tree.querySelectorAll('.branch:not(.trunk)')].map((b) => b.getBoundingClientRect().top));
  const near = (l: Level) => l.branch === LEVELS.find((x) => x.id === l.after)!.branch || (matchMedia('(min-width: 760px)').matches && topOf(l.id) - first < 4);
  svg.innerHTML = LEVELS.filter((l) => l.after && near(l))
    .map((l) => {
      const [x1, y1] = mid(l.after!), [x2, y2] = mid(l.id);
      const path = Math.abs(y1 - y2) < 4 || Math.abs(x1 - x2) < 4 ? `L${x2} ${y2}` : `C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`;
      return `<path class="${isOpen(l) ? '' : 'later'}" d="M${x1} ${y1}${path}"/>`;
    })
    .join('');
}
