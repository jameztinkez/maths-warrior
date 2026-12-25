// Pieces of picture that several levels share.
import { fmt, metres, span, type Kit, type V3, type Vals, type Verdict } from './core';

export const BALL = 0.5;
export const HIT = 1; // radius of the target circle, metres
const DARK = '#17213f';
const TAU = Math.PI * 2;

export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Where along a curve you are after a share of the time. */
export const along = (pts: V3[], share: number): V3 => {
  const at = Math.min(1, Math.max(0, share)) * (pts.length - 1);
  const i = Math.min(Math.floor(at), pts.length - 2);
  return lerp(pts[i], pts[i + 1], at - i);
};
export const circle = (at: V3, r: number, n = 48): V3[] => span(n, (s) => [at[0] + r * Math.cos(s * TAU), at[1], at[2] + r * Math.sin(s * TAU)]);

// ---------------------------------------------------------------- marks and letters

/** A measuring line with a short bar at each end and its letter in the middle. `bar` is the direction of the bars. */
export function measure(k: Kit, from: V3, to: V3, sym: string, colour: string, bar: V3 = [0, 0, 0.45], lift: V3 = [0, 0, 0]) {
  k.line([from, to], colour, 2.5);
  for (const e of [from, to]) k.line([add(e, bar, -1), add(e, bar)], colour, 2.5);
  k.label(sym, add(lerp(from, to, 0.5), lift), colour, 23, { maths: true });
}

export function arrow(k: Kit, from: V3, to: V3, colour: string, sym?: string, off: V3 = [0, 1.1, 0]) {
  k.line([from, to], colour, 4.5);
  const d = add(to, from, -1);
  if (Math.hypot(...d) > 0.05) k.cone(to, d, 0.32, 0.9, colour);
  if (sym) k.label(sym, add(to, off), colour, 23, { maths: true });
}

/** A target drawn in red pen, on the floor or facing `axis`. */
export function target(k: Kit, at: V3, label = '', r = HIT) {
  const pts = Array.from({ length: 70 }, (_, i): V3 => {
    const a = (i / 62) * TAU + 0.5;
    const s = r + 0.12 + 0.07 * Math.sin(a * 2) + i * 0.002;
    return [at[0] + Math.cos(a) * s, at[1] + 0.07, at[2] + Math.sin(a) * s];
  });
  k.disc([at[0], at[1] + 0.04, at[2]], r, k.pal.pen, { opacity: 0.25 });
  k.line(pts, k.pal.pen, 5);
  if (label) k.label(label, [at[0], at[1], at[2] - 5.2], k.pal.pen, 17);
}

export function flag(k: Kit, x: number, label: string, y = 0) {
  k.rod([x, y, 1.6], [x, y + 5, 1.6], 0.1, k.pal.ink);
  k.box([x + 1.35, y + 4.2, 1.6], [2.6, 1.5, 0.08], k.pal.pen);
  k.line([[x, y + 0.06, 1.6], [x, y + 0.06, -1.6]], k.pal.pen, 5);
  k.label(label, [x + 1.35, y + 6, 1.6], k.pal.pen, 17);
}

/** Numbers along the floor. */
export function floorScale(k: Kit, to: number, side = -3, from = 0) {
  k.line([[from, 0.05, 0], [to, 0.05, 0]], k.pal.x, 2);
  const step = to - from > 45 ? 10 : 5;
  for (let x = Math.ceil(from / step) * step; x <= to; x += step) k.label(String(x), [x, 0, side], k.pal.x, 14, { light: true });
}

// ---------------------------------------------------------------- things

/** The nose of the car is at x, which is the point we measure. */
export function car(k: Kit, x: number, y = 0, side = 0) {
  k.box([x - 1.7, y + 0.85, side], [3.4, 0.8, 1.5], k.pal.mark);
  k.box([x - 2, y + 1.6, side], [1.5, 0.75, 1.3], k.pal.face);
  for (const dx of [-0.7, -2.7]) for (const dz of [-0.65, 0.65]) k.rod([x + dx, y + 0.45, side + dz], [x + dx, y + 0.45, side + dz * 1.46], 0.45, '#39435f');
}

/** A crumpled paper ball. */
export const paper = (k: Kit, at: V3, r = BALL * 1.1) => {
  k.ball(at, r, '#ffffff');
  for (const [a, b] of [[0.4, 1], [1.9, -0.7], [3.4, 0.5]]) k.line(span(10, (s): V3 => {
    const u = a + s * 2.2, w = b * Math.sin(s * 5);
    return [at[0] + r * 1.01 * Math.cos(u) * Math.cos(w), at[1] + r * 1.01 * Math.sin(w), at[2] + r * 1.01 * Math.sin(u) * Math.cos(w)];
  }), k.pal === undefined ? DARK : '#8b97b5', 1);
};

export function cannon(k: Kit, y = 0) {
  k.box([-0.4, y + 0.25, 0], [1.6, 0.5, 1.6], k.pal.face);
  k.rod([-1.1, y + 0.05, 0], [0.3, y + 1.45, 0], 0.66, k.pal.mark);
}

/** A paper plane pointing along `dir`. */
export function plane(k: Kit, at: V3, dir: V3 = [1, 0, 0], size = 1) {
  const len = Math.hypot(...dir) || 1;
  const f: V3 = [dir[0] / len, dir[1] / len, dir[2] / len];
  const flat = Math.hypot(f[0], f[2]) || 1;
  const left: V3 = [-f[2] / flat, 0, f[0] / flat];
  const up: V3 = [-f[0] * f[1] / flat, flat, -f[2] * f[1] / flat];
  const at3 = (a: number, b: number, c: number): V3 => add(add(add(at, f, a * size), left, b * size), up, c * size);
  const nose = at3(1.3, 0, 0), tl = at3(-1, 0.95, 0.22), tr = at3(-1, -0.95, 0.22), ml = at3(-1, 0.14, 0.16), mr = at3(-1, -0.14, 0.16), keel = at3(-1, 0, -0.42);
  for (const [a, b, c] of [[nose, tl, ml], [nose, tr, mr], [nose, ml, keel], [nose, mr, keel]] as V3[][]) {
    k.strip([a, a], [b, c], '#ffffff', 1);
    k.line([a, b, c, a], DARK, 1.5);
  }
}

export function rocket(k: Kit, at: V3, dir: V3, fire = 0, size = 1) {
  const len = Math.hypot(...dir) || 1;
  const f: V3 = [dir[0] / len, dir[1] / len, dir[2] / len];
  k.rod(add(at, f, -0.9 * size), add(at, f, 0.6 * size), 0.42 * size, '#ffffff');
  k.cone(add(at, f, 1.05 * size), f, 0.42 * size, 0.9 * size, k.pal.pen);
  if (fire > 0) k.cone(add(at, f, (-0.95 - fire * 0.6) * size), add([0, 0, 0], f, -1), 0.32 * size, 1.2 * fire * size, k.pal.mark);
}

const LAND = ['#4e9b7f', '#d08a4e', '#8d7bd0', '#c9a24a'];
export function planet(k: Kit, at: V3, r: number, kind = 0, name = '') {
  k.ball(at, r, LAND[kind % 4]);
  for (const [lat, w] of [[0.45, 0.2], [-0.2, 0.25], [-0.7, 0.12]]) {
    const y = r * Math.sin(lat), c = r * Math.cos(lat) * 1.01;
    k.line(span(40, (s) => [at[0] + c * Math.cos(s * TAU), at[1] + y + r * 0.04 * Math.sin(s * TAU * 5), at[2] + c * Math.sin(s * TAU)]), '#ffffff', 1 + w * 6, { opacity: 0.35 });
  }
  if (name) k.label(name, [at[0], at[1] + r + 1, at[2]], k.pal.ink, 15);
}

/** Water filling a box. */
export function tank(k: Kit, x0: number, x1: number, side: number, depth: number, tall: number, y = 0) {
  const w = x1 - x0, mid = (x0 + x1) / 2;
  if (depth > 0.01) k.box([mid, y + depth / 2, side], [w - 0.1, depth, w - 0.1], k.pal.water, { opacity: 0.6 });
  for (const a of [x0, x1]) for (const b of [-w / 2, w / 2]) k.line([[a, y, side + b], [a, y + tall, side + b]], k.pal.ink, 2);
  for (const h of [0, tall]) k.line([[x0, y + h, side - w / 2], [x1, y + h, side - w / 2], [x1, y + h, side + w / 2], [x0, y + h, side + w / 2], [x0, y + h, side - w / 2]], k.pal.ink, 2);
}

// ---------------------------------------------------------------- throwing

export const airTime = (v: Vals) => (2 * v.vy) / v.g;
export const flight = (v: Vals, t: number): V3 => [v.vx * t, Math.max(0, v.vy * t - 0.5 * v.g * t * t) + BALL, 0];
export const flightCurve = (v: Vals): V3[] => span(120, (s) => flight(v, airTime(v) * s));
export const peak = (v: Vals) => (v.vy * v.vy) / (2 * v.g);

export function judgeLanding(land: number, d: number, tol = HIT, side = -1.7): Verdict {
  const diff = land - d;
  if (Math.abs(diff) <= tol) return { ok: true, text: 'In the circle.' };
  const label = `${metres(Math.abs(diff))} ${diff < 0 ? 'short' : 'too far'}`;
  return { ok: false, text: `Landed ${metres(land)} away. That's ${label}.`, gap: { from: [land, 0.1, side], to: [d, 0.1, side], label } };
}

/** The throwing corner: squared paper behind, a scale each way, and the launcher. */
export function throwScene(k: Kit, wide: number, tall: number) {
  const right = Math.ceil((wide * 1.18) / 5) * 5, top = Math.ceil((tall * 1.25) / 5) * 5;
  k.page(-5, 0, right + 5, top, 4);
  floorScale(k, right);
  k.line([[0, 0, 3.9], [0, top, 3.9]], k.pal.y, 2);
  const step = top > 25 ? 10 : 5;
  for (let y = step; y <= top; y += step) k.label(String(y), [-1.6, y, 3.9], k.pal.y, 14, { light: true });
  cannon(k);
}

/** The speeds as arrows, and the distance on the floor. */
export function throwLetters(k: Kit, v: Vals, end: number) {
  measure(k, [0, 0.08, -2], [end, 0.08, -2], 'd', k.pal.x);
  arrow(k, [0, BALL, 0], [v.vx * 0.4, BALL, 0], k.pal.x, 'v_x', [0.6, 1.1, 0]);
  arrow(k, [0, BALL, 0], [0, BALL + v.vy * 0.4, 0], k.pal.y, 'v_y', [-1.3, 0, 0]);
}

/** One dot per second, so you can see the speed in the spacing. */
export function seconds(k: Kit, at: (t: number) => V3, T: number, named = false) {
  for (let s = 1; s <= Math.min(T, 40) + 1e-6; s++) {
    const p = at(s);
    k.ball(p, 0.32, k.pal.ink, { flat: true });
    if (named) k.label(`${s} s`, [p[0], p[1] + 2.5, p[2]], k.pal.ink, 15);
  }
}

// ---------------------------------------------------------------- graphs

/** Round steps for the numbers on an axis. */
function step(range: number) {
  const raw = range / 5, p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw * 0.99)!;
}

export interface GraphInfo {
  x: [number, number]; y: [number, number];
  /** The letter on each axis, then what it means. */
  xs: string; ys: string; xl?: string; yl?: string;
  w?: number; h?: number; side?: number;
}

/** A graph drawn on a standing sheet, with real numbers on the axes. */
export class Graph {
  readonly w: number; readonly h: number; readonly side: number;
  private base = 1.8;
  constructor(readonly o: GraphInfo) { this.w = o.w ?? 34; this.h = o.h ?? 17; this.side = o.side ?? 2; }

  /** A place on the sheet. Values far off it stop just past the edge. */
  at = (x: number, y: number, front = 0.08): V3 => {
    const { x: [x0, x1], y: [y0, y1] } = this.o;
    const lim = (n: number) => Math.min(1.1, Math.max(-0.06, Number.isFinite(n) ? n : 0));
    return [lim((x - x0) / (x1 - x0)) * this.w, this.base + lim((y - y0) / (y1 - y0)) * this.h, this.side - front];
  };
  back(p: V3): [number, number] {
    const { x: [x0, x1], y: [y0, y1] } = this.o;
    return [x0 + (p[0] / this.w) * (x1 - x0), y0 + ((p[1] - this.base) / this.h) * (y1 - y0)];
  }
  /** Points of y = f(x) between two x values. */
  plot(f: (x: number) => number, from = this.o.x[0], to = this.o.x[1], n = 80): V3[] {
    return span(n, (s) => this.at(from + (to - from) * s, f(from + (to - from) * s)));
  }
  box(front = 6): [V3, V3] { return [[-3.5, 0, this.side], [this.w + 3, this.base + this.h + 2, this.side - front]]; }

  draw(k: Kit) {
    const { x: [x0, x1], y: [y0, y1], xs, ys, xl, yl } = this.o;
    const { w, h, base, side, at } = this;
    k.page(-1, base - 1, Math.ceil(w) + 1, base + h + 1, side);
    for (const x of [1, w - 1]) k.rod([x, 0, side + 0.3], [x, base + h, side + 0.3], 0.18, k.pal.soft);
    const zeroY = y0 < 0 && y1 > 0 ? 0 : y0, zeroX = x0 < 0 && x1 > 0 ? 0 : x0;
    k.line([at(x0, zeroY), at(x1, zeroY)], k.pal.x, 2.5);
    k.line([at(zeroX, y0), at(zeroX, y1)], k.pal.y, 2.5);
    const sx = step(x1 - x0), sy = step(y1 - y0);
    for (let x = Math.ceil(x0 / sx - 1e-9) * sx; x <= x1 + 1e-9; x += sx) {
      const p = at(x, y0);
      k.line([[p[0], at(0, zeroY)[1] - 0.2, p[2]], [p[0], at(0, zeroY)[1] + 0.2, p[2]]], k.pal.x, 2);
      k.label(fmt(x, 3), [p[0], base - 0.75, p[2]], k.pal.x, 14, { light: true });
    }
    for (let y = Math.ceil(y0 / sy - 1e-9) * sy; y <= y1 + 1e-9; y += sy) {
      const p = at(x0, y);
      k.label(fmt(y, 3), [-1.3, p[1], p[2]], k.pal.y, 14, { light: true });
    }
    k.label(xs, [w + 1.6, at(0, zeroY)[1], side - 0.1], k.pal.x, 23, { maths: true });
    k.label(ys, [at(zeroX, 0)[0], base + h + 1.5, side - 0.1], k.pal.y, 23, { maths: true });
    if (xl) k.label(xl, [w / 2, base - 1.55, side - 0.4], k.pal.x, 13, { light: true });
    if (yl) k.label(yl, [at(zeroX, 0)[0] + 1, base + h + 1.5, side - 0.1], k.pal.y, 13, { light: true, left: true });
  }

  /** A red line to hit, across at a height or up at a place. */
  goalY(k: Kit, y: number, label: string) {
    k.line([this.at(this.o.x[0], y), this.at(this.o.x[1], y)], k.pal.pen, 3);
    k.label(label, add(this.at(this.o.x[1], y), [-0.2, 0.75, 0]), k.pal.pen, 15);
  }
  /** Dotted lines from a point back to both axes. */
  drop(k: Kit, x: number, y: number, colour = k.pal.ink) {
    const { x: [x0], y: [y0] } = this.o;
    k.line([this.at(x, Math.max(y0, 0)), this.at(x, y), this.at(Math.max(x0, 0), y)], colour, 1.8, { dash: true });
    k.ball(this.at(x, y, 0.1), 0.36, colour, { flat: true });
  }
}

/** Compare a number with the one that was wanted. */
export function check(got: number, want: number, tol: number, says: { ok: string; low: string; high: string }, at?: (n: number) => V3): Verdict {
  const diff = got - want;
  if (Math.abs(diff) <= tol) return { ok: true, text: says.ok };
  const label = `${fmt(Math.abs(diff))} too ${diff < 0 ? 'low' : 'high'}`;
  return { ok: false, text: diff < 0 ? says.low : says.high, gap: at && { from: at(got), to: at(want), label } };
}
