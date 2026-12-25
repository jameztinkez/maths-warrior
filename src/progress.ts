import type { Level } from './core';
import { LEVELS } from './levels';

export type Mode = 'drag' | 'tweak' | 'solve';
/** Full points. Dragging always earns half of what solving does, and tweaking sits in between. */
export const POINTS: Record<Mode, number> = { drag: 100, tweak: 120, solve: 200 };
/** Extra for hitting the target along the preferred line while tweaking. */
export const LINE_BONUS = 60;

export const FULL_UNTIL = 3;
export const HALF_UNTIL = 10;
/** Full points up to the 3rd attempt, half up to the 10th, then a quarter for as long as it takes. */
export const share = (attempt: number) => (attempt <= FULL_UNTIL ? 1 : attempt <= HALF_UNTIL ? 0.5 : 0.25);

/** What hitting the target on this attempt earns. */
export const pointsFor = (mode: Mode, attempt: number, onLine = false) =>
  (POINTS[mode] + (mode === 'tweak' && onLine ? LINE_BONUS : 0)) * share(attempt);

const KEY = 'maths-warrior:v1';
let best: Record<string, number> = {};
try {
  best = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
} catch { /* a damaged or blocked store just means a fresh start */ }

const openAll = new URLSearchParams(location.search).has('all');

export const bestFor = (id: string) => best[id] ?? 0;
export const total = () => LEVELS.reduce((sum, l) => sum + bestFor(l.id), 0);
/** The levels still to be done before this one opens. */
export const waitsFor = (l: Level) => (openAll ? [] : [l.after, ...(l.also ?? [])].filter((id): id is string => !!id && !bestFor(id)));
export const isOpen = (l: Level) => waitsFor(l).length === 0;

/** Keep the best score for a level. Returns the points gained. */
export function award(id: string, points: number): number {
  const gain = Math.max(0, points - bestFor(id));
  if (gain) {
    best[id] = points;
    try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* play on without saving */ }
  }
  return gain;
}
