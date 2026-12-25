// What a level is made of, and the sums every level shares. No drawing code here.
//
// Places are [along, up, side] in metres. Side is positive to the left, away from the viewer.

import { parse, solveFor } from './formula';

export type Vals = Record<string, number>;
export type V3 = [number, number, number];
export type Axis = 'x' | 'y' | 'z' | 'none';
export type World = 'desk' | 'space';

export interface VarInfo {
  /** The letter used in formulas, such as v_y. */
  sym: string;
  label: string;
  unit: string;
  axis: Axis;
  min: number;
  max: number;
  /** Smallest change. 0.1 unless it says otherwise. */
  step?: number;
  /** Only looks at the curve, so changing it never changes the puzzle. */
  probe?: boolean;
  /** A constant of nature: shown, but not for changing. */
  fixed?: boolean;
}

export interface Goal { n: number; over?: boolean; under?: boolean; tol?: number }

export interface Line {
  sym: string;
  label: string;
  unit: string;
  axis: Axis;
  /** The formula, written the way formula.ts describes. */
  math: string;
  /** What this line has to come to. Must only depend on numbers the player is told. */
  goal?(v: Vals): Goal | undefined;
}

export interface Verdict {
  ok: boolean;
  text: string;
  /** When the run ends, if that's before the end of the curve. */
  stopT?: number;
  gap?: { from: V3; to: V3; label: string };
}

export interface Puzzle {
  /** Numbers the player is told. */
  given: Vals;
  /** One right answer. Some puzzles have many. */
  answer: Vals;
}

/** One choice in the "which formula?" question. */
export interface Choice {
  math: string[];
  /** What this formula really gives you. Shown when it's picked. */
  why: string;
}

export interface Palette {
  paper: string; minor: string; major: string; ink: string; soft: string;
  x: string; y: string; z: string; pen: string; mark: string; face: string; water: string;
}

/** Drawing tools. Everything is redrawn from scratch each time, so a level just says what's there now. */
export interface Kit {
  pal: Palette;
  line(pts: V3[], colour: string, width?: number, o?: { dash?: boolean; opacity?: number }): void;
  ball(at: V3, r: number, colour: string, o?: { flat?: boolean; opacity?: number }): void;
  box(at: V3, size: V3, colour: string, o?: { turn?: V3; opacity?: number }): void;
  rod(from: V3, to: V3, r: number, colour: string, o?: { opacity?: number }): void;
  cone(at: V3, dir: V3, r: number, h: number, colour: string): void;
  ring(at: V3, axis: V3, r: number, tube: number, colour: string): void;
  /** A flat circle. It lies on the floor unless `axis` says which way it faces. */
  disc(at: V3, r: number, colour: string, o?: { opacity?: number; axis?: V3 }): void;
  /** Fills between two lines that have the same number of points. */
  strip(a: V3[], b: V3[], colour: string, opacity?: number): void;
  label(text: string, at: V3, colour: string, px?: number, o?: { maths?: boolean; light?: boolean; left?: boolean }): void;
  /** A standing sheet of squared paper. */
  page(x0: number, y0: number, x1: number, y1: number, side: number): void;
}

export interface Show {
  /** Seconds into the run, or null while it's parked at the start. */
  t: number | null;
  /** The free numbers may be drawn. While solving, nothing that depends on them can show before the run. */
  known: boolean;
}

export interface Level {
  id: string;
  title: string;
  branch: string;
  /** How hard the maths is, 1 to 5. */
  stars: number;
  world: World;
  after: string | null;
  /** Other levels that have to be done first. */
  also?: string[];
  free: string[];
  vars: Record<string, VarInfo>;
  lines: Line[];
  mission(v: Vals): string;
  /** The mission when every number can change, if it needs different words. */
  openMission?(v: Vals): string;
  dragTip: string;
  /** One or two sentences on how to read the notation. */
  reading: string;
  /** Asked before the numbers go in. The right choice is the level's own lines unless it says otherwise. */
  pick: { ask: string; right: { math?: string[]; why: string }; wrong: Choice[]; extra?: { sym: string; label: string }[] };
  explore: Puzzle & { start: Vals };
  pool: Puzzle[];
  /** Worked solution. All but the last step double as hints. */
  steps(p: Puzzle): string[];
  why: string;
  /** Many different answers win, so near misses can win too. */
  many?: boolean;

  /** The line being bent, evenly spaced in time from start to finish. */
  curve(v: Vals): V3[];
  /** Compare these places instead of the whole curve, where timing is what matters. */
  spots?(v: Vals): V3[];
  /** How far off the preferred line still counts as on it. */
  close?: number;
  curveColour?: Axis;
  /** Leave the curve undrawn: it's already part of the picture. */
  plain?: boolean;
  handle: { at(v: Vals): V3; set(p: V3, v: Vals): Vals; floor?: boolean };
  /** How long the run takes, in game seconds. */
  T(v: Vals): number;
  /** Show the time while it runs. */
  clock?: boolean;
  judge(v: Vals): Verdict;
  /** What the camera has to fit in, as two opposite corners. */
  box(v: Vals): [V3, V3];
  view?: V3;
  /** Where the tick goes. */
  tick?(v: Vals): V3;
  chase?(v: Vals, t: number): { eye: V3; look: V3 };
  draw(k: Kit, v: Vals, s: Show): void;
}

// ---------------------------------------------------------------- numbers

export function fmt(n: number, places = 2): string {
  if (!Number.isFinite(n)) return '–';
  const r = Number(n.toFixed(places));
  return (r === 0 ? '0' : String(r)).replace('-', '\u2212');
}
export const metres = (n: number) => `${fmt(n, 1)} m`;

export function clampVar(info: VarInfo, n: number): number {
  const step = info.step ?? 0.1;
  return Number((Math.round(Math.min(info.max, Math.max(info.min, n)) / step) * step).toFixed(4));
}

export const span = (n: number, f: (i: number) => V3): V3[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** Every letter in a level's formulas with its current number. Later lines can use earlier ones. */
export function symbolValues(level: Level, v: Vals): Vals {
  const out: Vals = {};
  for (const [k, info] of Object.entries(level.vars)) out[info.sym] = v[k];
  for (const l of level.lines) out[l.sym] = solveFor(l.math, out);
  return out;
}

export function meets(goal: Goal, n: number): boolean {
  if (goal.over) return n >= goal.n;
  if (goal.under) return n <= goal.n;
  return Math.abs(n - goal.n) <= (goal.tol ?? 1);
}

export const rightMath = (l: Level) => l.pick.right.math ?? l.lines.map((x) => x.math);

const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Does this curve follow the preferred one? It's the shape that counts, not which numbers made it. */
export function follows(level: Level, v: Vals, ideal: Vals): boolean {
  const limit = level.close ?? 1;
  if (level.spots) {
    const a = level.spots(v), b = level.spots(ideal);
    return a.length === b.length && a.every((p, i) => dist(p, b[i]) <= limit);
  }
  /** Distance from a point to a chain of straight pieces. */
  const off = (p: V3, line: V3[]) => {
    let best = Infinity;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const d = [0, 1, 2].map((j) => b[j] - a[j]);
      const len = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
      const k = len ? Math.min(1, Math.max(0, d.reduce((s, x, j) => s + x * (p[j] - a[j]), 0) / len)) : 0;
      best = Math.min(best, dist(p, [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k]));
    }
    return best;
  };
  const a = level.curve(v), b = level.curve(ideal);
  return a.every((p) => off(p, b) <= limit) && b.every((p) => off(p, a) <= limit);
}

/** Random numbers that come out the same each time, so a picture doesn't flicker as it's redrawn. */
export function dice(seed: number) {
  let a = Math.floor(seed * 7919) + 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- short ways to write a level

export const V = (sym: string, label: string, unit: string, axis: Axis, min: number, max: number, more: Partial<VarInfo> = {}): VarInfo =>
  ({ sym, label, unit, axis, min, max, ...more });

export const L = (sym: string, label: string, unit: string, axis: Axis, math: string, goal?: Line['goal']): Line => {
  parse(math);
  return { sym, label, unit, axis, math, goal };
};

/** Turns "numbers told, numbers to find" pairs into puzzles. */
export const puzzles = (...list: [Vals, Vals][]): Puzzle[] => list.map(([given, answer]) => ({ given, answer }));
