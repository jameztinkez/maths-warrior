import { L, V, fmt, metres, puzzles, span, type Kit, type Level, type Show, type V3, type Vals, type Verdict } from '../core';
import {
  BALL, Graph, HIT, add, airTime, arrow, car, check, flag, flight, flightCurve, floorScale, judgeLanding, measure, paper, peak, seconds, target, throwLetters, throwScene,
} from '../scenes';

const G = V('g', 'gravity', 'm/s²', 'none', 1, 25);
const VX = V('v_x', 'sideways speed', 'm/s', 'x', 1, 30);
const VY = V('v_y', 'up speed', 'm/s', 'y', 1, 25);
const goalD = (v: Vals) => ({ n: v.d });

// ---------------------------------------------------------------- driving

/** Everything the car levels share. `x` says how far along the car is after t seconds. */
function road(x: (v: Vals, t: number) => number) {
  return {
    world: 'desk' as const,
    clock: true,
    curveColour: 'x' as const,
    T: (v: Vals) => v.t,
    curve: (v: Vals): V3[] => span(60, (s) => [x(v, v.t * s), 0.12, 0]),
    spots: (v: Vals): V3[] => [...Array.from({ length: Math.floor(v.t + 1e-6) }, (_, i): V3 => [x(v, i + 1), 0, 0]), [x(v, v.t), 0, 0]],
    judge(v: Vals): Verdict {
      const end = x(v, v.t), diff = end - v.d;
      if (Math.abs(diff) <= HIT) return { ok: true, text: `At the flag, right on ${fmt(v.t)} seconds.` };
      const label = `${metres(Math.abs(diff))} ${diff < 0 ? 'short' : 'too far'}`;
      return { ok: false, text: `After ${fmt(v.t)} seconds the car had gone ${metres(end)}. That's ${label}.`, gap: { from: [end, 0.1, -1.7], to: [v.d, 0.1, -1.7], label } };
    },
    box: (v: Vals): [V3, V3] => [[-4, -1, 2], [v.d * 1.18 + 2, 7, -3]],
    view: [-0.35, 0.5, -1] as V3,
    tick: (v: Vals): V3 => [v.d + 5.5, 1, 0],
    draw(k: Kit, v: Vals, s: Show) {
      floorScale(k, Math.ceil((v.d * 1.18) / 5) * 5);
      flag(k, v.d, `${fmt(v.d)} m`);
      car(k, s.t === null ? 0 : x(v, s.t));
      if (!s.known) return;
      seconds(k, (t) => [x(v, t), 0.12, 0], v.t, true);
      measure(k, [0, 0.08, -2], [x(v, v.t), 0.08, -2], 'd', k.pal.x);
    },
  };
}

const dash: Level = {
  ...road((v, t) => 0.5 * v.a * t * t),
  id: 'dash', title: 'Speed up', branch: 'start', stars: 1, after: null,
  free: ['a'],
  vars: { a: V('a', 'acceleration', 'm/s²', 'x', 0.5, 12), t: V('t', 'time', 's', 'none', 0.5, 6) },
  mission: (v) => `The car starts from a stop. Get it to the ${fmt(v.d)} m flag in exactly ${fmt(v.t)} seconds.`,
  openMission: (v) => `The car starts from a stop. Get it to the ${fmt(v.d)} m flag.`,
  dragTip: 'Drag the round handle along the road.',
  lines: [L('d', 'distance', 'm', 'x', 'd = {1|2} * a * t^2', goalD)],
  reading: 'Letters side by side are multiplied. The small 2 means times itself, so t² is t × t.',
  handle: { at: (v) => [0.5 * v.a * v.t * v.t, 0.12, 0], set: (p, v) => ({ a: (2 * p[0]) / (v.t * v.t) }) },
  explore: { given: { t: 3, d: 36 }, answer: { a: 8 }, start: { a: 2 } },
  pool: puzzles([{ t: 3, d: 45 }, { a: 10 }], [{ t: 4, d: 40 }, { a: 5 }], [{ t: 4, d: 24 }, { a: 3 }], [{ t: 5, d: 50 }, { a: 4 }], [{ t: 3, d: 27 }, { a: 6 }], [{ t: 4, d: 56 }, { a: 7 }]),
  steps: ({ given: { t, d }, answer: { a } }) => [
    `Do the part you know first: ${t}² is ${t * t}, and half of that is ${fmt((t * t) / 2)}.`,
    `So ${d} = ${fmt((t * t) / 2)} × a. To undo a times, divide.`,
    `${d} ÷ ${fmt((t * t) / 2)} = ${fmt(a)}, so a = ${fmt(a)}`,
  ],
  pick: {
    ask: 'The car keeps getting faster. Which formula gives how far it goes?',
    right: { why: 't is squared because more time means more speed, and longer to use it.' },
    wrong: [
      { math: ['d = a * t'], why: 'That gives how fast the car is going at the end, not how far it went.' },
      { math: ['d = v * t'], why: 'That only works when the speed stays the same. This car starts from a stop and keeps getting faster.' },
    ],
    extra: [{ sym: 'v', label: 'speed' }],
  },
  why: 'Look at the dots, one for each second. They spread out because the car gets faster all the time.',
};

const cruise: Level = {
  ...road((v, t) => v.v * t),
  id: 'cruise', title: 'Steady cruise', branch: 'motion', stars: 1, after: 'throw',
  free: ['v'],
  vars: { v: V('v', 'speed', 'm/s', 'x', 0.5, 20), t: V('t', 'time', 's', 'none', 0.5, 8) },
  mission: (v) => `This car keeps one steady speed. Reach the ${fmt(v.d)} m flag in exactly ${fmt(v.t)} seconds.`,
  openMission: (v) => `This car keeps one steady speed. Get it to the ${fmt(v.d)} m flag.`,
  dragTip: 'Drag the round handle along the road.',
  lines: [L('d', 'distance', 'm', 'x', 'd = v * t', goalD)],
  reading: 'A speed of 6 m/s means 6 metres every second. The slash is said "per".',
  handle: { at: (v) => [v.v * v.t, 0.12, 0], set: (p, v) => ({ v: p[0] / v.t }) },
  explore: { given: { t: 4, d: 32 }, answer: { v: 8 }, start: { v: 3 } },
  pool: puzzles([{ t: 5, d: 30 }, { v: 6 }], [{ t: 3, d: 36 }, { v: 12 }], [{ t: 4, d: 28 }, { v: 7 }], [{ t: 6, d: 42 }, { v: 7 }], [{ t: 3, d: 45 }, { v: 15 }], [{ t: 5, d: 45 }, { v: 9 }]),
  steps: ({ given: { t, d }, answer: { v } }) => [
    `The speed is how far it goes in one second. It has ${t} seconds for ${d} m.`,
    `So share ${d} m between ${t} seconds.`,
    `${d} ÷ ${t} = ${fmt(v)}, so v = ${fmt(v)}`,
  ],
  pick: {
    ask: 'The speed never changes. Which formula gives how far the car goes?',
    right: { why: 'Each second adds the same distance, so you multiply.' },
    wrong: [
      { math: ['d = {v|t}'], why: 'That would mean driving for longer gets you less far.' },
      { math: ['d = v + t'], why: 'Metres per second and seconds are different things, so adding them means nothing.' },
    ],
  },
  why: 'The dots are evenly spaced this time. Steady speed means the same distance every second.',
};

const rolling: Level = {
  ...road((v, t) => v.u * t + 0.5 * v.a * t * t),
  id: 'rolling', title: 'Rolling start', branch: 'motion', stars: 2, after: 'cruise',
  free: ['a'],
  vars: { a: V('a', 'acceleration', 'm/s²', 'x', 0, 10), u: V('u', 'starting speed', 'm/s', 'x', 0, 12), t: V('t', 'time', 's', 'none', 0.5, 6) },
  mission: (v) => `The car is already doing ${fmt(v.u)} m/s. Speed up to reach the ${fmt(v.d)} m flag in exactly ${fmt(v.t)} seconds.`,
  openMission: (v) => `The car is already moving when it speeds up. Get it to the ${fmt(v.d)} m flag.`,
  dragTip: 'Drag the round handle along the road.',
  lines: [L('d', 'distance', 'm', 'x', 'd = u * t + {1|2} * a * t^2', goalD)],
  reading: 'Two formulas you know, added together: the steady part, then the extra from speeding up. Do the times before the plus.',
  handle: { at: (v) => [v.u * v.t + 0.5 * v.a * v.t * v.t, 0.12, 0], set: (p, v) => ({ a: (2 * (p[0] - v.u * v.t)) / (v.t * v.t) }) },
  explore: { given: { u: 4, t: 4, d: 40 }, answer: { a: 3 }, start: { a: 1 } },
  pool: puzzles([{ u: 5, t: 4, d: 36 }, { a: 2 }], [{ u: 2, t: 4, d: 48 }, { a: 5 }], [{ u: 6, t: 5, d: 55 }, { a: 2 }], [{ u: 2, t: 5, d: 60 }, { a: 4 }], [{ u: 7, t: 3, d: 48 }, { a: 6 }], [{ u: 3, t: 6, d: 54 }, { a: 2 }]),
  steps: ({ given: { u, t, d }, answer: { a } }) => [
    `Start with the steady part: ${u} × ${t} = ${u * t} m.`,
    `That leaves ${d} \u2212 ${u * t} = ${d - u * t} m for speeding up, and half of ${t}² is ${fmt((t * t) / 2)}.`,
    `${d - u * t} ÷ ${fmt((t * t) / 2)} = ${fmt(a)}, so a = ${fmt(a)}`,
  ],
  pick: {
    ask: 'The car is already moving, then it speeds up. How far does it go?',
    right: { why: 'The first part is what it would do anyway. The second part is the extra.' },
    wrong: [
      { math: ['d = {1|2} * a * t^2'], why: 'That forgets the car was already moving.' },
      { math: ['d = u * t + a * t^2'], why: 'The extra speed builds up slowly, so on average you only get half of it. The ½ is missing.' },
    ],
  },
  why: 'Speeds and distances add up. That is why one long formula can be read as two short ones.',
};

const stopAt = (v: Vals) => (-v.u * v.u) / (2 * v.a);
const brake: Level = {
  id: 'brake', title: 'Emergency stop', branch: 'motion', stars: 2, after: 'rolling', world: 'desk',
  free: ['a'],
  vars: { a: V('a', 'acceleration', 'm/s²', 'x', -15, -0.5), u: V('u', 'starting speed', 'm/s', 'x', 1, 25) },
  mission: (v) => `You're doing ${fmt(v.u)} m/s and the desk runs out. Stop on the red line, ${fmt(v.d)} m away.`,
  openMission: (v) => `The desk runs out. Stop on the red line, ${fmt(v.d)} m away.`,
  dragTip: 'Drag the round handle to where the car should stop.',
  lines: [L('d', 'stopping distance', 'm', 'x', 'd = {0^2 - u^2|2 * a}', goalD)],
  reading: 'This is v² = u² + 2ad turned round to give d. The 0 is the final speed. Braking is a minus acceleration, and a minus divided by a minus is a plus.',
  handle: { at: (v) => [stopAt(v), 0.12, 0], set: (p, v) => ({ a: (-v.u * v.u) / (2 * Math.max(0.5, p[0])) }) },
  explore: { given: { u: 12, d: 24 }, answer: { a: -3 }, start: { a: -10 } },
  pool: puzzles([{ u: 12, d: 18 }, { a: -4 }], [{ u: 10, d: 25 }, { a: -2 }], [{ u: 20, d: 40 }, { a: -5 }], [{ u: 16, d: 32 }, { a: -4 }], [{ u: 18, d: 27 }, { a: -6 }], [{ u: 14, d: 14 }, { a: -7 }]),
  steps: ({ given: { u, d }, answer: { a } }) => [
    `The top is 0² \u2212 ${u}² = \u2212${u * u}.`,
    `So ${d} = \u2212${u * u} ÷ (2 × a). That means 2 × a = \u2212${u * u} ÷ ${d} = \u2212${fmt((u * u) / d)}.`,
    `Half of \u2212${fmt((u * u) / d)} is ${fmt(a)}, so a = ${fmt(a)}`,
  ],
  pick: {
    ask: 'The car brakes until its speed is 0. Which formula gives how far it takes to stop?',
    right: { why: 'The speed is squared, so going twice as fast takes four times as far to stop.' },
    wrong: [
      { math: ['d = {0 - u|2 * a}'], why: 'Without the squares, twice the speed would only take twice as far. Real cars need four times as far.' },
      { math: ['d = {0^2 - u^2|a}'], why: 'The 2 is missing, so this says it takes twice as far as it really does.' },
    ],
  },
  why: 'Twice the speed, four times the stopping distance. That is why speed limits matter.',
  curveColour: 'x', clock: true,
  T: (v) => -v.u / v.a,
  curve: (v) => span(60, (s) => [v.u * (-v.u / v.a) * s * (1 - s / 2), 0.12, 0]),
  spots: (v) => {
    const T = -v.u / v.a;
    return [...Array.from({ length: Math.floor(T + 1e-6) }, (_, i): V3 => [v.u * (i + 1) + 0.5 * v.a * (i + 1) ** 2, 0, 0]), [stopAt(v), 0, 0]];
  },
  judge(v) {
    const end = stopAt(v), diff = end - v.d;
    if (Math.abs(diff) <= HIT) return { ok: true, text: 'Stopped on the line.' };
    const label = `${metres(Math.abs(diff))} ${diff < 0 ? 'early' : 'too far'}`;
    if (diff < 0) return { ok: false, text: `Stopped after ${metres(end)}. That's ${label}.`, gap: { from: [end, 0.1, -1.7], to: [v.d, 0.1, -1.7], label } };
    return { ok: false, text: `Off the edge. That braking needs ${metres(end)} to stop.` };
  },
  box: (v) => [[-4, -1, 3], [v.d + 9, 11, -3]],
  view: [-0.35, 0.5, -1],
  tick: (v) => [v.d + 1, 9, 0],
  draw(k, v, s) {
    const H = 4, edge = v.d + 2.5;
    // The desk is raised, so there's something to fall off.
    k.box([(edge - 6) / 2, H / 2 - 0.02, 0], [edge + 6, H - 0.1, 7], k.pal.face);
    k.line([[0, H + 0.03, 0], [edge, H + 0.03, 0]], k.pal.x, 2);
    for (let x = 0; x <= v.d; x += 5) k.label(String(x), [x, H, -3], k.pal.x, 14, { light: true });
    k.line([[v.d, H + 0.05, 2.5], [v.d, H + 0.05, -2.5]], k.pal.pen, 6);
    k.label(`${fmt(v.d)} m`, [v.d, H + 4.4, 2.5], k.pal.pen, 17);
    const t = s.t ?? 0;
    const x = v.u * t + 0.5 * v.a * t * t;
    const off = Math.max(0, x - edge - 0.5);
    car(k, x, Math.max(0, H - 0.05 * off * off));
    if (!s.known) return;
    measure(k, [0, H + 0.05, -2], [stopAt(v), H + 0.05, -2], 'd', k.pal.x);
  },
};
// The road sits on top of the desk, so lift the curve and everything measured on it.
{
  const up = (p: V3): V3 => add(p, [0, 4, 0]);
  const { curve, spots, judge, handle } = brake;
  brake.curve = (v) => curve(v).map(up);
  brake.spots = (v) => spots!(v).map(up);
  brake.judge = (v) => {
    const r = judge(v);
    return r.gap ? { ...r, gap: { ...r.gap, from: up(r.gap.from), to: up(r.gap.to) } } : r;
  };
  brake.handle = { at: (v) => up(handle.at(v)), set: handle.set };
}

// ---------------------------------------------------------------- throwing

export const airLine = L('t', 'time in the air', 's', 'none', 't = {2 * v_y|g}');
export const distanceLine = L('d', 'distance', 'm', 'x', 'd = v_x * t', goalD);

/** Everything the paper ball levels share. */
export const throwing = {
  world: 'desk' as const,
  clock: true,
  curveColour: 'y' as const,
  T: airTime,
  curve: flightCurve,
  judge: (v: Vals): Verdict => judgeLanding(v.vx * airTime(v), v.d),
  box: (v: Vals): [V3, V3] => [[-4, -1, 2], [v.d * 1.18 + 2, Math.max(peak(v), v.wall ?? 0, 6) * 1.22 + 2, -3]],
  tick: (v: Vals): V3 => [v.d + 4.5, 1, 0],
};
/** How tall the paper behind needs to be. It mustn't give the answer away, so it only comes in a few sizes. */
export const tallFor = (v: Vals) => (v.wall ?? 0) > 18 ? 32 : 20;

export function drawThrow(k: Kit, v: Vals, s: Show, tall = tallFor(v)) {
  throwScene(k, v.d, tall);
  target(k, [v.d, 0, 0], `${fmt(v.d)} m`);
  paper(k, s.t === null ? [0, 1.6, 0] : flight(v, s.t));
  if (!s.known) return;
  seconds(k, (t) => flight(v, t), airTime(v));
  throwLetters(k, v, v.vx * airTime(v));
}

export const topHandle: Level['handle'] = {
  at: (v) => [(v.vx * v.vy) / v.g, peak(v) + BALL, 0],
  set: (p, v) => {
    const vy = Math.sqrt(2 * v.g * Math.max(0.05, p[1] - BALL));
    return { vy, vx: (p[0] * v.g) / vy };
  },
};

const first: Level = {
  ...throwing,
  id: 'throw', title: 'First throw', branch: 'start', stars: 1, after: 'dash',
  free: ['vx'],
  vars: { vx: VX, vy: VY, g: G },
  mission: (v) => `Land the paper ball in the circle, ${fmt(v.d)} m away.`,
  dragTip: 'Drag the round handle where the ball lands.',
  lines: [airLine, distanceLine],
  reading: 'A line with one number over another means divide. The small letter is a label: v_x is speed sideways, and v_y is speed upwards.',
  handle: { at: (v) => [v.vx * airTime(v), BALL, 0], set: (p, v) => ({ vx: p[0] / airTime(v) }) },
  explore: { given: { vy: 10, g: 10, d: 24 }, answer: { vx: 12 }, start: { vx: 5 } },
  pool: puzzles([{ vy: 10, g: 10, d: 30 }, { vx: 15 }], [{ vy: 15, g: 10, d: 36 }, { vx: 12 }], [{ vy: 20, g: 10, d: 32 }, { vx: 8 }], [{ vy: 15, g: 10, d: 27 }, { vx: 9 }], [{ vy: 25, g: 10, d: 35 }, { vx: 7 }]),
  steps: ({ given: { vy, g, d }, answer: { vx } }) => [
    `Find t first: 2 × ${vy} ÷ ${g} = ${fmt((2 * vy) / g)} seconds.`,
    `So ${d} = v_x × ${fmt((2 * vy) / g)}. To undo a times, divide.`,
    `${d} ÷ ${fmt((2 * vy) / g)} = ${fmt(vx)}`,
  ],
  pick: {
    ask: 'Which steps tell you where the ball lands?',
    right: { why: 'Up speed sets how long it flies. Sideways speed sets how far it gets in that time.' },
    wrong: [
      { math: ['t = {v_y|g}', 'd = v_x * t'], why: 'That time only gets the ball to the top. It takes just as long to come back down, so you need the 2.' },
      { math: ['t = {2 * v_y|g}', 'd = v_y * t'], why: 'The time is right, but up speed only lifts the ball. Sideways speed is what carries it along.' },
    ],
  },
  why: 'Going up and going sideways are separate. Gravity only changes the up part, so the sideways speed never changes.',
  draw: (k, v, s) => drawThrow(k, v, s, 32),
};

const WALL_HALF = 0.75;
const wall: Level = {
  ...throwing,
  id: 'wall', title: 'Over the books', branch: 'start', stars: 2, after: 'throw', many: true,
  free: ['vy', 'vx'],
  vars: { vx: VX, vy: VY, g: G },
  mission: (v) => `Clear the ${fmt(v.wall)} m stack of books and land in the circle, ${fmt(v.d)} m away.`,
  dragTip: 'Drag the top of the throw. Lots of throws reach the circle, but which ones clear the books?',
  lines: [L('h', 'top height', 'm', 'y', 'h = {v_y^2|2 * g}', (v) => ({ n: v.wall, over: true })), airLine, distanceLine],
  reading: 'The formulas work as a chain. The up speed you choose sets h and t, and then t goes into the last line.',
  handle: topHandle,
  explore: { given: { g: 10, d: 30, wall: 12 }, answer: { vy: 20, vx: 7.5 }, start: { vy: 10, vx: 15 } },
  pool: puzzles([{ g: 10, d: 36, wall: 16 }, { vy: 20, vx: 9 }], [{ g: 10, d: 24, wall: 9 }, { vy: 15, vx: 8 }], [{ g: 10, d: 32, wall: 17 }, { vy: 20, vx: 8 }], [{ g: 10, d: 45, wall: 8 }, { vy: 15, vx: 15 }], [{ g: 10, d: 50, wall: 26 }, { vy: 25, vx: 10 }]),
  steps: ({ given: { g, d, wall }, answer: { vy, vx } }) => [
    `Pick an up speed that gets over ${wall} m. Try a few: 10 gives 5 m, 15 gives 11.25 m, 20 gives 20 m.`,
    `Now find the time in the air from the up speed you picked, then divide ${d} by it.`,
    `One answer: up speed ${vy} reaches ${fmt((vy * vy) / (2 * g))} m and stays up ${fmt((2 * vy) / g)} s. Then ${d} ÷ ${fmt((2 * vy) / g)} = ${fmt(vx)} sideways.`,
  ],
  pick: {
    ask: 'You need to clear the books first. Which formula gives the top height?',
    right: { math: ['h = {v_y^2|2 * g}'], why: 'Up speed is squared, so throwing up twice as fast goes four times as high.' },
    wrong: [
      { math: ['h = v_y * t'], why: 'That would be right if gravity never slowed the ball down. It would just keep climbing.' },
      { math: ['h = {v_x * v_y|g}'], why: 'That gives how far along the top is, not how high. Sideways speed never changes the height.' },
    ],
  },
  why: 'There are lots of right answers. A higher throw stays up longer, so it needs less sideways speed.',
  judge(v) {
    const T = airTime(v);
    for (let i = 0; i <= 800; i++) {
      const [x, y] = flight(v, (T * i) / 800);
      if (Math.abs(x - v.d / 2) < WALL_HALF + BALL && y - BALL * 1.5 < v.wall) {
        return { ok: false, stopT: (T * i) / 800, text: `Hit the books ${metres(y - BALL)} up. The stack is ${metres(v.wall)} high.` };
      }
    }
    return throwing.judge(v);
  },
  draw(k, v, s) {
    drawThrow(k, v, s);
    const colours = ['#3f6fd9', '#f2f0ea', '#d9605a', '#f0c93c', '#4e9b7f'];
    const n = Math.max(4, Math.round(v.wall / 1.8)), h = v.wall / n;
    for (let i = 0; i < n; i++) k.box([v.d / 2, h * (i + 0.5), 0], [WALL_HALF * 2, h, 5.4 + ((i * 7) % 5) * 0.2], colours[(i * 3) % 5]);
    k.label(`${fmt(v.wall)} m high`, [v.d / 2 + WALL_HALF + 0.3, v.wall * 0.72, -2.9], k.pal.ink, 16, { left: true });
    if (!s.known) return;
    const [x, y] = topHandle.at(v);
    k.line([[0, y, 3.85], [x, y, 0]], k.pal.y, 2, { dash: true });
    k.label('h', [1.4, y + 1, 3.85], k.pal.y, 23, { maths: true });
  },
};

const split = (v: Vals): Vals => ({ ...v, vx: v.v * Math.cos((v.θ * Math.PI) / 180), vy: v.v * Math.sin((v.θ * Math.PI) / 180) });
const SPEED = V('v', 'throwing speed', 'm/s', 'y', 2, 32);
const ANGLE = V('θ', 'angle (theta)', '°', 'none', 5, 85, { step: 1 });
/** Angles as the player thinks of them: a speed and a slope, not two speeds. */
const angled = {
  ...throwing,
  T: (v: Vals) => airTime(split(v)),
  curve: (v: Vals) => flightCurve(split(v)),
  judge: (v: Vals) => throwing.judge(split(v)),
  box: (v: Vals) => throwing.box(split(v)),
  draw(k: Kit, v: Vals, s: Show) {
    const w = split(v);
    throwScene(k, v.d, 32);
    target(k, [v.d, 0, 0], `${fmt(v.d)} m`);
    paper(k, s.t === null ? [0, 1.6, 0] : flight(w, s.t));
    if (!s.known) return;
    seconds(k, (t) => flight(w, t), airTime(w));
    measure(k, [0, 0.08, -2], [w.vx * airTime(w), 0.08, -2], 'd', k.pal.x);
    const tip: V3 = [w.vx * 0.4, BALL + w.vy * 0.4, 0];
    arrow(k, [0, BALL, 0], tip, k.pal.ink, 'v', [0.3, 1.2, 0]);
    k.line([[0, BALL, 0], [tip[0], BALL, 0]], k.pal.x, 4);
    k.line([[tip[0], BALL, 0], tip], k.pal.y, 4);
    const a = (v.θ * Math.PI) / 180;
    k.line(span(16, (u) => [2.6 * Math.cos(a * u), BALL + 2.6 * Math.sin(a * u), 0]), k.pal.pen, 3);
    k.label('θ', [3.6 * Math.cos(a / 2), BALL + 3.6 * Math.sin(a / 2), 0], k.pal.pen, 21, { maths: true });
  },
};

const angle: Level = {
  ...angled,
  id: 'angle', title: 'Aim by angle', branch: 'motion', stars: 3, after: 'brake',
  free: ['v'],
  vars: { v: SPEED, θ: ANGLE, g: G },
  mission: (v) => `The launcher is set to ${fmt(v.θ)}°. Choose the speed that lands in the circle, ${fmt(v.d)} m away.`,
  openMission: (v) => `Choose a speed and an angle that land in the circle, ${fmt(v.d)} m away.`,
  dragTip: 'Drag the round handle where the ball lands.',
  lines: [L('v_x', 'sideways speed', 'm/s', 'x', 'v_x = v * cos(θ)'), L('v_y', 'up speed', 'm/s', 'y', 'v_y = v * sin(θ)'), airLine, distanceLine],
  reading: 'cos and sin split a slanted speed into its sideways part and its up part. At 45° both parts are the same.',
  handle: { at: (v) => { const w = split(v); return [w.vx * airTime(w), BALL, 0]; }, set: (p, v) => ({ v: Math.sqrt((Math.max(0.1, p[0]) * v.g) / Math.sin((v.θ * Math.PI) / 90)) }) },
  explore: { given: { θ: 45, g: 10, d: 32.4 }, answer: { v: 18 }, start: { v: 10 } },
  pool: puzzles([{ θ: 45, g: 10, d: 40 }, { v: 20 }], [{ θ: 45, g: 10, d: 22.5 }, { v: 15 }], [{ θ: 75, g: 10, d: 45 }, { v: 30 }], [{ θ: 75, g: 10, d: 20 }, { v: 20 }], [{ θ: 15, g: 10, d: 45 }, { v: 30 }], [{ θ: 45, g: 10, d: 48.4 }, { v: 22 }]),
  steps: ({ given: { θ, g, d }, answer: { v } }) => {
    const w = split({ v: 10, θ, g }), t = airTime(w), far = w.vx * t;
    return [
      `Try an easy speed first, like 10. Then v_x = ${fmt(w.vx)}, v_y = ${fmt(w.vy)}, t = ${fmt(t)} and d = ${fmt(far)}.`,
      `Double the speed and both v_x and t double, so d is 4 times as big. In other words, d grows with v².`,
      `You need d to be ${fmt(d)} ÷ ${fmt(far)} = ${fmt(d / far)} times as big, so make v √${fmt(d / far)} = ${fmt(Math.sqrt(d / far))} times as big. v = ${fmt(v)}`,
    ];
  },
  pick: {
    ask: 'You throw at an angle θ. Which pair splits the speed into its sideways and up parts?',
    right: { math: ['v_x = v * cos(θ)', 'v_y = v * sin(θ)'], why: 'A flat throw has an angle of 0. Then cos is 1 and sin is 0, so all the speed goes sideways.' },
    wrong: [
      { math: ['v_x = v * θ', 'v_y = v * (90 - θ)'], why: 'Angles don\'t share out speed like that. At 45° both parts would be 45 times bigger than the throw.' },
      { math: ['v_x = {v|2}', 'v_y = {v|2}'], why: 'Half each ignores the angle. A steep throw should have much more up than sideways.' },
    ],
  },
  why: 'Any slanted speed is two speeds in one. sin and cos do the splitting.',
};

const longest: Level = {
  ...angled,
  id: 'longest', title: 'Longest throw', branch: 'motion', stars: 3, after: 'angle', many: true,
  free: ['θ'],
  vars: { θ: ANGLE, v: SPEED, g: G },
  mission: (v) => `The launcher always throws at ${fmt(v.v)} m/s. Find an angle that lands in the circle, ${fmt(v.d)} m away.`,
  openMission: (v) => `Find an angle that lands in the circle, ${fmt(v.d)} m away.`,
  dragTip: 'Drag the top of the throw to change the angle.',
  lines: [L('d', 'distance', 'm', 'x', 'd = {v^2 * sin(2 * θ)|g}', goalD)],
  reading: 'This is the last level squeezed into one line. sin is biggest, exactly 1, when the angle inside it is 90°.',
  handle: { at: (v) => topHandle.at(split(v)), set: (p) => ({ θ: (Math.atan2(2 * Math.max(0.1, p[1] - BALL), Math.max(0.1, p[0])) * 180) / Math.PI }) },
  explore: { given: { v: 20, g: 10, d: 40 }, answer: { θ: 45 }, start: { θ: 20 } },
  pool: puzzles([{ v: 20, g: 10, d: 20 }, { θ: 75 }], [{ v: 25, g: 10, d: 62.5 }, { θ: 45 }], [{ v: 20, g: 10, d: 34.6 }, { θ: 30 }], [{ v: 24, g: 10, d: 28.8 }, { θ: 15 }], [{ v: 22, g: 10, d: 24.2 }, { θ: 75 }], [{ v: 18, g: 10, d: 32.4 }, { θ: 45 }]),
  steps: ({ given: { v, g, d }, answer: { θ } }) => {
    const s = Math.min(1, (d * g) / (v * v)), low = (Math.asin(s) * 90) / Math.PI;
    return [
      `Work out v² ÷ g first: ${v}² ÷ ${g} = ${fmt((v * v) / g)}. That's the furthest this launcher can ever throw.`,
      `So sin(2θ) has to be ${fmt(d)} ÷ ${fmt((v * v) / g)} = ${fmt(s)}. The calculator's asin undoes sin: asin(${fmt(s)}) = ${fmt(low * 2, 0)}°.`,
      `That's 2θ, so halve it: ${fmt(low, 0)}°.${Math.abs(low - 45) > 3 ? ` The steep twin, 90 \u2212 ${fmt(low, 0)} = ${fmt(90 - low, 0)}°, works too.` : ' No other angle goes this far.'} One answer is θ = ${θ}`,
    ];
  },
  pick: {
    ask: 'Which formula turns a speed and an angle straight into a distance?',
    right: { why: 'sin(2θ) is biggest when 2θ is 90°, so 45° always throws furthest.' },
    wrong: [
      { math: ['d = {v^2 * sin(θ)|g}'], why: 'This says throwing straight up, at 90°, goes furthest. It would land on your head.' },
      { math: ['d = {2 * v * sin(θ)|g}'], why: 'That gives the time in the air, not the distance.' },
    ],
  },
  why: 'Most distances have two answers, one low and one high, the same amount either side of 45°.',
};

// ---------------------------------------------------------------- three dimensions

const windT = (v: Vals) => (2 * v.vy) / v.g;
const windAt = (v: Vals, t: number): V3 => [v.vx * t, Math.max(0, v.vy * t - 0.5 * v.g * t * t) + BALL, v.vz * t + 0.5 * v.a * t * t];
const crosswind: Level = {
  id: 'crosswind', title: 'Crosswind', branch: 'motion', stars: 4, after: 'longest', world: 'desk', clock: true, curveColour: 'z',
  free: ['vz', 'vx'],
  vars: {
    vz: V('v_z', 'speed to the left', 'm/s', 'z', -12, 12), vx: VX, vy: VY,
    a: V('a', 'wind push', 'm/s²', 'z', -6, 6), g: G,
  },
  mission: (v) => `The wind blows to the ${v.a < 0 ? 'right' : 'left'}, harder and harder. Aim off so the ball still lands in the circle, ${fmt(v.d)} m straight ahead.`,
  dragTip: 'Drag the round handle where the ball lands, along the floor.',
  lines: [
    airLine, distanceLine,
    L('z', 'distance to the left', 'm', 'z', 'z = v_z * t + {1|2} * a * t^2', () => ({ n: 0 })),
  ],
  reading: 'Each direction gets its own line. A minus means to the right. Written as one line with arrows for letters, it is r = vt + ½at².',
  handle: {
    floor: true,
    at: (v) => windAt(v, windT(v)),
    set: (p, v) => { const t = windT(v); return { vx: p[0] / t, vz: (p[2] - 0.5 * v.a * t * t) / t }; },
  },
  explore: { given: { vy: 15, g: 10, a: -2, d: 30 }, answer: { vx: 10, vz: 3 }, start: { vx: 7, vz: 0 } },
  pool: puzzles(
    [{ vy: 15, g: 10, a: -4, d: 36 }, { vx: 12, vz: 6 }], [{ vy: 20, g: 10, a: -3, d: 32 }, { vx: 8, vz: 6 }], [{ vy: 15, g: 10, a: 4, d: 45 }, { vx: 15, vz: -6 }],
    [{ vy: 20, g: 10, a: 2, d: 40 }, { vx: 10, vz: -4 }], [{ vy: 15, g: 10, a: 3, d: 27 }, { vx: 9, vz: -4.5 }], [{ vy: 25, g: 10, a: -2, d: 35 }, { vx: 7, vz: 5 }],
  ),
  steps: ({ given: { vy, g, a, d }, answer: { vx, vz } }) => {
    const t = (2 * vy) / g;
    return [
      `The time comes first, as always: 2 × ${vy} ÷ ${g} = ${fmt(t)} s. Then v_x is ${d} ÷ ${fmt(t)}.`,
      `The wind moves the ball ½ × ${fmt(a)} × ${fmt(t)}² = ${fmt((a * t * t) / 2)} m sideways. You need to cancel that, so v_z × ${fmt(t)} must be ${fmt((-a * t * t) / 2)}.`,
      `v_z = ${fmt((-a * t * t) / 2)} ÷ ${fmt(t)} = ${fmt(vz)}, and v_x = ${fmt(vx)}`,
    ];
  },
  pick: {
    ask: 'The wind keeps pushing sideways. Which formula gives how far off to the side the ball ends up?',
    right: { math: ['z = v_z * t + {1|2} * a * t^2'], why: 'It is the rolling start formula again, turned sideways.' },
    wrong: [
      { math: ['z = v_z * t'], why: 'That forgets the wind, so the ball would be blown past the circle.' },
      { math: ['z = v_z * t + a * t'], why: 'a × t is the speed the wind adds, not the distance.' },
    ],
  },
  why: 'Forwards, up and sideways don\'t affect each other. Three easy sums make one path through 3D.',
  T: windT,
  curve: (v) => span(120, (s) => windAt(v, windT(v) * s)),
  judge(v) {
    const [x, , z] = windAt(v, windT(v));
    const off = Math.hypot(x - v.d, z);
    if (off <= HIT) return { ok: true, text: 'In the circle, wind and all.' };
    const says = [Math.abs(x - v.d) > 0.3 && `${metres(Math.abs(x - v.d))} ${x < v.d ? 'short' : 'too far'}`, Math.abs(z) > 0.3 && `${metres(Math.abs(z))} to the ${z > 0 ? 'left' : 'right'}`].filter(Boolean).join(' and ');
    return { ok: false, text: `Landed ${says}.`, gap: { from: [x, 0.1, z], to: [v.d, 0.1, 0], label: metres(off) } };
  },
  box: (v) => [[-3, 0, 11], [v.d + 4, 20, -9]],
  view: [-0.75, 0.6, -0.8],
  tick: (v) => [v.d + 3, 1, 0],
  draw(k, v, s) {
    floorScale(k, v.d + 5, -1.6);
    k.line([[0, 0.05, -9], [0, 0.05, 9]], k.pal.z, 2);
    for (const z of [-5, 5]) k.label(z > 0 ? '5 left' : '5 right', [-1.5, 0, z], k.pal.z, 13, { light: true });
    k.box([-0.4, 0.25, 0], [1.6, 0.5, 1.6], k.pal.face);
    k.rod([-0.4, 0.1, 0], [-0.4, 1.4, 0], 0.66, k.pal.mark);
    target(k, [v.d, 0, 0], '');
    k.label(`${fmt(v.d)} m`, [v.d + 3, 0, -1], k.pal.pen, 17);
    // Wind: streamers that grow with the push.
    const way = Math.sign(v.a) || 1;
    for (let i = 0; i < 4; i++) {
      const x = 6 + i * (v.d - 6) / 3.2, z = -way * 9;
      k.rod([x, 0, z], [x, 4.5, z], 0.07, k.pal.ink);
      const wave = span(10, (u): V3 => [x, 4.2 + 0.25 * Math.sin(u * 9 + (s.t ?? 0) * 6), z + way * u * (0.6 + Math.abs(v.a) * 0.9)]);
      k.strip(wave, wave.map((p) => add(p, [0, -0.8, 0])), k.pal.z, 0.75);
    }
    paper(k, s.t === null ? [-0.4, 1.7, 0] : windAt(v, s.t));
    if (!s.known) return;
    const end = windAt(v, windT(v));
    seconds(k, (t) => windAt(v, t), windT(v));
    k.line(span(60, (u) => { const p = windAt(v, windT(v) * u); return [p[0], 0.06, p[2]]; }), k.pal.soft, 2);
    if (Math.abs(end[2]) > 0.4) measure(k, [end[0], 0.08, 0], [end[0], 0.08, end[2]], 'z', k.pal.z, [0.45, 0, 0], [1.4, 0, 0]);
    arrow(k, [0, BALL, 0], [v.vx * 0.4, BALL, 0], k.pal.x, 'v_x');
    arrow(k, [0, BALL, 0], [0, BALL, v.vz * 0.6], k.pal.z, 'v_z', [-1.2, 0.6, 0]);
  },
};

const fadeV = (v: Vals, t: number) => v.v0 * Math.exp(-v.k * t);
const slowGraph = new Graph({ x: [0, 12], y: [0, 40], xs: 't', ys: 'v', xl: 'seconds', yl: 'speed in m/s', h: 15, side: 7 });
const thick: Level = {
  id: 'thick', title: 'Thick air', branch: 'motion', stars: 5, after: 'crosswind', world: 'desk', clock: true,
  free: ['v0'],
  vars: { v0: V('v_0', 'starting speed', 'm/s', 'y', 1, 40), k: V('k', 'drag', 'per s', 'none', 0.05, 0.6, { step: 0.01 }), t: V('t', 'time', 's', 'x', 1, 12) },
  mission: (v) => `Drag slows this boat all the time. After ${fmt(v.t)} seconds it must pass the camera at ${fmt(v.v)} m/s. How fast should it start?`,
  openMission: (v) => `Drag slows this boat all the time. Get it down to ${fmt(v.v)} m/s just as the clock stops.`,
  dragTip: 'Drag the start of the curve up or down.',
  lines: [L('v', 'speed at the camera', 'm/s', 'y', 'v = v_0 * e^(-k * t)', (v) => ({ n: v.v, tol: 0.5 }))],
  reading: 'e is a fixed number, about 2.718. The minus in the power means shrinking: the bigger k × t gets, the less speed is left.',
  handle: { at: (v) => slowGraph.at(0, v.v0), set: (p) => ({ v0: slowGraph.back(p)[1] }) },
  explore: { given: { v: 5, k: 0.2, t: 5 }, answer: { v0: 13.6 }, start: { v0: 8 } },
  pool: puzzles([{ v: 4, k: 0.25, t: 8 }, { v0: 29.6 }], [{ v: 6, k: 0.1, t: 10 }, { v0: 16.3 }], [{ v: 5, k: 0.3, t: 5 }, { v0: 22.4 }], [{ v: 8, k: 0.15, t: 10 }, { v0: 35.9 }], [{ v: 3, k: 0.5, t: 4 }, { v0: 22.2 }], [{ v: 10, k: 0.2, t: 4 }, { v0: 22.3 }]),
  steps: ({ given: { v, k, t }, answer: { v0 } }) => [
    `The power first: ${fmt(k)} × ${t} = ${fmt(k * t)}.`,
    `e^(\u2212${fmt(k * t)}) = ${fmt(Math.exp(-k * t), 3)}, so only that share of the speed is left. To undo a times, divide.`,
    `${v} ÷ ${fmt(Math.exp(-k * t), 3)} = ${fmt(v0, 1)}, so v_0 = ${fmt(v0, 1)}`,
  ],
  pick: {
    ask: 'The faster the boat goes, the more the drag slows it. Which formula gives its speed?',
    right: { why: 'It loses the same share of its speed each second, so it fades quickly at first and then slowly.' },
    wrong: [
      { math: ['v = v_0 - k * t'], why: 'That loses the same amount every second, like brakes. Drag gets weaker as the boat slows down.' },
      { math: ['v = v_0 * e^(k * t)'], why: 'With no minus the boat would get faster and faster on its own.' },
    ],
  },
  why: 'Cooling tea, fading medicine and slowing boats all follow this curve. It never quite reaches zero.',
  T: (v) => v.t,
  curve: (v) => slowGraph.plot((t) => fadeV(v, t), 0, v.t),
  curveColour: 'y', close: 0.6,
  judge: (v) => check(fadeV(v, v.t), v.v, 0.5, {
    ok: 'Right speed at the camera.',
    low: `It had slowed to ${fmt(fadeV(v, v.t), 1)} m/s by the camera. Start faster.`,
    high: `It was still doing ${fmt(fadeV(v, v.t), 1)} m/s at the camera. Start slower.`,
  }, (n) => slowGraph.at(v.t, n)),
  box: () => slowGraph.box(12),
  tick: (v) => add(slowGraph.at(v.t, v.v), [2, 1.5, 0]),
  draw(k, v, s) {
    slowGraph.draw(k);
    slowGraph.goalY(k, v.v, `camera: ${fmt(v.v)} m/s`);
    k.line([slowGraph.at(v.t, 0), slowGraph.at(v.t, 40)], k.pal.soft, 2, { dash: true });
    k.strip([[-2, 0.06, 3], [36, 0.06, 3]], [[-2, 0.06, -4], [36, 0.06, -4]], k.pal.water, 0.45);
    // The camera stands where the clock stops, however far that turns out to be.
    const t = s.t ?? 0;
    const far = (u: number) => 28 * (1 - Math.exp(-v.k * u)) / (1 - Math.exp(-v.k * v.t));
    k.rod([29.5, 0, 3.4], [29.5, 3, 3.4], 0.1, k.pal.ink);
    k.box([29.5, 3.2, 3.4], [1.3, 0.9, 0.9], k.pal.pen);
    const x = far(t);
    k.box([x, 0.5, -0.5], [2.8, 0.7, 1.4], k.pal.mark);
    k.cone([x + 1.9, 0.5, -0.5], [1, 0, 0], 0.55, 1, k.pal.mark);
    k.rod([x - 0.2, 0.8, -0.5], [x - 0.2, 3.4, -0.5], 0.07, k.pal.ink);
    k.strip([[x - 0.1, 3.3, -0.5], [x - 0.1, 1.3, -0.5]], [[x - 0.1, 3.3, -0.5], [x + 1.6, 1.3, -0.5]], '#ffffff', 1);
    if (!s.known) return;
    k.label('v_0', add(slowGraph.at(0, v.v0), [1.4, 0.9, 0]), k.pal.y, 23, { maths: true });
    slowGraph.drop(k, s.t ?? v.t, fadeV(v, s.t ?? v.t));
  },
};

export const START = [dash, first, wall];
export const MOTION = [cruise, rolling, brake, angle, longest, crosswind, thick];
