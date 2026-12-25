import { L, V, fmt, metres, puzzles, span, type Kit, type Level, type V3, type Vals } from '../core';
import {
  BALL, Graph, add, airTime, along, arrow, check, circle, flight, flightCurve, measure, paper, peak, planet, rocket, seconds, target, throwLetters, throwScene,
} from '../scenes';
import { airLine, distanceLine, throwing, topHandle } from './motion';

// Distances are in thousands of km, speeds in km/s, times in thousands of seconds and masses in
// Earths. In those units G comes out at almost exactly 400, and gravity comes out in m/s².
const GRAV = V('G', 'gravity constant', '', 'none', 400, 400, { fixed: true });
const M = V('M', 'mass of the planet', 'Earths', 'none', 0.1, 10);
const TAU = Math.PI * 2;

const moon: Level = {
  ...throwing,
  world: 'space',
  id: 'moon', title: 'Moon throw', branch: 'space', stars: 1, after: 'wall',
  free: ['vy'],
  vars: { vx: V('v_x', 'sideways speed', 'm/s', 'x', 1, 30), vy: V('v_y', 'up speed', 'm/s', 'y', 0.5, 10), g: V('g', 'gravity', 'm/s²', 'none', 1, 25) },
  mission: (v) => `Same throw, but on the Moon, where gravity is only 1.6. Land in the circle, ${fmt(v.d)} m away.`,
  dragTip: 'Drag the top of the throw up. The faint line is the same throw on Earth.',
  lines: [airLine, distanceLine],
  reading: 'Same formulas as on Earth. Only g has changed, from 10 to 1.6.',
  handle: { at: topHandle.at, set: (p, v) => ({ vy: Math.sqrt(2 * v.g * Math.max(0.05, p[1] - BALL)) }) },
  explore: { given: { vx: 6, g: 1.6, d: 30 }, answer: { vy: 4 }, start: { vy: 2 } },
  pool: puzzles([{ vx: 5, g: 1.6, d: 40 }, { vy: 6.4 }], [{ vx: 4, g: 1.6, d: 24 }, { vy: 4.8 }], [{ vx: 3, g: 1.6, d: 30 }, { vy: 8 }], [{ vx: 7, g: 1.6, d: 28 }, { vy: 3.2 }], [{ vx: 9, g: 1.6, d: 45 }, { vy: 4 }]),
  steps: ({ given: { vx, g, d }, answer: { vy } }) => [
    `Work backwards. How long must it stay up? ${d} ÷ ${vx} = ${fmt(d / vx)} seconds.`,
    `So ${fmt(d / vx)} = 2 × up speed ÷ ${g}. Undo the ÷ ${g} by multiplying, then undo the 2 × by halving.`,
    `${fmt(d / vx)} × ${g} = ${fmt((d / vx) * g)}, and half of that is ${fmt(vy)}`,
  ],
  pick: {
    ask: 'This time up speed is missing. Which steps work backwards to find it?',
    right: { math: ['t = {d|v_x}', 'v_y = {g * t|2}'], why: 'You undo each step of the throw, starting from the end.' },
    wrong: [
      { math: ['t = d * v_x', 'v_y = {g * t|2}'], why: 'Test it with easy numbers: going 10 m at 5 m/s takes 2 seconds, not 50. So you need to divide.' },
      { math: ['t = {d|v_x}', 'v_y = g * t'], why: 'The time is right, but the ball only climbs for half of it. This would throw it up twice as fast as it needs.' },
    ],
  },
  why: 'Gravity is on the bottom of the time formula. Make it about 6 times smaller and the ball stays up about 6 times longer.',
  box: (v) => [[-4, -1, 2], [v.d * 1.18 + 2, Math.max(peak(v), 14) * 1.22 + 2, -3]],
  draw(k, v, s) {
    throwScene(k, v.d, 20);
    target(k, [v.d, 0, 0], `${fmt(v.d)} m`);
    for (const [x, z, r] of [[-7, -6, 2.4], [v.d * 0.62, -8, 1.7], [v.d + 6, 7, 2.6]]) k.ring([x, 0, z], [0, 1, 0], r, 0.35, k.pal.major);
    paper(k, s.t === null ? [0, 1.6, 0] : flight(v, s.t));
    if (!s.known) return;
    const earth = { ...v, g: 10 };
    k.line(flightCurve(earth), k.pal.soft, 2, { dash: true });
    seconds(k, (t) => flight(v, t), airTime(v));
    throwLetters(k, v, v.vx * airTime(v));
  },
};

const PLACES: [string, number][] = [['the Moon', 1.6], ['Mars', 3.7], ['Venus', 8.9], ['Earth', 9.8], ['Neptune', 11.2], ['Jupiter', 24.8]];
const weigh: Level = {
  id: 'weigh', title: 'Weigh the planet', branch: 'space', stars: 2, after: 'moon', world: 'space', clock: true, curveColour: 'y',
  free: ['g'],
  vars: { g: V('g', 'gravity', 'm/s²', 'y', 0.5, 30), t: V('t', 'time to land', 's', 'none', 1, 6) },
  mission: (v) => `A ball dropped from ${fmt(v.h)} m lands in ${fmt(v.t)} seconds. How strong is gravity here?`,
  openMission: (v) => `A ball is dropped from ${fmt(v.h)} m. Make it land just as the clock stops.`,
  dragTip: 'Drag the round handle to where the ball gets to.',
  lines: [L('h', 'height fallen', 'm', 'y', 'h = {1|2} * g * t^2', (v) => ({ n: v.h }))],
  reading: 'It is the car formula from level 1 again, with the drop as the distance and gravity as the acceleration.',
  handle: { at: (v) => [0, Math.max(-6, v.h - 0.5 * v.g * v.t * v.t) + BALL, 0], set: (p, v) => ({ g: (2 * (v.h + BALL - p[1])) / (v.t * v.t) }) },
  explore: { given: { t: 3, h: 45 }, answer: { g: 10 }, start: { g: 4 } },
  pool: puzzles([{ t: 5, h: 20 }, { g: 1.6 }], [{ t: 4, h: 29.6 }, { g: 3.7 }], [{ t: 3, h: 40 }, { g: 8.9 }], [{ t: 3, h: 50.4 }, { g: 11.2 }], [{ t: 4, h: 44 }, { g: 5.5 }], [{ t: 5, h: 46.3 }, { g: 3.7 }]),
  steps: ({ given: { t, h }, answer: { g } }) => [
    `You know the height and the time. Half of ${t}² is ${fmt((t * t) / 2)}.`,
    `So ${h} = ${fmt((t * t) / 2)} × g. To undo a times, divide.`,
    `${h} ÷ ${fmt((t * t) / 2)} = ${fmt(g, 1)}, so g = ${fmt(g, 1)}`,
  ],
  pick: {
    ask: 'You know the height and the time. Which formula gives gravity?',
    right: { math: ['g = {2 * h|t^2}'], why: 'It is h = ½gt² turned round: double the height, then divide by the time squared.' },
    wrong: [
      { math: ['g = {h|t}'], why: 'That is the ball\'s average speed on the way down, not gravity.' },
      { math: ['g = {h|t^2}'], why: 'Nearly. The ½ in the falling formula means you have to double the height first.' },
    ],
  },
  why: 'A ball and a stopwatch are enough to measure gravity on any world. Heavy or light, everything falls the same way without air.',
  T: (v) => v.t,
  curve: (v) => span(60, (s) => [0, Math.max(-6, v.h - 0.5 * v.g * (v.t * s) ** 2) + BALL, 0]),
  spots: (v) => [...Array.from({ length: Math.floor(v.t + 1e-6) }, (_, i): V3 => [0, v.h - 0.5 * v.g * (i + 1) ** 2, 0]), [0, v.h - 0.5 * v.g * v.t ** 2, 0]],
  judge(v) {
    const left = v.h - 0.5 * v.g * v.t * v.t;
    if (Math.abs(left) <= 1) {
      const near = PLACES.find(([, g]) => Math.abs(g - v.g) < 0.35);
      return { ok: true, text: `Touched down right on ${fmt(v.t)} seconds.${near ? ` That's the gravity on ${near[0]}.` : ''}` };
    }
    const label = metres(Math.abs(left));
    if (left > 0) return { ok: false, text: `The ball was still ${label} up after ${fmt(v.t)} seconds. Gravity must be stronger.`, gap: { from: [0, left, 0], to: [0, 0.1, 0], label } };
    return { ok: false, stopT: Math.sqrt((2 * v.h) / v.g), text: `The ball landed after only ${fmt(Math.sqrt((2 * v.h) / v.g), 1)} seconds. Gravity must be weaker.` };
  },
  box: (v) => [[-14, 0, 5], [16, v.h + 6, -5]],
  view: [-0.3, 0.16, -1],
  tick: () => [5, 1, 0],
  draw(k, v, s) {
    const top = Math.ceil(v.h / 5) * 5 + 5;
    k.page(-15, 0, 15, top, 3);
    k.line([[-6, 0, 2.9], [-6, top, 2.9]], k.pal.y, 2);
    for (let y = 0; y <= top; y += 10) k.label(String(y), [-7.6, y, 2.9], k.pal.y, 14, { light: true });
    k.rod([4.5, 0, 0], [4.5, v.h + 1.5, 0], 0.2, k.pal.soft);
    k.box([2.4, v.h + 1.5, 0], [4.6, 0.4, 1.2], k.pal.face);
    k.line([[-4, 0.08, 0], [4, 0.08, 0]], k.pal.pen, 5);
    k.label(`${fmt(v.h)} m`, [6.6, v.h, 0], k.pal.pen, 17, { left: true });
    const y = v.h - 0.5 * v.g * (s.t ?? 0) ** 2;
    k.ball([0, Math.max(0, y) + BALL * 1.4, 0], BALL * 1.4, '#ffffff');
    if (!s.known) return;
    for (let i = 1; i <= v.t; i++) {
      const at = v.h - 0.5 * v.g * i * i;
      if (at < -0.5) break;
      k.ball([0, at + BALL, 0], 0.32, k.pal.ink, { flat: true });
      k.label(`${i} s`, [1.2, at + BALL, 0], k.pal.ink, 14, { left: true });
    }
    measure(k, [-3, v.h, 0], [-3, Math.max(-1, v.h - 0.5 * v.g * v.t * v.t), 0], 'h', k.pal.y, [0.45, 0, 0], [-1.3, 0, 0]);
  },
};

// ---------------------------------------------------------------- gravity against distance

const gAt = (v: Vals) => (v.G * v.M) / (v.r * v.r);
const gGraph = new Graph({ x: [0, 50], y: [0, 20], xs: 'r', ys: 'g', xl: 'thousand km from the middle', yl: 'gravity in m/s²', h: 16, side: 8 });
const fade: Level = {
  id: 'fade', title: 'How gravity fades', branch: 'space', stars: 2, after: 'weigh', world: 'space', curveColour: 'y',
  free: ['r'],
  vars: { r: V('r', 'distance from the middle', 'thousand km', 'x', 4, 50), M, G: GRAV },
  mission: (v) => `This planet has ${v.M === 1 ? 'the same mass as Earth' : `${fmt(v.M)} times Earth's mass`}. Hover where gravity has faded to ${fmt(v.g)} m/s².`,
  openMission: (v) => `Hover where gravity is exactly ${fmt(v.g)} m/s².`,
  dragTip: 'Drag the rocket\'s marker along the curve.',
  lines: [L('g', 'gravity', 'm/s²', 'y', 'g = {G * M|r^2}', (v) => ({ n: v.g, tol: v.g * 0.06 }))],
  reading: 'r is squared on the bottom. Twice as far away means 4 times weaker, and 3 times as far means 9 times weaker. G is the same everywhere in the universe.',
  handle: { at: (v) => gGraph.at(v.r, gAt(v)), set: (p) => ({ r: gGraph.back(p)[0] }) },
  explore: { given: { M: 1, G: 400, g: 1 }, answer: { r: 20 }, start: { r: 14 } },
  pool: puzzles([{ M: 1, G: 400, g: 4 }, { r: 10 }], [{ M: 4, G: 400, g: 4 }, { r: 20 }], [{ M: 9, G: 400, g: 4 }, { r: 30 }], [{ M: 4, G: 400, g: 1 }, { r: 40 }], [{ M: 1, G: 400, g: 6.25 }, { r: 8 }], [{ M: 2, G: 400, g: 2 }, { r: 20 }]),
  steps: ({ given: { M, g }, answer: { r } }) => [
    `The top is easy: G × M = 400 × ${fmt(M)} = ${fmt(400 * M)}.`,
    `So ${fmt(g)} = ${fmt(400 * M)} ÷ r². Swap them round: r² = ${fmt(400 * M)} ÷ ${fmt(g)} = ${fmt((400 * M) / g)}.`,
    `To undo a square, take the square root: √${fmt((400 * M) / g)} = ${fmt(r, 1)}, so r = ${fmt(r, 1)}`,
  ],
  pick: {
    ask: 'Gravity gets weaker as you move away. Which formula fits?',
    right: { why: 'Gravity spreads out over a bigger and bigger ball around the planet, and the size of that ball grows with r².' },
    wrong: [
      { math: ['g = {G * M|r}'], why: 'This fades too slowly. Twice as far would only make gravity half as strong, but really it is a quarter.' },
      { math: ['g = G * M * r^2'], why: 'This makes gravity stronger as you move away. We would all be crushed by distant stars.' },
    ],
  },
  why: 'Light, sound and radio fade the same way. Anything that spreads out in all directions goes down with the square of the distance.',
  T: () => 2.5,
  curve: (v) => gGraph.plot((r) => (v.G * v.M) / (r * r), Math.min(v.r - 0.1, Math.max(4, Math.sqrt((v.G * v.M) / 21))), v.r),
  close: 0.6,
  judge: (v) => check(gAt(v), v.g, v.g * 0.06, {
    ok: `Hovering at ${fmt(v.r, 1)} thousand km.`,
    low: `Gravity is only ${fmt(gAt(v))} m/s² out there. Come closer.`,
    high: `Gravity is still ${fmt(gAt(v))} m/s² there. Move further out.`,
  }, (n) => gGraph.at(v.r, n)),
  box: () => gGraph.box(13),
  tick: (v) => add(gGraph.at(v.r, v.g), [2, 1.5, 0]),
  draw(k, v, s) {
    gGraph.draw(k);
    gGraph.goalY(k, v.g, `${fmt(v.g)} m/s²`);
    // The planet sits at r = 0 and the rocket flies out along the floor beneath the graph.
    planet(k, [0, 1, 0], 2 + Math.cbrt(v.M), 0);
    const share = s.t === null ? 0 : Math.min(1, s.t / 2);
    const x = s.known ? gGraph.at(5 + (v.r - 5) * (s.t === null ? 1 : share), 0)[0] : 6;
    k.line([[4, 1, 0], [34, 1, 0]], k.pal.x, 1.5, { dash: true });
    rocket(k, [x, 1, 0], [1, 0, 0], s.t !== null ? 0.8 : 0);
    if (!s.known) return;
    const r = 5 + (v.r - 5) * (s.t === null ? 1 : share);
    gGraph.drop(k, r, (v.G * v.M) / (r * r));
    arrow(k, [x, 2.3, 0], [x - Math.min(12, ((v.G * v.M) / (r * r)) * 1.2), 2.3, 0], k.pal.y, 'g', [0, 1.1, 0]);
    measure(k, [0, 0.1, -3.4], [x, 0.1, -3.4], 'r', k.pal.x);
  },
};
// ---------------------------------------------------------------- orbits

const UP = 1.2; // how far above the floor orbits are drawn
const RAD = 5; // Earth's size is about 6.4; a little smaller keeps the pictures clear

interface Path { pts: V3[]; T: number; crash: boolean }
const memo = new Map<string, Path>();
/** Where gravity really takes a ship that starts at (r, 0) going at speed v at right angles, or straight out. */
function coast(GM: number, r: number, v: number, T: number, out = false): Path {
  const key = [GM, r, v, T, out].join();
  const had = memo.get(key);
  if (had) return had;
  let [x, z, vx, vz] = out ? [r, 0, v * 0.8, v * 0.6] : [r, 0, 0, v];
  const pts: V3[] = [[x, UP, z]];
  const rows = 240, subs = 30, dt = T / rows / subs;
  let crash = false, i = 0;
  for (; i < rows && !crash; i++) {
    for (let j = 0; j < subs; j++) {
      const pull = (a: number, b: number) => { const d = Math.hypot(a, b); return -GM / (d * d * d); };
      const k1 = pull(x, z);
      vx += (k1 * x * dt) / 2; vz += (k1 * z * dt) / 2;
      x += vx * dt; z += vz * dt;
      const k2 = pull(x, z);
      vx += (k2 * x * dt) / 2; vz += (k2 * z * dt) / 2;
      if (Math.hypot(x, z) < RAD) { crash = true; break; }
    }
    pts.push([x, UP, z]);
  }
  const path = { pts, T: (T * i) / rows, crash };
  if (memo.size > 200) memo.clear();
  memo.set(key, path);
  return path;
}
const orbitBox = (r: number): [V3, V3] => [[-r - 2, 0, r + 2], [r + 5, 5, -r - 2]];
const TOP: V3 = [0, 1, -0.75];
/** The ship at some moment, pointing the way it's going. */
function shipOn(k: Kit, pts: V3[], share: number, size = 1) {
  const at = along(pts, share), next = along(pts, Math.min(1, share + 0.004)), back = along(pts, Math.max(0, share - 0.004));
  const d = add(next, back, -1);
  rocket(k, at, Math.hypot(...d) > 1e-6 ? d : [0, 0, 1], share > 0 && share < 0.04 ? 1 : 0, size);
}

const circ = (v: Vals) => Math.sqrt((v.G * v.M) / v.r);
const lap = (v: Vals) => (TAU * v.r) / v.v;
const orbitPath = (v: Vals) => coast(v.G * v.M, v.r, v.v, lap(v));
const orbit: Level = {
  id: 'orbit', title: 'First orbit', branch: 'space', stars: 3, after: 'fade', world: 'space', curveColour: 'y',
  free: ['r'],
  vars: { r: V('r', 'distance from the middle', 'thousand km', 'x', 6, 50), M, G: GRAV },
  mission: (v) => `Your ship can only do ${fmt(v.v)} km/s. How far out must it be to circle this planet of ${fmt(v.M)} Earth${v.M === 1 ? '' : 's'}?`,
  openMission: (v) => `Your ship can only do ${fmt(v.v)} km/s. Make it fly in a perfect circle.`,
  dragTip: 'Drag the ship closer or further out.',
  lines: [L('v', 'speed for a circle', 'km/s', 'y', 'v = sqrt({G * M|r})', (v) => ({ n: v.v, tol: v.v * 0.03 }))],
  reading: '√ means square root: the number that times itself makes what is under the line.',
  handle: { floor: true, at: (v) => [v.r, UP, 0], set: (p) => ({ r: Math.max(6, p[0]) }) },
  explore: { given: { M: 1, G: 400, v: 5 }, answer: { r: 16 }, start: { r: 20 } },
  pool: puzzles([{ M: 1, G: 400, v: 4 }, { r: 25 }], [{ M: 4, G: 400, v: 10 }, { r: 16 }], [{ M: 4, G: 400, v: 8 }, { r: 25 }], [{ M: 1, G: 400, v: 6 }, { r: 11.1 }], [{ M: 2, G: 400, v: 5 }, { r: 32 }], [{ M: 0.5, G: 400, v: 4 }, { r: 12.5 }]),
  steps: ({ given: { M, v }, answer: { r } }) => [
    `Get rid of the root by squaring both sides: v² = ${fmt(v)}² = ${fmt(v * v)}.`,
    `So ${fmt(v * v)} = 400 × ${fmt(M)} ÷ r = ${fmt(400 * M)} ÷ r. Swap them round.`,
    `r = ${fmt(400 * M)} ÷ ${fmt(v * v)} = ${fmt(r, 1)}`,
  ],
  pick: {
    ask: 'An orbit is falling around a planet and always missing. Which formula gives the right speed?',
    right: { why: 'Further out, gravity is weaker, so you need less speed to keep missing the ground.' },
    wrong: [
      { math: ['v = {G * M|r}'], why: 'Without the root this gives speed squared, which is far too fast.' },
      { math: ['v = sqrt(G * M * r)'], why: 'This says ships further out must go faster. Really the Moon goes much slower than a satellite.' },
    ],
  },
  why: 'The ship falls all the time. It just goes sideways fast enough that the ground curves away underneath it.',
  T: (v) => orbitPath(v).T,
  curve: (v) => orbitPath(v).pts,
  close: 1.2,
  judge(v) {
    const want = circ(v), p = orbitPath(v);
    if (Math.abs(want - v.v) <= v.v * 0.03) return { ok: true, text: 'A perfect circle, all the way round.' };
    if (p.crash) return { ok: false, text: `Too slow for that far out. A circle there needs ${fmt(want)} km/s, so the ship fell and hit the planet.` };
    return { ok: false, text: want > v.v
      ? `Not quite a circle. That far out it needs ${fmt(want)} km/s, so the ship dips in towards the planet.`
      : `Too fast for that close in. A circle there only needs ${fmt(want)} km/s, so the ship swings wide.` };
  },
  box: (v) => orbitBox(Math.max(v.r, 18)),
  view: TOP,
  tick: (v) => [v.r + 2, UP, 3],
  draw(k, v, s) {
    planet(k, [0, UP, 0], RAD, 0);
    k.line([[0, 0.05, 0], [45, 0.05, 0]], k.pal.x, 2);
    for (let x = 10; x <= 40; x += 10) k.label(String(x), [x, 0, -1.6], k.pal.x, 14, { light: true });
    if (!s.known) { k.label(`ship: ${fmt(v.v)} km/s`, [18, 1, 3], k.pal.pen, 16); return; }
    const p = orbitPath(v);
    k.line(circle([0, UP - 0.2, 0], v.r, 96), k.pal.soft, 1.5, { dash: true });
    shipOn(k, p.pts, (s.t ?? 0) / p.T);
    measure(k, [0, 0.1, -2.6], [v.r, 0.1, -2.6], 'r', k.pal.x);
    if (s.t === null) arrow(k, [v.r, UP, 1], [v.r, UP, 1 + v.v * 0.9], k.pal.y, 'v', [1.4, 0, 0]);
  },
};

const lapTime = (v: Vals) => TAU * Math.sqrt(v.r ** 3 / (v.G * v.M));
const station: Level = {
  id: 'station', title: 'Meet the station', branch: 'space', stars: 3, after: 'orbit', world: 'space', curveColour: 'x',
  free: ['r'],
  vars: { r: V('r', 'distance from the middle', 'thousand km', 'x', 7, 45), M, G: GRAV },
  mission: (v) => `The space station goes round once every ${fmt(v.T)} thousand seconds. Pick an orbit that takes just as long.`,
  dragTip: 'Drag the ship to a different orbit.',
  lines: [L('T', 'time for one lap', 'thousand s', 'none', 'T^2 = {4 * π^2 * r^3|G * M}', (v) => ({ n: v.T, tol: v.T * 0.04 }))],
  reading: 'r³ is r × r × r. π is about 3.14. The formula gives T², so take the square root at the end.',
  handle: { floor: true, at: (v) => [v.r, UP, 0], set: (p) => ({ r: Math.max(7, p[0]) }) },
  explore: { given: { M: 1, G: 400, T: 28.1 }, answer: { r: 20 }, start: { r: 12 } },
  pool: puzzles([{ M: 1, G: 400, T: 9.93 }, { r: 10 }], [{ M: 1, G: 400, T: 51.6 }, { r: 30 }], [{ M: 1, G: 400, T: 86.1 }, { r: 42.2 }], [{ M: 4, G: 400, T: 25.8 }, { r: 30 }], [{ M: 4, G: 400, T: 14.05 }, { r: 20 }], [{ M: 2, G: 400, T: 27.8 }, { r: 25 }]),
  steps: ({ given: { M, T }, answer: { r } }) => {
    const cube = (T * T * 400 * M) / (4 * Math.PI ** 2);
    return [
      `Put in what you know: ${fmt(T)}² = ${fmt(T * T, 1)}, and G × M = ${fmt(400 * M)}. 4 × π² is about 39.5.`,
      `Turn it round: r³ = T² × G × M ÷ 39.5 = ${fmt(T * T, 1)} × ${fmt(400 * M)} ÷ 39.5, which is about ${fmt(cube, 0)}.`,
      `Now undo the cube. The calculator can do cbrt(${fmt(cube, 0)}) = ${fmt(r, 1)}, so r = ${fmt(r, 1)}`,
    ];
  },
  pick: {
    ask: 'Further out, a lap is longer and the ship is slower too. Which formula gives the time for one lap?',
    right: { why: 'Kepler found this pattern by studying the planets, 80 years before anyone knew why it works.' },
    wrong: [
      { math: ['T^2 = {4 * π^2 * r^2|G * M}'], why: 'With r² the lap time would only grow as fast as the distance. But ships further out also fly slower, so it grows faster than that.' },
      { math: ['T^2 = {G * M|4 * π^2 * r^3}'], why: 'Upside down: this says bigger orbits are quicker.' },
    ],
  },
  why: 'At 42.2 thousand km a lap takes exactly one day. Satellites there seem to hang still in the sky, which is how satellite TV dishes work.',
  T: (v) => v.T,
  curve(v) {
    const turns = v.T / lapTime(v);
    return span(200, (s) => [v.r * Math.cos(TAU * turns * s), UP, v.r * Math.sin(TAU * turns * s)]);
  },
  close: 0.8,
  judge(v) {
    const T = lapTime(v);
    if (Math.abs(T - v.T) <= v.T * 0.04) return { ok: true, text: 'Back at the start together, side by side.' };
    return { ok: false, text: T > v.T
      ? `Your lap takes ${fmt(T, 1)} thousand seconds, so the station got back first. Go closer in.`
      : `Your lap takes ${fmt(T, 1)} thousand seconds, so you got back before the station. Go further out.` };
  },
  box: (v) => orbitBox(Math.max(v.r, 18)),
  view: TOP,
  tick: (v) => [v.r + 2, UP, 3],
  draw(k, v, s) {
    planet(k, [0, UP, 0], RAD, 0);
    k.line([[0, 0.05, 0], [48, 0.05, 0]], k.pal.x, 2);
    for (let x = 10; x <= 40; x += 10) k.label(String(x), [x, 0, -1.6], k.pal.x, 14, { light: true });
    k.label(`station: one lap in ${fmt(v.T)}`, [0, UP, -RAD - 2.5], k.pal.pen, 16);
    if (!s.known) return;
    const pts = station.curve(v), share = (s.t ?? 0) / v.T;
    k.line(circle([0, UP - 0.2, 0], v.r, 96), k.pal.soft, 1.5, { dash: true });
    measure(k, [0, 0.1, -2.6], [v.r, 0.1, -2.6], 'r', k.pal.x);
    shipOn(k, pts, share);
    // The station is drawn on the player's own circle, so who's ahead is easy to see.
    const a = TAU * share, p: V3 = [(v.r + 2) * Math.cos(a), UP, (v.r + 2) * Math.sin(a)];
    k.box(p, [1.2, 1.2, 1.2], k.pal.pen, { turn: [0, a, 0] });
    for (const d of [-1.7, 1.7]) k.box([p[0] - d * Math.sin(a), UP, p[2] + d * Math.cos(a)], [0.9, 0.12, 1.9], k.pal.x, { turn: [0, a, 0] });
  },
};

const flee = (v: Vals) => Math.sqrt((2 * v.G * v.M) / v.r);
const awayT = (v: Vals) => (70 / v.v) * 1.6;
const awayPath = (v: Vals) => coast(v.G * v.M, v.r, v.v, awayT(v), true);
const escape: Level = {
  id: 'escape', title: 'Escape', branch: 'space', stars: 3, after: 'station', world: 'space', curveColour: 'y',
  free: ['r'],
  vars: { r: V('r', 'starting distance', 'thousand km', 'x', 6, 60), M, G: GRAV },
  mission: (v) => `One short burn gives you ${fmt(v.v)} km/s. How far out must a tug carry you first, so you never fall back?`,
  openMission: (v) => `One short burn gives you ${fmt(v.v)} km/s. Make it just enough to leave for good.`,
  dragTip: 'Drag the ship to where the burn should happen.',
  lines: [L('v', 'escape speed', 'km/s', 'y', 'v = sqrt({2 * G * M|r})', (v) => ({ n: v.v, tol: v.v * 0.05 }))],
  reading: 'Almost the orbit formula, with a 2 inside the root. So escaping takes about 1.4 times the speed of a circle.',
  handle: { floor: true, at: (v) => [v.r, UP, 0], set: (p) => ({ r: Math.max(6, p[0]) }) },
  explore: { given: { M: 1, G: 400, v: 8 }, answer: { r: 12.5 }, start: { r: 7 } },
  pool: puzzles([{ M: 1, G: 400, v: 10 }, { r: 8 }], [{ M: 1, G: 400, v: 5 }, { r: 32 }], [{ M: 2, G: 400, v: 8 }, { r: 25 }], [{ M: 4, G: 400, v: 16 }, { r: 12.5 }], [{ M: 0.5, G: 400, v: 5 }, { r: 16 }], [{ M: 3, G: 400, v: 10 }, { r: 24 }]),
  steps: ({ given: { M, v }, answer: { r } }) => [
    `Square both sides to lose the root: ${fmt(v)}² = ${fmt(v * v)}.`,
    `So ${fmt(v * v)} = 2 × 400 × ${fmt(M)} ÷ r = ${fmt(800 * M)} ÷ r.`,
    `r = ${fmt(800 * M)} ÷ ${fmt(v * v)} = ${fmt(r, 1)}`,
  ],
  pick: {
    ask: 'Gravity never quite reaches zero, but it does fade. Which formula gives the speed you need to leave for good?',
    right: { why: 'All your speed gets used up climbing away, and there is just enough of it to climb for ever.' },
    wrong: [
      { math: ['v = sqrt({G * M|r})'], why: 'That is the speed for a circle. You would go round and round, never away.' },
      { math: ['v = sqrt({2 * G * M|r^2})'], why: 'That makes escaping get easier with distance much too quickly.' },
    ],
  },
  why: 'Go exactly this fast and you slow down for ever without ever stopping. From the ground on Earth it is about 11 km/s.',
  T: (v) => awayPath(v).T,
  curve: (v) => awayPath(v).pts,
  close: 1,
  judge(v) {
    const need = flee(v);
    if (Math.abs(need - v.v) <= v.v * 0.05) return { ok: true, text: 'Away for good, with nothing wasted.' };
    if (need > v.v) return { ok: false, text: `From there you need ${fmt(need)} km/s. Gravity wins in the end and pulls you back.` };
    return { ok: false, text: `You'd escape, but from there ${fmt(need)} km/s is enough. The tug carried you further than it had to.` };
  },
  box: (v) => [[-12, 0, 32], [Math.max(v.r + 26, 44), 5, -13]],
  view: TOP,
  tick: (v) => [v.r + 3, UP, -2],
  draw(k, v, s) {
    planet(k, [0, UP, 0], RAD, 1);
    k.line([[0, 0.05, 0], [60, 0.05, 0]], k.pal.x, 2);
    for (let x = 10; x <= 60; x += 10) k.label(String(x), [x, 0, -1.6], k.pal.x, 14, { light: true });
    if (!s.known) { k.label(`burn: ${fmt(v.v)} km/s`, [20, 1, 4], k.pal.pen, 16); return; }
    const p = awayPath(v);
    shipOn(k, p.pts, (s.t ?? 0) / p.T);
    measure(k, [0, 0.1, -2.8], [v.r, 0.1, -2.8], 'r', k.pal.x);
    if (s.t === null) arrow(k, [v.r, UP, 0], [v.r + v.v * 0.64, UP, v.v * 0.48], k.pal.y, 'v', [1, 0, 1]);
  },
};

const burnV = (v: Vals) => Math.sqrt(Math.max(0, v.G * v.M * (2 / v.r1 - 2 / (v.r1 + v.r2))));
/** Half of an ellipse, from the near side to the far side, evenly spaced in time. */
const hop = (v: Vals): V3[] => {
  const a = (v.r1 + v.r2) / 2, e = (v.r2 - v.r1) / (v.r1 + v.r2);
  return span(120, (s) => {
    let E = Math.PI * s;
    for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - Math.PI * s) / Math.max(0.05, 1 - e * Math.cos(E));
    return [a * (Math.cos(E) - e), UP, a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(E)];
  });
};
const transfer: Level = {
  id: 'transfer', title: 'Change orbit', branch: 'space', stars: 4, after: 'escape', world: 'space', curveColour: 'y',
  free: ['r2'],
  vars: { r2: V('r_2', 'far side', 'thousand km', 'x', 5, 50), r1: V('r_1', 'near side', 'thousand km', 'x', 6, 25), M, G: GRAV },
  mission: (v) => `You circle at ${fmt(v.r1)}, then burn until you're doing ${fmt(v.v)} km/s. How far out will you be on the far side? Park the station there.`,
  openMission: (v) => `The burn leaves you doing ${fmt(v.v)} km/s. Find a path from the near side to the far side that needs exactly that.`,
  dragTip: 'Drag the station on the left to where the ship will arrive.',
  lines: [
    L('a', 'half the length of the path', 'thousand km', 'x', 'a = {r_1 + r_2|2}'),
    L('v', 'speed after the burn', 'km/s', 'y', 'v^2 = G * M * ({2|r_1} - {1|a})', (v) => ({ n: v.v, tol: 0.1 })),
  ],
  reading: 'The path is an ellipse, a stretched circle. a is half of its long side. The second line gives v², so take the root to get v.',
  handle: { floor: true, at: (v) => [-v.r2, UP, 0], set: (p) => ({ r2: -p[0] }) },
  explore: { given: { r1: 10, M: 1, G: 400, v: 8 }, answer: { r2: 40 }, start: { r2: 18 } },
  pool: puzzles([{ r1: 10, M: 1, G: 400, v: 7.3 }, { r2: 20 }], [{ r1: 8, M: 1, G: 400, v: 8.66 }, { r2: 24 }], [{ r1: 12, M: 1, G: 400, v: 6.9 }, { r2: 30 }], [{ r1: 10, M: 4, G: 400, v: 15.49 }, { r2: 30 }], [{ r1: 15, M: 1, G: 400, v: 6.03 }, { r2: 32 }], [{ r1: 9, M: 2, G: 400, v: 11.93 }, { r2: 36 }]),
  steps: ({ given: { r1, M, v }, answer: { r2 } }) => {
    const GM = 400 * M, one = 2 / r1 - (v * v) / GM, a = 1 / one;
    return [
      `Start with the second line. v² ÷ (G × M) = ${fmt(v)}² ÷ ${fmt(GM)} = ${fmt((v * v) / GM, 4)}.`,
      `2 ÷ ${r1} = ${fmt(2 / r1, 4)}. So 1 ÷ a = ${fmt(2 / r1, 4)} \u2212 ${fmt((v * v) / GM, 4)} = ${fmt(one, 4)}, and a = 1 ÷ ${fmt(one, 4)} = ${fmt(a, 1)}.`,
      `The whole length is 2 × ${fmt(a, 1)} = ${fmt(2 * a, 1)}. Take away ${r1} and you get r_2, about ${fmt(r2, 1)}`,
    ];
  },
  pick: {
    ask: 'Faster at the near side means further out on the far side. Which formula links your speed to the shape of the path?',
    right: { math: ['v^2 = G * M * ({2|r_1} - {1|a})'], why: 'Check it with a circle: then a and r₁ are the same, and it turns back into the orbit formula.' },
    wrong: [
      { math: ['v^2 = {G * M|r_1}'], why: 'That is the speed for a plain circle. It doesn\'t care where the far side is.' },
      { math: ['v^2 = G * M * ({1|r_1} - {1|a})'], why: 'For a circle this would give a speed of zero, and the ship would drop like a stone.' },
    ],
  },
  why: 'Real missions use exactly this path to save fuel. A second burn at the far side turns it into a bigger circle.',
  T: () => 4,
  curve: hop,
  close: 0.9,
  judge(v) {
    const need = burnV(v);
    if (Math.abs(need - v.v) <= 0.1) return { ok: true, text: 'Docked. The ship arrived right where you said.' };
    return { ok: false, text: need > v.v
      ? `Reaching that far needs ${fmt(need)} km/s. At ${fmt(v.v)} the ship turns back sooner.`
      : `At ${fmt(v.v)} km/s the ship sails right past. Stopping there only needs ${fmt(need)} km/s.` };
  },
  box: (v) => [[-Math.max(v.r2, 26) - 4, 0, 22], [v.r1 + 6, 5, -v.r1 - 3]],
  view: TOP,
  tick: (v) => [-v.r2, UP, 4],
  draw(k, v, s) {
    planet(k, [0, UP, 0], RAD, 0);
    k.line([[-48, 0.05, 0], [v.r1 + 4, 0.05, 0]], k.pal.x, 2);
    for (let x = 10; x <= 50; x += 10) k.label(String(x), [-x, 0, -1.6], k.pal.x, 14, { light: true });
    k.line(circle([0, UP, 0], v.r1, 80), k.pal.soft, 2);
    k.label(`burn to ${fmt(v.v)} km/s`, [v.r1, UP + 2, -3], k.pal.pen, 16);
    if (!s.known) { rocket(k, [v.r1, UP, 0], [0, 0, 1]); return; }
    k.box([-v.r2, UP, 0], [1.3, 1.3, 1.3], k.pal.pen);
    for (const d of [-1.8, 1.8]) k.box([-v.r2, UP, d], [0.9, 0.12, 2], k.pal.x);
    // The ship goes where its speed really takes it, not to where the station was put.
    const GM = v.G * v.M, one = 2 / v.r1 - (v.v * v.v) / GM;
    const real = one > 0.012 ? Math.max(v.r1 * 0.55, 2 / one - v.r1) : 160;
    const share = (s.t ?? 0) / 4;
    const pts = hop({ ...v, r2: real });
    if (s.t !== null) k.line(pts.slice(0, Math.max(2, Math.ceil(share * pts.length))), k.pal.x, 3);
    shipOn(k, pts, share);
    measure(k, [0, 0.1, -3], [-v.r2, 0.1, -3], 'r_2', k.pal.x);
    measure(k, [0, 0.1, -3], [v.r1, 0.1, -3], 'r_1', k.pal.x);
  },
};

const sling = (v: Vals) => v.vin + 2 * v.u;
/** In on one side of the planet, round the back, and out the other way with extra speed. */
const swing = (v: Vals): V3[] => {
  const out = sling(v), turn = 3.2, inLen = v.vin * 1.1 + 4, half = (Math.PI * turn) / ((v.vin + out) / 2 + 1);
  const T1 = inLen / Math.max(1, v.vin), T3 = 34 / Math.max(1, out), T = T1 + half + T3;
  return span(160, (s) => {
    const t = s * T;
    if (t < T1) return [2 + (inLen * (T1 - t)) / T1, UP, -turn];
    if (t < T1 + half) { const a = -Math.PI / 2 - (Math.PI * (t - T1)) / half; return [2 + 1.4 * turn * Math.cos(a), UP, turn * Math.sin(a)]; }
    return [2 + (34 * (t - T1 - half)) / T3, UP, turn];
  });
};
const days = new Graph({ x: [0, 8], y: [0, 120], xs: 't', ys: 'd', xl: 'million seconds', yl: 'million km', h: 13, w: 34, side: 14 });
const slingshot: Level = {
  id: 'slingshot', title: 'Slingshot', branch: 'space', stars: 4, after: 'transfer', world: 'space', curveColour: 'y',
  free: ['vin'],
  vars: { vin: V('v_in', 'speed coming in', 'km/s', 'x', 1, 30), u: V('u', 'speed of the planet', 'km/s', 'x', 1, 15), d: V('d', 'distance to go', 'million km', 'x', 20, 120) },
  mission: (v) => `Swing round a planet moving at ${fmt(v.u)} km/s to steal some speed. The outpost is ${fmt(v.d)} million km on, and you must get there in ${fmt(v.t)} million seconds.`,
  dragTip: 'Drag the end of the line on the graph to the right time.',
  lines: [
    L('v_out', 'speed going out', 'km/s', 'x', 'v_out = v_in + 2 * u'),
    L('t', 'time to get there', 'million s', 'none', 't = {d|v_out}', (v) => ({ n: v.t, tol: v.t * 0.05 })),
  ],
  reading: 'v_in and v_out are both speeds, before and after. The 2 is the best you can do, when you come in head-on and get flung straight back.',
  handle: { at: (v) => days.at(v.d / sling(v), v.d), set: (p, v) => ({ vin: v.d / Math.max(0.3, days.back(p)[0]) - 2 * v.u }) },
  explore: { given: { u: 8, d: 90, t: 3 }, answer: { vin: 14 }, start: { vin: 5 } },
  pool: puzzles([{ u: 10, d: 60, t: 2 }, { vin: 10 }], [{ u: 9, d: 100, t: 4 }, { vin: 7 }], [{ u: 13, d: 80, t: 2 }, { vin: 14 }], [{ u: 6, d: 75, t: 3 }, { vin: 13 }], [{ u: 5, d: 108, t: 6 }, { vin: 8 }], [{ u: 4, d: 85, t: 5 }, { vin: 9 }]),
  steps: ({ given: { u, d, t }, answer: { vin } }) => [
    `Work backwards from the outpost. To go ${d} in ${t}, the ship needs v_out = ${d} ÷ ${t} = ${fmt(d / t)}.`,
    `The planet gives you 2 × ${u} = ${2 * u} of that for free.`,
    `${fmt(d / t)} \u2212 ${2 * u} = ${fmt(vin)}, so v_in = ${fmt(vin)}`,
  ],
  pick: {
    ask: 'Bounce a ball off a train that\'s coming towards you and it comes back faster. How much faster is the ship after swinging round the planet?',
    right: { math: ['v_out = v_in + 2 * u'], why: 'Seen from the planet, you arrive at v_in + u and leave at the same speed. Then the planet\'s own speed gets added again.' },
    wrong: [
      { math: ['v_out = v_in + u'], why: 'Close, but u counts twice: once as you rush towards each other, and again as you leave.' },
      { math: ['v_out = 2 * v_in'], why: 'The extra speed comes from the planet, so the planet\'s speed has to be in the formula.' },
    ],
  },
  why: 'The planet slows down too, by an amount far too small to notice. Voyager used four of these to reach the outer planets.',
  T: () => 4,
  curve: (v) => days.plot((t) => sling(v) * t, 0, v.d / sling(v)),
  close: 0.7,
  judge: (v) => check(v.d / sling(v), v.t, v.t * 0.05, {
    ok: `At the outpost in ${fmt(v.d / sling(v), 1)} million seconds, about ${fmt((v.d / sling(v)) * 11.6, 0)} days.`,
    low: `You got there in ${fmt(v.d / sling(v), 1)} million seconds, too early. Nobody was home yet.`,
    high: `That took ${fmt(v.d / sling(v), 1)} million seconds. Too slow.`,
  }, (n) => days.at(n, v.d)),
  box: () => [[-4, 0, 14], [38, 17, -8]],
  view: [-0.12, 0.55, -1],
  tick: (v) => add(days.at(v.t, v.d), [2, 1, 0]),
  draw(k, v, s) {
    days.draw(k);
    days.goalY(k, v.d, 'outpost');
    k.line([days.at(v.t, 0), days.at(v.t, 120)], k.pal.pen, 3);
    k.label(`${fmt(v.t)}`, add(days.at(v.t, 0), [0.9, 1, 0]), k.pal.pen, 15);
    const share = (s.t ?? 0) / 4;
    const px = -1 + share * v.u * 0.35;
    planet(k, [px, UP, 0], 2.2, 3);
    arrow(k, [px, 4.2, 0], [px + v.u * 0.45, 4.2, 0], k.pal.z, 'u', [0, 1, 0]);
    k.box([36.5, UP, 3.2], [1.4, 1.4, 1.4], k.pal.pen);
    if (!s.known) return;
    const pts = swing(v);
    k.line(pts, k.pal.soft, 2, { dash: true });
    shipOn(k, pts, share);
    if (s.t === null) {
      const from = pts[0];
      arrow(k, from, [from[0] - v.vin * 0.4, UP, from[2]], k.pal.x, 'v_in', [1, 0, -1.6]);
      arrow(k, [12, UP, 3.2], [12 + sling(v) * 0.4, UP, 3.2], k.pal.y, 'v_out', [0, 0, -1.6]);
    }
  },
};

export const SPACE = [moon, weigh, fade, orbit, station, escape, transfer, slingshot];
