import { L, V, fmt, puzzles, span, type Kit, type Level, type V3, type Vals } from '../core';
import { Graph, add, along, arrow, check, circle, plane, tank } from '../scenes';

const RAD = Math.PI / 180;
/** How far through the run we are, from 0 to 1. Parked counts as finished, so the whole picture shows. */
const part = (t: number | null, T: number) => (t === null ? 1 : Math.min(1, t / T));

// ---------------------------------------------------------------- undo it

const UP = 0.6, WIDE = 3.4; // a block is this tall, and each stair is this long
const climb = (v: Vals) => v.a * v.x + v.b;
/** Up `a` stairs of height x, then one last step of b. */
const stairs = (v: Vals): V3[] => {
  const pts: V3[] = [[0, 0, 0]];
  for (let i = 0; i < v.a; i++) pts.push([i * WIDE + 1, i * v.x * UP, 0], [i * WIDE + 1, (i + 1) * v.x * UP, 0], [(i + 1) * WIDE, (i + 1) * v.x * UP, 0]);
  const x = v.a * WIDE + 1, y = Math.max(0, climb(v)) * UP;
  pts.push([x, v.a * v.x * UP, 0], [x, y, 0], [x + 3, y, 0]);
  return pts;
};
const undo: Level = {
  id: 'undo', title: 'Undo it', branch: 'pure', stars: 1, after: 'dash', world: 'desk', curveColour: 'y', close: 0.3,
  free: ['x'],
  vars: { x: V('x', 'height of a stair', 'blocks', 'y', 0, 12), a: V('a', 'number of stairs', '', 'none', 1, 6, { step: 1 }), b: V('b', 'last step', 'blocks', 'none', -6, 9, { step: 1 }) },
  mission: (v) => `Build ${v.a} equal stairs, then one last step ${v.b < 0 ? 'down' : 'up'} of ${Math.abs(v.b)}. They must finish at the door, ${v.y} blocks up.`,
  openMission: (v) => `Build stairs that finish exactly at the door, ${v.y} blocks up.`,
  dragTip: 'Drag the top of the stairs up or down.',
  lines: [L('y', 'height reached', 'blocks', 'y', 'y = a * x + b', (v) => ({ n: v.y, tol: 0.5 }))],
  reading: 'Two letters side by side mean times, so ax is a × x. The x is the number you don\'t know yet.',
  handle: { at: (v) => [v.a * WIDE + 2.5, climb(v) * UP, 0], set: (p, v) => ({ x: (p[1] / UP - v.b) / v.a }) },
  explore: { given: { a: 3, b: 4, y: 19 }, answer: { x: 5 }, start: { x: 2 } },
  pool: puzzles([{ a: 2, b: 7, y: 21 }, { x: 7 }], [{ a: 5, b: -3, y: 17 }, { x: 4 }], [{ a: 4, b: 6, y: 30 }, { x: 6 }], [{ a: 6, b: 1, y: 25 }, { x: 4 }], [{ a: 3, b: -5, y: 22 }, { x: 9 }], [{ a: 4, b: 3, y: 25 }, { x: 5.5 }]),
  steps: ({ given: { a, b, y }, answer: { x } }) => [
    `The last thing done to x was ${b < 0 ? `take away ${-b}` : `add ${b}`}, so undo that first.`,
    `${y} ${b < 0 ? '+' : '\u2212'} ${Math.abs(b)} = ${y - b}. So ${a} × x = ${y - b}.`,
    `To undo × ${a}, divide: ${y - b} ÷ ${a} = ${fmt(x)}, so x = ${fmt(x)}`,
  ],
  pick: {
    ask: 'There are a stairs, each x high, and then one more step of b. Which formula gives the height at the top?',
    right: { why: 'Times first, then add. The last step happens once, however many stairs there are.' },
    wrong: [
      { math: ['y = a * (x + b)'], why: 'The brackets add b to every stair, not just once at the end.' },
      { math: ['y = a + x + b'], why: 'This adds the number of stairs instead of repeating them. Repeating means times.' },
    ],
  },
  why: 'It\'s like shoes and socks. You put socks on first and shoes on last, so shoes come off first.',
  T: () => 4,
  curve: stairs,
  judge: (v) => check(climb(v), v.y, 0.5, {
    ok: 'Right at the doorstep.',
    low: `The stairs stop at ${fmt(climb(v))}. The door is at ${fmt(v.y)}.`,
    high: `The stairs go up to ${fmt(climb(v))}, past the door at ${fmt(v.y)}.`,
  }, (n) => [v.a * WIDE + 4.4, Math.max(-1, n) * UP, 0]),
  box: () => [[-3, 0, 4], [27, 23, -4]],
  tick: (v) => [v.a * WIDE + 5.5, v.y * UP + 6, 0],
  draw(k, v, s) {
    const x = v.a * WIDE + 1;
    k.page(-2, 0, 28, 23, 3);
    for (let n = 0; n <= 35; n += 5) k.label(String(n), [-2.8, n * UP, 2.8], k.pal.y, 14, { light: true });
    // The door, on its own little landing.
    k.box([x + 5, v.y * UP - 0.15, 0], [3.4, 0.3, 3], k.pal.ink);
    k.box([x + 5.4, v.y * UP + 2, 0.4], [2.2, 4, 0.3], k.pal.pen);
    k.ball([x + 4.7, v.y * UP + 1.9, 0.1], 0.18, k.pal.mark);
    k.label(String(v.y), [x + 5.4, v.y * UP + 4.8, 0.4], k.pal.pen, 17);
    if (!s.known) { for (let i = 0; i < v.a; i++) k.label('x', [i * WIDE + 2.2, 1.2, -1.6], k.pal.y, 23, { maths: true }); return; }
    for (let i = 0; i < v.a; i++) {
      const y = (i + 1) * v.x * UP;
      if (v.x > 0.05) k.box([i * WIDE + 2.2 + (i ? 0.5 : 0), y - (v.x * UP) / 2, 0], [WIDE - 0.05, v.x * UP - 0.06, 3], i % 2 ? k.pal.face : k.pal.x);
      k.label('x', [i * WIDE + 2.2, y - (v.x * UP) / 2, -1.7], i % 2 ? k.pal.ink : '#ffffff', 21, { maths: true });
    }
    const top = v.a * v.x * UP, end = Math.max(0, climb(v)) * UP;
    k.box([x + 1.7, (top + end) / 2, 0], [3, Math.max(0.1, Math.abs(end - top)), 3], v.b < 0 ? k.pal.soft : k.pal.mark, { opacity: v.b < 0 ? 0.4 : 1 });
    k.label('b', [x + 1.7, (top + end) / 2, -1.7], k.pal.ink, 21, { maths: true });
    if (s.t !== null) k.ball(add(along(stairs(v), s.t / 4), [0, 0.6, 0]), 0.6, k.pal.pen);
  },
};

// ---------------------------------------------------------------- straight lines

const beam = new Graph({ x: [0, 10], y: [-4, 12], xs: 'x', ys: 'y', w: 30, h: 17 });
const lineAt = (v: Vals, x: number) => v.m * x + v.c;
/** Where the beam leaves the paper: at the far side, the top or the bottom. */
const leaves = (v: Vals) => (v.m > 0 ? Math.min(10, (13 - v.c) / v.m) : v.m < 0 ? Math.min(10, (-4.6 - v.c) / v.m) : 10);
const lines: Level = {
  id: 'lines', title: 'Straight lines', branch: 'pure', stars: 2, after: 'undo', world: 'desk', curveColour: 'x', close: 0.5,
  free: ['m', 'c'],
  vars: {
    m: V('m', 'slope', 'up for each 1 along', 'none', -3, 3), c: V('c', 'where it starts', '', 'y', -3, 12),
    x1: V('x_1', 'first ring along', '', 'x', 1, 4.5), x2: V('x_2', 'second ring along', '', 'x', 5.5, 10),
  },
  mission: (v) => `Aim one straight laser through both rings. One is at (${fmt(v.x1)}, ${fmt(v.y1)}) and the other at (${fmt(v.x2)}, ${fmt(v.y2)}).`,
  openMission: () => 'Aim one straight laser through both rings.',
  dragTip: 'Drag the dot. Up and down slides the beam, left and right tilts it.',
  lines: [
    L('y_1', 'height at the first ring', '', 'y', 'y_1 = m * x_1 + c', (v) => ({ n: v.y1, tol: 0.4 })),
    L('y_2', 'height at the second ring', '', 'y', 'y_2 = m * x_2 + c', (v) => ({ n: v.y2, tol: 0.4 })),
  ],
  reading: 'It\'s the same line both times, y = mx + c. The small 1 and 2 only say which ring you\'re at.',
  handle: { at: (v) => beam.at(5 + v.m, lineAt(v, 5 + v.m)), set: (p) => { const [x, y] = beam.back(p), m = Math.max(-3, Math.min(3, x - 5)); return { m, c: y - m * (5 + m) }; } },
  explore: { given: { x1: 2, y1: 3, x2: 8, y2: 6 }, answer: { m: 0.5, c: 2 }, start: { m: 0, c: 5 } },
  pool: puzzles(
    [{ x1: 2, y1: 8, x2: 6, y2: 6 }, { m: -0.5, c: 9 }], [{ x1: 2, y1: 5, x2: 6, y2: 11 }, { m: 1.5, c: 2 }], [{ x1: 3, y1: 2.6, x2: 8, y2: 8.6 }, { m: 1.2, c: -1 }],
    [{ x1: 2, y1: 4, x2: 7, y2: 8 }, { m: 0.8, c: 2.4 }], [{ x1: 3, y1: 7, x2: 8, y2: 3 }, { m: -0.8, c: 9.4 }], [{ x1: 1, y1: 0, x2: 6, y2: 10 }, { m: 2, c: -2 }],
  ),
  steps: ({ given: { x1, y1, x2, y2 }, answer: { m, c } }) => [
    `The slope is how much you go up for each 1 along. Between the rings you go ${fmt(x2 - x1)} along and ${fmt(y2 - y1)} up.`,
    `So m = ${fmt(y2 - y1)} ÷ ${fmt(x2 - x1)} = ${fmt(m)}`,
    `Now use one ring: ${fmt(y1)} = ${fmt(m)} × ${fmt(x1)} + c. That gives m = ${fmt(m)} and c = ${fmt(y1)} \u2212 ${fmt(m * x1).replace(/^\u2212(.*)$/, '(\u2212$1)')} = ${fmt(c)}`,
  ],
  pick: {
    ask: 'The laser starts at height c and climbs m for every 1 it goes along. Which formula gives its height?',
    right: { why: 'Start at c, then add m for each step along. Both rings use the same m and the same c.' },
    wrong: [
      { math: ['y_1 = m * (x_1 + c)', 'y_2 = m * (x_2 + c)'], why: 'The brackets multiply the starting height by the slope as well.' },
      { math: ['y_1 = c * x_1 + m', 'y_2 = c * x_2 + m'], why: 'The two are swapped. Here c would be the slope, and m would be the start.' },
    ],
  },
  why: 'Anything that changes at a steady rate is a straight line: taxi fares, phone bills, a candle burning down.',
  T: () => 2.5,
  curve: (v) => beam.plot((x) => lineAt(v, x), 0, leaves(v)),
  judge(v) {
    const off1 = lineAt(v, v.x1) - v.y1, off2 = lineAt(v, v.x2) - v.y2;
    const same = Math.abs(off1) > 0.4 && Math.abs(off1 - off2) < 0.05; // the slope is right and only the start is wrong
    for (const [x, y, name, t] of [[v.x1, v.y1, 'first', 1], [v.x2, v.y2, 'second', 2]] as const) {
      const got = lineAt(v, x);
      if (Math.abs(got - y) > 0.4) return {
        ok: false, text: `At the ${name} ring the beam is at ${fmt(got, 1)}, but the ring is at ${fmt(y)}.${t === 2 ? ' The first ring was fine, so change the slope.' : same ? ` It misses the second ring by the same ${fmt(Math.abs(off1))}, so your slope is right. Change where it starts.` : ''}`,
        gap: { from: beam.at(x, got, 1.4), to: beam.at(x, y, 1.4), label: `${fmt(Math.abs(got - y))} too ${got < y ? 'low' : 'high'}` },
      };
    }
    return { ok: true, text: 'Straight through both rings.' };
  },
  box: () => beam.box(3),
  tick: () => [34, 17, 0],
  draw(k, v, s) {
    beam.draw(k);
    const share = part(s.t, 2.5), now = s.known ? share * leaves(v) : 0;
    for (const [x, y] of [[v.x1, v.y1], [v.x2, v.y2]]) {
      const lit = s.known && s.t !== null && now >= x && Math.abs(lineAt(v, x) - y) <= 0.4;
      k.ring(beam.at(x, y, 1), [1, 0, 0], 0.6, 0.14, lit ? k.pal.y : k.pal.pen);
      k.label(`(${fmt(x)}, ${fmt(y)})`, add(beam.at(x, y, 1), [0, 1.7, 0]), k.pal.pen, 15);
    }
    if (!s.known) return;
    const from = beam.at(0, v.c, 0.3);
    k.rod(add(from, [-2.6, -2.6 * v.m * (17 / 16) / 3, 0]), from, 0.5, k.pal.ink);
    if (s.t !== null) k.ball(beam.at(now, lineAt(v, now), 0.4), 0.4, k.pal.pen, { flat: true });
    // A little triangle that shows the slope.
    const y0 = lineAt(v, 4), y1 = lineAt(v, 5);
    if (Math.abs(v.m) > 0.15 && y0 > -3.5 && y1 < 12 && y0 < 12) {
      k.line([beam.at(4, y0), beam.at(5, y0)], k.pal.x, 3);
      k.line([beam.at(5, y0), beam.at(5, y1)], k.pal.y, 3);
      k.label('m', add(beam.at(5, (y0 + y1) / 2), [0.9, 0, 0]), k.pal.y, 21, { maths: true });
    }
  },
};

// ---------------------------------------------------------------- where they cross

const pairG = new Graph({ x: [0, 12], y: [0, 30], xs: 'x', ys: 'y', w: 30, h: 17 });
const first = (v: Vals, x: number) => v.m1 * x + v.c1, second = (v: Vals, x: number) => v.m2 * x + v.c2;
const cross: Level = {
  id: 'cross', title: 'Where they cross', branch: 'pure', stars: 2, after: 'lines', world: 'desk', curveColour: 'x', close: 0.4,
  free: ['x'],
  vars: {
    x: V('x', 'how far along', '', 'x', 0, 12), m1: V('m_1', 'slope of the blue path', '', 'none', -3, 5), c1: V('c_1', 'start of the blue path', '', 'none', 0, 25),
    m2: V('m_2', 'slope of the purple path', '', 'none', -3, 5), c2: V('c_2', 'start of the purple path', '', 'none', 0, 25),
  },
  mission: (v) => `The blue path starts at ${fmt(v.c1)} and changes by ${fmt(v.m1)} each step. The purple one starts at ${fmt(v.c2)} and changes by ${fmt(v.m2)}. Where do they meet?`,
  openMission: () => 'Stop both walkers at the place where their two paths meet.',
  dragTip: 'Drag the blue dot along its path.',
  lines: [L('D', 'gap between the paths', '', 'y', 'D = (m_1 * x + c_1) - (m_2 * x + c_2)', () => ({ n: 0, tol: 0.3 }))],
  reading: 'Each bracket is one path, y = mx + c. When the paths meet, taking one from the other leaves 0.',
  handle: { at: (v) => pairG.at(v.x, first(v, v.x)), set: (p) => ({ x: pairG.back(p)[0] }) },
  explore: { given: { m1: 3, c1: 2, m2: 1, c2: 10 }, answer: { x: 4 }, start: { x: 10 } },
  pool: puzzles(
    [{ m1: 2, c1: 5, m2: 0.5, c2: 14 }, { x: 6 }], [{ m1: 4, c1: 0, m2: 1, c2: 15 }, { x: 5 }], [{ m1: 2.5, c1: 4, m2: 1, c2: 16 }, { x: 8 }],
    [{ m1: 3, c1: 6, m2: 2, c2: 13 }, { x: 7 }], [{ m1: -1, c1: 20, m2: 1, c2: 6 }, { x: 7 }], [{ m1: 2, c1: 1, m2: -1, c2: 22 }, { x: 7 }],
  ),
  steps: ({ given: { m1, c1, m2, c2 }, answer: { x } }) => {
    const n = (a: number) => (a < 0 ? `(${fmt(a)})` : fmt(a));
    return [
      `Where they meet, both give the same height: ${fmt(m1)} × x + ${fmt(c1)} = ${fmt(m2)} × x + ${fmt(c2)}.`,
      `Get the x parts on one side and the plain numbers on the other: (${fmt(m1)} \u2212 ${n(m2)}) × x = ${fmt(c2)} \u2212 ${fmt(c1)}.`,
      `${fmt(m1 - m2)} × x = ${fmt(c2 - c1)}, so x = ${fmt(c2 - c1)} ÷ ${n(m1 - m2)} = ${fmt(x)}`,
    ];
  },
  pick: {
    ask: 'Blue gains on purple by the same amount every step. Which formula tells you how many steps until they meet?',
    right: { math: ['x = {c_2 - c_1|m_1 - m_2}'], why: 'It\'s the gap at the start divided by how much of it closes each step.' },
    wrong: [
      { math: ['x = {c_1 - c_2|m_1 - m_2}'], why: 'One of the subtractions is the wrong way round, so x comes out negative. That\'s before the start.' },
      { math: ['x = {c_1 + c_2|m_1 + m_2}'], why: 'What matters is the difference between the paths. Adding loses that.' },
    ],
  },
  why: 'Two rules that must both be true are called simultaneous equations. Shops use them to find when two deals cost the same.',
  T: () => 3,
  curve: (v) => [...span(40, (u) => pairG.at(v.x * u, first(v, v.x * u))), ...span(40, (u) => pairG.at(v.x * (1 - u), second(v, v.x * (1 - u))))],
  judge(v) {
    const d = first(v, v.x) - second(v, v.x), starts = v.c1 - v.c2;
    if (Math.abs(d) <= 0.3) return { ok: true, text: 'They shake hands.' };
    return {
      ok: false,
      text: d * starts > 0 ? `They stop too soon, still ${fmt(Math.abs(d), 1)} apart.` : `They walked past each other, and now they're ${fmt(Math.abs(d), 1)} apart.`,
      gap: { from: pairG.at(v.x, first(v, v.x), 0.4), to: pairG.at(v.x, second(v, v.x), 0.4), label: `${fmt(Math.abs(d))} apart` },
    };
  },
  box: () => pairG.box(3),
  tick: () => [34, 17, 0],
  draw(k, v, s) {
    pairG.draw(k);
    // While solving, only the start of each path shows, so the answer can't be read off.
    const to = s.known ? 12 : 1;
    for (const [path, colour] of [[first, k.pal.x], [second, k.pal.z]] as const) {
      const end = [31, -1].map((y) => (y - path(v, 0)) / (path(v, 1) - path(v, 0))).filter((x) => x > 0);
      k.line(pairG.plot((x) => path(v, x), 0, Math.min(to, ...end), 2), colour, 3.5);
    }
    k.label('1', add(pairG.at(0, v.c1), [-0.9, 0.7, 0]), k.pal.x, 16);
    k.label('2', add(pairG.at(0, v.c2), [-0.9, 0.7, 0]), k.pal.z, 16);
    const x = s.known ? v.x * part(s.t, 1.8) : 0;
    const a = pairG.at(x, first(v, x), 0.5), b = pairG.at(x, second(v, x), 0.5);
    k.ball(add(a, [0, 0.3, 0]), 0.6, k.pal.x);
    k.ball(add(b, [0, 0.3, 0]), 0.6, k.pal.z);
    if (s.known) k.line([a, b], k.pal.pen, 3, { dash: true });
  },
};

// ---------------------------------------------------------------- shortcut

const straight = (v: Vals) => Math.hypot(v.x, v.y, v.z);
const shortcut: Level = {
  id: 'shortcut', title: 'Shortcut', branch: 'pure', stars: 2, after: 'cross', world: 'desk', curveColour: 'z', close: 0.3,
  free: ['z'],
  vars: { z: V('z', 'to the side', 'm', 'z', 0, 14), x: V('x', 'along', 'm', 'x', 0, 10), y: V('y', 'height of the post', 'm', 'y', 0, 12) },
  mission: (v) => `The rope is ${fmt(v.d)} m long and tied in the corner. The post is ${fmt(v.y)} m tall and stands ${fmt(v.x)} m along. How far to the side must it go for the rope to just reach its top?`,
  openMission: (v) => `The rope is ${fmt(v.d)} m long. Place the post so that the rope just reaches its top.`,
  dragTip: 'Drag the foot of the post across the floor.',
  lines: [L('d', 'straight through the air', 'm', 'none', 'd = sqrt(x^2 + y^2 + z^2)', (v) => ({ n: v.d, tol: 0.25 }))],
  reading: 'Square each number, add them all up, and only then take the root.',
  handle: { floor: true, at: (v) => [v.x, 0, v.z], set: (p) => ({ z: p[2] }) },
  explore: { given: { x: 2, y: 3, d: 7 }, answer: { z: 6 }, start: { z: 2 } },
  pool: puzzles([{ x: 1, y: 4, d: 9 }, { z: 8 }], [{ x: 4, y: 4, d: 9 }, { z: 7 }], [{ x: 2, y: 6, d: 11 }, { z: 9 }], [{ x: 6, y: 6, d: 11 }, { z: 7 }], [{ x: 3, y: 4, d: 13 }, { z: 12 }], [{ x: 2, y: 10, d: 15 }, { z: 11 }]),
  steps: ({ given: { x, y, d }, answer: { z } }) => [
    `Square both sides to lose the root: ${d}² = ${x}² + ${y}² + z².`,
    `That's ${d * d} = ${x * x} + ${y * y} + z², so z² = ${d * d - x * x - y * y}.`,
    `The square root of ${d * d - x * x - y * y} is ${fmt(z)}, so z = ${fmt(z)}`,
  ],
  pick: {
    ask: 'You know how far along, how far up and how far to the side. Which formula gives the straight distance?',
    right: { why: 'It\'s Pythagoras twice: once flat on the floor, and once more for the height.' },
    wrong: [
      { math: ['d = x + y + z'], why: 'That\'s the long way round, along the edges. The straight way is always shorter.' },
      { math: ['d = sqrt(x + y + z)'], why: 'The squares are missing. A rope to a post 9 m away would be 3 m long.' },
    ],
  },
  why: 'It works in any number of directions. Music apps use it with hundreds of them to find songs that are close to each other.',
  T: () => 2.5,
  curve: (v) => span(50, (u) => [v.x * u, v.y * u, v.z * u]),
  judge(v) {
    const got = straight(v);
    return check(got, v.d, 0.25, {
      ok: 'The rope is tight, and it just reaches.',
      low: `The top is only ${fmt(got, 1)} m away, so the ${fmt(v.d)} m rope hangs loose.`,
      high: `The top is ${fmt(got, 1)} m away, and the rope is only ${fmt(v.d)} m long.`,
    });
  },
  box: () => [[-2, 0, 14], [12, 12, -2]],
  view: [0.75, 0.5, -1],
  tick: (v) => [v.x, v.y + 3, 0],
  draw(k, v, s) {
    const O: V3 = [0, 0, 0];
    for (let i = 0; i <= 14; i += 2) { k.line([[0, 0.04, i], [12, 0.04, i]], k.pal.minor, 1.5); if (i <= 12) k.line([[i, 0.04, 0], [i, 0.04, 14]], k.pal.minor, 1.5); }
    k.line([O, [12, 0, 0]], k.pal.x, 3); k.line([O, [0, 0, 14]], k.pal.z, 3); k.line([O, [0, 12, 0]], k.pal.y, 3);
    for (let n = 4; n <= 12; n += 4) { k.label(String(n), [n, 0, -0.9], k.pal.x, 14, { light: true }); k.label(String(n), [-0.9, 0, n], k.pal.z, 14, { light: true }); k.label(String(n), [-0.7, n, 0], k.pal.y, 14, { light: true }); }
    k.ball(O, 0.35, k.pal.pen);
    k.line([[v.x, 0.05, 0], [v.x, 0.05, 14]], k.pal.soft, 2, { dash: true });
    if (!s.known) { k.label('x', [v.x / 2, 0.6, -0.6], k.pal.x, 23, { maths: true }); return; }
    const foot: V3 = [v.x, 0, v.z], top: V3 = [v.x, v.y, v.z];
    k.rod(foot, top, 0.22, k.pal.ink);
    k.ball(top, 0.4, k.pal.mark);
    k.line([O, [v.x, 0.06, 0]], k.pal.x, 5); k.line([[v.x, 0.06, 0], [v.x, 0.06, v.z]], k.pal.z, 5); k.line([foot, top], k.pal.y, 5);
    k.line([O, [v.x, 0.06, v.z]], k.pal.soft, 2, { dash: true });
    k.label('x', [v.x / 2, 0.6, -0.6], k.pal.x, 23, { maths: true });
    k.label('z', [v.x + 0.9, 0.5, v.z / 2], k.pal.z, 23, { maths: true });
    k.label('y', [v.x + 0.9, v.y / 2, v.z], k.pal.y, 23, { maths: true });
    if (s.t === null) return;
    const got = straight(v), reach = Math.min(1, (v.d / Math.max(0.1, got))) * Math.min(1, s.t / 1.8), slack = Math.max(0, v.d - got) * 0.6;
    k.line(span(30, (u) => [v.x * u * reach, Math.max(0.05, v.y * u * reach - slack * Math.sin(Math.PI * u)), v.z * u * reach]), k.pal.pen, 6);
  },
};

// ---------------------------------------------------------------- dolphin

const sea = new Graph({ x: [0, 14], y: [-25, 20], xs: 'x', ys: 'y', w: 32, h: 20 });
const leap = (v: Vals, x: number) => v.a * x * x + v.b * x + v.c;
const landing = (v: Vals) => (-v.b - Math.sqrt(Math.max(0, v.b * v.b - 4 * v.a * v.c))) / (2 * v.a);
function dolphin(k: Kit, at: V3, slope: number) {
  const n = Math.hypot(1, slope), d: V3 = [1 / n, slope / n, 0], up: V3 = [-d[1], d[0], 0];
  for (let i = -3; i <= 3; i++) k.ball(add(add(at, d, i * 0.42), up, -0.05 * i * i), 0.62 - Math.abs(i) * 0.12, k.pal.soft);
  k.cone(add(add(at, d, 1.75), up, -0.5), d, 0.18, 0.8, k.pal.soft);
  k.cone(add(at, up, 0.85), add(up, d, -0.5), 0.22, 0.8, k.pal.soft);
  k.box(add(add(at, d, -1.7), up, -0.5), [0.5, 0.12, 1.5], k.pal.soft, { turn: [0, 0, Math.atan2(d[1], d[0])] });
  k.ball(add(add(add(at, d, 1.1), up, 0.1), [0, 0, -0.42]), 0.09, k.pal.ink, { flat: true });
}
const roots: Level = {
  id: 'roots', title: 'Two ways to land', branch: 'pure', stars: 3, after: 'shortcut', world: 'desk', curveColour: 'y', close: 0.5,
  free: ['x'],
  vars: { x: V('x', 'how far along', '', 'x', 0, 14), a: V('a', 'how it bends', '', 'none', -2, -0.2), b: V('b', 'how steeply it starts', '', 'none', 2, 14), c: V('c', 'how deep it starts', '', 'y', -25, 0) },
  mission: (v) => `A dolphin leaps from ${fmt(-v.c)} m down. Put the ring where it goes through the surface. There are two right places.`,
  openMission: () => 'Put the ring where the dolphin goes through the surface. There are two right places.',
  dragTip: 'Drag the ring along the dolphin\'s path.',
  lines: [L('y', 'height above the water', 'm', 'y', 'y = a * x^2 + b * x + c', () => ({ n: 0, tol: 0.5 }))],
  reading: 'x² means x × x. The surface is at height 0, so you want y to come out as 0.',
  handle: { at: (v) => sea.at(v.x, leap(v, v.x)), set: (p) => ({ x: sea.back(p)[0] }) },
  explore: { given: { a: -1, b: 10, c: -16 }, answer: { x: 8 }, start: { x: 5 } },
  pool: puzzles([{ a: -1, b: 9, c: -14 }, { x: 7 }], [{ a: -1, b: 12, c: -20 }, { x: 10 }], [{ a: -0.5, b: 6, c: -10 }, { x: 10 }], [{ a: -1, b: 11, c: -24 }, { x: 8 }], [{ a: -0.5, b: 6, c: -5.5 }, { x: 11 }], [{ a: -1, b: 8, c: -7 }, { x: 7 }]),
  steps: ({ given: { a, b, c }, answer: { x } }) => {
    const in_ = b * b - 4 * a * c, r = Math.sqrt(in_);
    return [
      `Start with the part under the root: b² \u2212 4ac = ${fmt(b * b)} \u2212 4 × (${fmt(a)}) × (${fmt(c)}) = ${fmt(in_)}.`,
      `Its square root is ${fmt(r)}. That's how far the two answers are pushed apart.`,
      `x = (\u2212${fmt(b)} ± ${fmt(r)}) ÷ (${fmt(2 * a)}). With + it's ${fmt((-b + r) / (2 * a))}, on the way up. With \u2212 it's ${fmt(x)}, on the way down. Both are right.`,
    ];
  },
  pick: {
    ask: 'You want every x that makes ax² + bx + c come out as 0. Which formula finds the place where it lands?',
    right: { math: ['x = {-b - sqrt(b^2 - 4 * a * c)|2 * a}'], why: 'This is the quadratic formula. Books write ± in front of the root: − gives the landing here, and + gives the place it jumped out.' },
    wrong: [
      { math: ['x = {-b - sqrt(b^2 + 4 * a * c)|2 * a}'], why: 'Nearly. The sign under the root is wrong, so it lands in the wrong place.' },
      { math: ['x = {-b|2 * a}'], why: 'Without the root you get the point halfway between the answers. That\'s the top of the leap.' },
    ],
  },
  why: 'A curve with x² in it can cross a line twice, touch it once or miss it completely. The part under the root tells you which.',
  T: () => 3,
  curve: (v) => sea.plot((x) => leap(v, x), 0, v.x),
  judge(v) {
    const y = leap(v, v.x), far = landing(v);
    if (Math.abs(y) <= 0.5) return { ok: true, text: v.x > -v.b / (2 * v.a) ? 'Splash! Right through the ring on the way down.' : 'Up through the ring! That\'s the first of the two places.' };
    return {
      ok: false, text: y > 0 ? `At ${fmt(v.x)} the dolphin is ${fmt(y, 1)} m up in the air.` : `At ${fmt(v.x)} the dolphin is ${fmt(-y, 1)} m under water${v.x > far ? '. It landed before that' : ''}.`,
      gap: { from: sea.at(v.x, y, 0.4), to: sea.at(v.x, 0, 0.4), label: `${fmt(Math.abs(y), 1)} too ${y > 0 ? 'high' : 'low'}` },
    };
  },
  box: () => sea.box(4),
  tick: () => [34, 20, 0],
  draw(k, v, s) {
    sea.draw(k);
    const low = sea.at(0, -25)[1], top = sea.at(0, 0)[1];
    k.box([16, (low + top) / 2, -0.2], [32, top - low, 3.6], k.pal.water, { opacity: 0.32 });
    if (!s.known) { dolphin(k, sea.at(0.3, leap(v, 0.3), 1.5), 3); return; }
    k.line(sea.plot((x) => leap(v, x)).filter((p) => p[1] > low - 0.5), k.pal.soft, 2, { dash: true });
    k.ring(sea.at(v.x, 0, 1.5), [0, 1, 0], 1.2, 0.17, Math.abs(leap(v, v.x)) <= 0.5 ? k.pal.y : k.pal.pen);
    k.label('x', add(sea.at(v.x, 0, 1.5), [0, 1.3, 0]), k.pal.x, 23, { maths: true });
    const x = v.x * (s.t === null ? 0.02 : part(s.t, 3));
    dolphin(k, sea.at(x, leap(v, x), 1.5), (2 * v.a * x + v.b) * (20 / 45) / (32 / 14));
  },
};

// ---------------------------------------------------------------- growing fast

const grow = new Graph({ x: [0, 8], y: [0, 140], xs: 't', ys: 'N', xl: 'hours', w: 24, h: 17 });
const many = (v: Vals, t: number) => v.N0 * 2 ** t;
const growing: Level = {
  id: 'growing', title: 'Growing fast', branch: 'pure', stars: 3, after: 'roots', world: 'desk', curveColour: 'y', close: 0.5,
  free: ['t'],
  vars: { t: V('t', 'time', 'hours', 'x', 0, 8), N0: V('N_0', 'how many at the start', '', 'none', 1, 20, { step: 1 }) },
  mission: (v) => `There are ${v.N0} bugs in the dish, and the number doubles every hour. After how many hours will there be ${fmt(v.N)}?`,
  openMission: (v) => `The bugs double every hour. Stop the clock when there are ${fmt(v.N)}.`,
  dragTip: 'Drag the end of the curve along.',
  lines: [L('N', 'how many bugs', '', 'y', 'N = N_0 * 2^t', (v) => ({ n: v.N, tol: v.N * 0.04 }))],
  reading: '2 to the power t means t twos multiplied together. After 3 hours that\'s 2 × 2 × 2 = 8 times as many.',
  handle: { at: (v) => grow.at(v.t, many(v, v.t)), set: (p) => ({ t: grow.back(p)[0] }) },
  explore: { given: { N0: 3, N: 96 }, answer: { t: 5 }, start: { t: 1 } },
  pool: puzzles([{ N0: 5, N: 80 }, { t: 4 }], [{ N0: 2, N: 128 }, { t: 6 }], [{ N0: 7, N: 56 }, { t: 3 }], [{ N0: 4, N: 128 }, { t: 5 }], [{ N0: 5, N: 113 }, { t: 4.5 }], [{ N0: 1, N: 128 }, { t: 7 }]),
  steps: ({ given: { N0, N }, answer: { t } }) => [
    `How many times bigger? ${N} ÷ ${N0} = ${fmt(N / N0)}. So 2 to the power t is ${fmt(N / N0)}.`,
    `Now ask: how many doublings make ${fmt(N / N0)}? That question is what log₂ means. Try 2, 4, 8, 16 and so on.`,
    `log₂(${fmt(N / N0)}) = ${fmt(t, 1)}, so t = ${fmt(t, 1)}`,
  ],
  pick: {
    ask: 'You know how many there are at the start and how many you want. Which formula gives the time?',
    right: { math: ['t = log2({N|N_0})'], why: 'A log undoes a power. It counts how many doublings it takes to get there.' },
    wrong: [
      { math: ['t = {N|N_0}'], why: 'That\'s how many times bigger it gets, not how long it takes.' },
      { math: ['t = {N|2 * N_0}'], why: 'That treats doubling as adding the same amount every hour. Doubling speeds up as it goes.' },
    ],
  },
  why: 'Fold a piece of paper 42 times, if you could, and it would reach the Moon. That\'s how fast doubling grows.',
  T: () => 4,
  curve: (v) => grow.plot((t) => many(v, t), 0, v.t),
  judge(v) {
    const n = many(v, v.t);
    return check(n, v.N, v.N * 0.04, { ok: `${fmt(n, 0)} bugs, right on time.`, low: `Only ${fmt(n, 0)} bugs by then. Give them longer.`, high: `${fmt(n, 0)} bugs already! That was too long.` }, (m) => grow.at(v.t, m));
  },
  box: () => [[-3.5, 0, 2], [44, 22, -8]],
  tick: () => [42, 14, 0],
  draw(k, v, s) {
    grow.draw(k);
    grow.goalY(k, v.N, fmt(v.N));
    const t = s.known ? v.t * (s.t === null ? 1 : part(s.t, 4)) : 0, n = Math.round(Math.min(260, many(v, t)));
    k.disc([35, 0.05, -2], 7.4, k.pal.water, { opacity: 0.25 });
    k.ring([35, 0.4, -2], [0, 1, 0], 7.5, 0.2, k.pal.soft);
    // Sunflower spacing keeps them evenly spread however many there are.
    for (let i = 0; i < n; i++) { const r = 6.9 * Math.sqrt((i + 0.5) / 262), a = i * 2.39996; k.ball([35 + r * Math.cos(a), 0.35, -2 + r * Math.sin(a)], 0.24, k.pal.y, { flat: true }); }
    k.label(`${n}`, [35, 3.4, 5], k.pal.ink, 21);
    if (s.known) grow.drop(k, t, many(v, t));
  },
};

// ---------------------------------------------------------------- how steep

const ramp = new Graph({ x: [0, 12], y: [0, 24], xs: 'x', ys: 'y', w: 30, h: 17 });
const hill = (v: Vals, x: number) => v.a * x ** v.n;
const steepness = (v: Vals, x: number) => v.n * v.a * x ** (v.n - 1);
const ride = (v: Vals, at: number) => (x: number) => (x <= at ? hill(v, x) : hill(v, at) + steepness(v, at) * (x - at));
const steep: Level = {
  id: 'steep', title: 'How steep', branch: 'pure', stars: 4, after: 'growing', world: 'desk', curveColour: 'x', close: 0.4,
  free: ['x'],
  vars: { x: V('x', 'where it leaves the curve', '', 'x', 0.5, 12), a: V('a', 'size of the curve', '', 'none', 0.01, 0.4, { step: 0.01 }), n: V('n', 'power', '', 'none', 2, 4, { step: 1 }) },
  mission: (v) => `The track is y = ${fmt(v.a)}x${v.n === 2 ? '²' : v.n === 3 ? '³' : '⁴'} and gets steeper all the way. The cart needs to leave it with a slope of exactly ${fmt(v.m)}. Where should the track end?`,
  openMission: (v) => `Let the cart leave the track where the slope is exactly ${fmt(v.m)}.`,
  dragTip: 'Drag the end of the track along the curve.',
  lines: [L('m', 'slope where it leaves', '', 'y', 'm = n * a * x^(n - 1)', (v) => ({ n: v.m, tol: 0.07 }))],
  reading: 'Bring the power down to the front, then make it one smaller. So the slope of x³ is 3x². This is called the derivative.',
  handle: { at: (v) => ramp.at(v.x, hill(v, v.x)), set: (p) => ({ x: ramp.back(p)[0] }) },
  explore: { given: { n: 2, a: 0.1, m: 1.6 }, answer: { x: 8 }, start: { x: 2 } },
  pool: puzzles([{ n: 2, a: 0.2, m: 1.6 }, { x: 4 }], [{ n: 2, a: 0.05, m: 1 }, { x: 10 }], [{ n: 3, a: 0.01, m: 1.08 }, { x: 6 }], [{ n: 3, a: 0.02, m: 1.5 }, { x: 5 }], [{ n: 3, a: 0.01, m: 1.92 }, { x: 8 }], [{ n: 2, a: 0.25, m: 2.5 }, { x: 5 }]),
  steps: ({ given: { n, a, m }, answer: { x } }) => {
    const c = n * a;
    return [
      `Bring the power down: the slope is ${n} × ${a} × x${n > 2 ? '²' : ''} = ${fmt(c)}x${n > 2 ? '²' : ''}.`,
      `Set that equal to ${fmt(m)} and divide: ${fmt(m)} ÷ ${fmt(c)} = ${fmt(m / c)}${n > 2 ? ', so x² = ' + fmt(m / c) : ''}.`,
      n > 2 ? `The square root of ${fmt(m / c)} is ${fmt(x)}, so x = ${fmt(x)}` : `So x = ${fmt(x)}`,
    ];
  },
  pick: {
    ask: 'The track is y = axⁿ. Which formula tells you how steep it is at x?',
    right: { why: 'The power comes down to the front and drops by one. You\'ve just used calculus.' },
    wrong: [
      { math: ['m = a * x^n'], why: 'That\'s how high the track is, not how steep.' },
      { math: ['m = n * a * x^n'], why: 'The power came down to the front, but it also has to go down by one.' },
    ],
  },
  why: 'Speed is the slope of distance, and acceleration is the slope of speed. Derivatives are how we talk about change.',
  T: () => 3,
  curve: (v) => ramp.plot(ride(v, v.x), 0, 12, 120),
  judge: (v) => check(steepness(v, v.x), v.m, 0.07, {
    ok: 'It flies off at exactly the right slope.',
    low: `The slope there is only ${fmt(steepness(v, v.x))}. The track gets steeper further on.`,
    high: `The slope there is ${fmt(steepness(v, v.x))}. The cart left it too late.`,
  }),
  box: () => ramp.box(3),
  tick: () => [34, 17, 0],
  draw(k, v, s) {
    ramp.draw(k);
    // The gate sits where a cart leaving at the right slope reaches the edge of the paper.
    const x0 = Math.min(12, (v.m / (v.n * v.a)) ** (1 / (v.n - 1))), y = ride(v, x0)(12), gate = ramp.at(12, Math.min(24, y), 0.9);
    k.ring(gate, [1, (v.m * 17 / 24) / 2.5, 0], 1.2, 0.18, k.pal.pen);
    k.label(`slope ${fmt(v.m)}`, add(gate, [-0.4, 2.2, 0]), k.pal.pen, 16);
    if (!s.known) { k.line(ramp.plot((x) => hill(v, x), 0, 2, 20), k.pal.ink, 5); return; }
    k.line(ramp.plot((x) => hill(v, x), 0, v.x, 60), k.pal.ink, 6);
    k.strip(ramp.plot((x) => hill(v, x), 0, v.x, 60), ramp.plot(() => 0, 0, v.x, 60), k.pal.x, 0.18);
    const m = steepness(v, v.x), h = hill(v, v.x);
    if (v.x < 10.5) {
      k.line([ramp.at(v.x, h), ramp.at(v.x + 1, h), ramp.at(v.x + 1, h + m)], k.pal.y, 3);
      k.label('m', add(ramp.at(v.x + 1, h + m / 2), [0.9, 0, 0]), k.pal.y, 21, { maths: true });
      k.label('1', add(ramp.at(v.x + 0.5, h), [0, -0.8, 0]), k.pal.y, 14);
    }
    const x = s.t === null ? 0.4 : 12 * part(s.t, 3), at = ramp.at(x, ride(v, v.x)(x), 0.9), tilt = Math.atan((steepness(v, Math.min(x, v.x)) * 17 / 24) / 2.5);
    k.box(add(at, [-0.7 * Math.sin(tilt), 0.7 * Math.cos(tilt), 0]), [2, 0.8, 1.2], k.pal.mark, { turn: [0, 0, tilt] });
    for (const d of [-0.6, 0.6]) k.rod(add(at, [d * Math.cos(tilt) - 0.25 * Math.sin(tilt), d * Math.sin(tilt) + 0.25 * Math.cos(tilt), -0.7]), add(at, [d * Math.cos(tilt) - 0.25 * Math.sin(tilt), d * Math.sin(tilt) + 0.25 * Math.cos(tilt), 0.7]), 0.3, k.pal.ink);
  },
};

// ---------------------------------------------------------------- highest point

const peakG = new Graph({ x: [0, 14], y: [0, 22], xs: 'x', ys: 'y', w: 32, h: 17 });
const dome = (v: Vals, x: number) => v.b * x - v.a * x * x;
const highest: Level = {
  id: 'highest', title: 'Highest point', branch: 'pure', stars: 4, after: 'steep', world: 'desk', curveColour: 'x', close: 0.4,
  free: ['x'],
  vars: { x: V('x', 'how far along', '', 'x', 0, 14), a: V('a', 'how it bends', '', 'none', 0.1, 1, { step: 0.05 }), b: V('b', 'slope at the bottom', '', 'none', 1, 8) },
  mission: (v) => `The hill is y = ${fmt(v.b)}x \u2212 ${fmt(v.a)}x². Put the flag on the very top, where the ground is flat.`,
  openMission: () => 'Put the flag on the very top of the hill, where the ground is flat.',
  dragTip: 'Drag the flag along the hill. Watch the board under it tilt.',
  lines: [L('y', 'height of the hill', '', 'y', 'y = b * x - a * x^2'), L('m', 'slope under the flag', '', 'x', 'm = b - 2 * a * x', () => ({ n: 0, tol: 0.1 }))],
  reading: 'The second line is the slope of the first. The slope of bx is b, and the slope of ax² is 2ax.',
  handle: { at: (v) => peakG.at(v.x, dome(v, v.x)), set: (p) => ({ x: peakG.back(p)[0] }) },
  explore: { given: { a: 0.5, b: 6 }, answer: { x: 6 }, start: { x: 2 } },
  pool: puzzles([{ a: 0.25, b: 4 }, { x: 8 }], [{ a: 0.2, b: 4 }, { x: 10 }], [{ a: 0.3, b: 3 }, { x: 5 }], [{ a: 0.3, b: 4.2 }, { x: 7 }], [{ a: 0.2, b: 3.6 }, { x: 9 }], [{ a: 0.4, b: 4 }, { x: 5 }]),
  steps: ({ given: { a, b }, answer: { x } }) => [
    `At the top you're no longer going up and not yet going down, so the slope is 0.`,
    `Put 0 in for m: 0 = ${fmt(b)} \u2212 2 × ${fmt(a)} × x. So ${fmt(2 * a)} × x = ${fmt(b)}.`,
    `${fmt(b)} ÷ ${fmt(2 * a)} = ${fmt(x)}, so x = ${fmt(x)}`,
  ],
  pick: {
    ask: 'The slope of this hill is b − 2ax. Which formula finds the top?',
    right: { math: ['x = {b|2 * a}'], why: 'Set the slope to 0 and turn it round. Every smooth top and every smooth bottom has a slope of 0.' },
    wrong: [
      { math: ['x = {b|a}'], why: 'That\'s where the hill gets back down to the ground, twice as far along as the top.' },
      { math: ['x = {a|2 * b}'], why: 'Upside down. A hill that starts steeper has its top further along, so b belongs on the top.' },
    ],
  },
  why: 'Finding the flat spot is how computers find the best of anything: the cheapest route, the strongest shape, the right guess.',
  T: () => 3,
  curve: (v) => peakG.plot((x) => dome(v, x), 0, v.x),
  judge(v) {
    const m = v.b - 2 * v.a * v.x;
    return check(-m, 0, 0.1, {
      ok: `The board lies flat. You're at the top, ${fmt(dome(v, v.x), 1)} up.`,
      low: `The ground is still going up there, with a slope of ${fmt(m)}.`,
      high: `The ground is already going down there, with a slope of ${fmt(m)}.`,
    });
  },
  box: () => peakG.box(4),
  tick: () => add(peakG.at(12.5, 0), [0, 14, 0]),
  draw(k, v, s) {
    peakG.draw(k);
    const end = s.known ? Math.min(14, v.b / v.a) : 1.2;
    const top = peakG.plot((x) => dome(v, x), 0, end), deep = top.map((p): V3 => [p[0], p[1], -1.6]);
    k.strip(top, deep, k.pal.y, 0.45);
    k.strip(deep, top.map((p): V3 => [p[0], peakG.at(0, 0)[1], -1.6]), k.pal.y, 0.2);
    k.line(deep, k.pal.y, 2.5);
    if (!s.known) return;
    const x = v.x * part(s.t, 3), at: V3 = add(peakG.at(x, dome(v, x)), [0, 0.1, -1]), up = ((v.b - 2 * v.a * x) * 17 / 22) / (32 / 14), n = Math.hypot(1, up);
    if (at[1] < 0.8) return;
    k.rod(add(at, [-2.8 / n, (-2.8 * up) / n, 0]), add(at, [2.8 / n, (2.8 * up) / n, 0]), 0.16, k.pal.x);
    k.rod(at, add(at, [0, 3.4, 0]), 0.09, k.pal.ink);
    k.box(add(at, [0.95, 2.8, 0]), [1.8, 1.1, 0.08], k.pal.pen);
  },
};

// ---------------------------------------------------------------- paint the area

const wall = new Graph({ x: [0, 10], y: [0, 20], xs: 'x', ys: 'y', w: 25, h: 17 });
const under = (v: Vals, x: number) => (v.a * x ** (v.n + 1)) / (v.n + 1);
const paint: Level = {
  id: 'paint', title: 'Paint the area', branch: 'pure', stars: 4, after: 'highest', world: 'desk', curveColour: 'y', close: 0.4,
  free: ['x'],
  vars: { x: V('x', 'how far you paint', 'm', 'x', 0, 10), a: V('a', 'size of the curve', '', 'none', 0.02, 2, { step: 0.01 }), n: V('n', 'power', '', 'none', 1, 3, { step: 1 }) },
  mission: (v) => `The top of the wall is the curve y = ${v.a === 1 ? '' : fmt(v.a)}x${['', '', '²', '³'][v.n]}. You have paint for ${fmt(v.A)} square metres. How far along can you paint?`,
  openMission: (v) => `Use up exactly ${fmt(v.A)} square metres of paint on the wall under the curve.`,
  dragTip: 'Drag the edge of the paint along.',
  lines: [L('A', 'area painted', 'm²', 'y', 'A = {a * x^(n + 1)|n + 1}', (v) => ({ n: v.A, tol: v.A * 0.04 }))],
  reading: 'It\'s the slope rule backwards. Make the power one bigger, then divide by the new power. This is called an integral, ∫.',
  handle: { at: (v) => wall.at(v.x, v.a * v.x ** v.n), set: (p) => ({ x: wall.back(p)[0] }) },
  explore: { given: { n: 1, a: 1, A: 32 }, answer: { x: 8 }, start: { x: 3 } },
  pool: puzzles([{ n: 1, a: 2, A: 49 }, { x: 7 }], [{ n: 2, a: 0.3, A: 12.5 }, { x: 5 }], [{ n: 2, a: 0.5, A: 36 }, { x: 6 }], [{ n: 3, a: 0.04, A: 12.96 }, { x: 6 }], [{ n: 1, a: 0.5, A: 20.25 }, { x: 9 }], [{ n: 2, a: 0.2, A: 22.9 }, { x: 7 }]),
  steps: ({ given: { n, a, A }, answer: { x } }) => {
    const p = (A * (n + 1)) / a, name = ['', '', 'x²', 'x³', 'x⁴'][n + 1];
    return [
      `The new power is ${n} + 1 = ${n + 1}, so A = ${fmt(a)} × ${name} ÷ ${n + 1}.`,
      `Undo it one step at a time: ${fmt(A)} × ${n + 1} ÷ ${fmt(a)} = ${fmt(p, 1)}. So ${name} = ${fmt(p, 1)}.`,
      `Undo the power with a ${['', '', 'square root', 'cube root', 'square root, twice'][n + 1]}: x = ${fmt(x, 1)}`,
    ];
  },
  pick: {
    ask: 'The wall\'s top edge is y = axⁿ. Which formula gives the area under it, from 0 to x?',
    right: { why: 'Slice the wall into thin strips and add them all up. The power goes up by one, and you divide by the new power.' },
    wrong: [
      { math: ['A = a * x^(n + 1)'], why: 'That\'s the whole box around the curve. The curve only fills part of it.' },
      { math: ['A = n * a * x^(n - 1)'], why: 'That\'s the slope rule. You need the same trick backwards.' },
    ],
  },
  why: 'Slopes and areas undo each other. That surprise is so useful it\'s called the fundamental theorem of calculus.',
  T: () => 3,
  curve: (v) => [...wall.plot((x) => v.a * x ** v.n, 0, v.x, 60), ...span(20, (u) => wall.at(v.x, v.a * v.x ** v.n * (1 - u)))],
  judge: (v) => check(under(v, v.x), v.A, v.A * 0.04, {
    ok: 'The last drop of paint covers the last bit of wall.',
    low: `That only uses paint for ${fmt(under(v, v.x), 1)} m². There's some left.`,
    high: `That needs paint for ${fmt(under(v, v.x), 1)} m². You ran out before the end.`,
  }),
  box: () => [[-3.5, 0, 2], [41, 22, -6]],
  tick: () => [38, 17, 0],
  draw(k, v, s) {
    wall.draw(k);
    const u = s.t === null ? 0 : part(s.t, 3), x = v.x * u, used = s.known ? under(v, x) : 0;
    // Painting stops when the pot is empty.
    const stop = Math.min(x, ((v.A * (v.n + 1)) / v.a) ** (1 / (v.n + 1)));
    if (s.known) {
      const f = (q: number) => v.a * q ** v.n;
      k.line(wall.plot(f, 0, Math.min(10, (20 / v.a) ** (1 / v.n))), k.pal.soft, 2, { dash: true });
      k.strip(wall.plot(f, 0, v.x, 50), wall.plot(() => 0, 0, v.x, 50), k.pal.y, 0.13);
      for (let i = 1; i < 16; i++) k.line([wall.at((v.x * i) / 16, 0), wall.at((v.x * i) / 16, f((v.x * i) / 16))], k.pal.y, 1, { opacity: 0.5 });
      if (s.t !== null) {
        k.strip(wall.plot(f, 0, stop, 50), wall.plot(() => 0, 0, stop, 50), k.pal.y, 0.75);
        const at = wall.at(stop, f(stop) * 0.5, 0.8);
        k.rod([at[0], at[1] - 1, at[2]], [at[0], at[1] + 1, at[2]], 0.45, k.pal.face);
        k.rod(at, add(at, [1.6, -3, -1.5]), 0.1, k.pal.ink);
      }
      k.label('A', wall.at(v.x * 0.72, f(v.x * 0.72) * 0.35, 0.5), k.pal.ink, 25, { maths: true });
    }
    tank(k, 31, 38, -1, 10 * Math.max(0, 1 - used / v.A), 10);
    k.label(`paint for ${fmt(v.A)} m²`, [34.5, 11.4, -1], k.pal.ink, 15);
  },
};

// ---------------------------------------------------------------- turning

const disk = new Graph({ x: [-12, 12], y: [-12, 12], xs: 'x', ys: 'y', w: 25, h: 25 });
const polar = (r: number, deg: number, front = 0.08) => disk.at(r * Math.cos(deg * RAD), r * Math.sin(deg * RAD), front);
const dir = (x: number, y: number) => ((Math.atan2(y, x) / RAD) % 360 + 360) % 360;
const turned = (v: Vals, deg = v.θ): [number, number] => {
  const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD);
  return [v.x * c - v.y * s, v.x * s + v.y * c];
};
function ship(k: Kit, pts: (x: number, y: number) => V3, colour: string, opacity = 1) {
  // Drawn pointing along x, 10 long, then turned by `pts`.
  const shape: [number, number][] = [[10, 0], [3, 2], [-2, 2], [-5, 4.5], [-4, 0], [-5, -4.5], [-2, -2], [3, -2], [10, 0]];
  k.line(shape.map(([x, y]) => pts(x, y)), colour, 4, { opacity });
  k.line([pts(-2, 0), pts(5, 0)], colour, 2, { opacity });
}
const turnShip: Level = {
  id: 'turn', title: 'Turn the ship', branch: 'pure', stars: 4, after: 'paint', world: 'space', curveColour: 'x', close: 0.7,
  free: ['θ'],
  vars: { θ: V('θ', 'turn', '°', 'none', 0, 355, { step: 1 }), x: V('x', 'nose along', '', 'x', -10, 10), y: V('y', 'nose up', '', 'y', -10, 10) },
  mission: (v) => `The ship's nose is at (${fmt(v.x)}, ${fmt(v.y)}). Turn the ship anticlockwise about its centre until the nose is at the beacon, (${fmt(v.X)}, ${fmt(v.Y)}).`,
  openMission: (v) => `Turn the ship until its nose is at the beacon, (${fmt(v.X)}, ${fmt(v.Y)}).`,
  dragTip: 'Drag the nose of the ship round.',
  lines: [
    L('x\'', 'new nose, along', '', 'x', 'x\' = x * cos(θ) - y * sin(θ)', (v) => ({ n: v.X, tol: 0.6 })),
    L('y\'', 'new nose, up', '', 'y', 'y\' = x * sin(θ) + y * cos(θ)', (v) => ({ n: v.Y, tol: 0.6 })),
  ],
  reading: 'x′ is said "x dash", and it means the new x. Written as a grid, the cos, −sin, sin and cos are called a matrix.',
  handle: { at: (v) => disk.at(...turned(v), 0.5), set: (p, v) => { const [x, y] = disk.back(p); return { θ: (dir(x, y) - dir(v.x, v.y) + 360) % 360 }; } },
  explore: { given: { x: 10, y: 0, X: 0, Y: 10 }, answer: { θ: 90 }, start: { θ: 20 } },
  pool: puzzles(
    [{ x: 10, y: 0, X: 5, Y: 8.66 }, { θ: 60 }], [{ x: 8, y: 6, X: -6, Y: 8 }, { θ: 90 }], [{ x: 6, y: 8, X: 8, Y: -6 }, { θ: 270 }],
    [{ x: 0, y: 10, X: -8.66, Y: 5 }, { θ: 60 }], [{ x: 10, y: 0, X: -7.07, Y: 7.07 }, { θ: 135 }], [{ x: 8, y: 6, X: -9.93, Y: -1.2 }, { θ: 150 }],
  ),
  steps: ({ given: { x, y, X, Y }, answer: { θ } }) => [
    `Find which way the nose points now, as an angle from the x axis. (${fmt(x)}, ${fmt(y)}) is at ${fmt(dir(x, y), 1)}°.`,
    `Do the same for the beacon. (${fmt(X)}, ${fmt(Y)}) is at ${fmt(dir(X, Y), 1)}°. A sketch helps you see which quarter it's in.`,
    `The turn is the difference: ${fmt(dir(X, Y), 1)} \u2212 ${fmt(dir(x, y), 1)} = ${fmt(dir(X, Y) - dir(x, y), 0)}°${dir(X, Y) < dir(x, y) ? '. Add a full turn of 360°' : ''}, so θ = ${fmt(θ)}`,
  ],
  pick: {
    ask: 'Every point of the ship swings round by the same angle. Which pair of formulas turns a point anticlockwise?',
    right: { why: 'Try it with the point (1, 0). It moves to (cos θ, sin θ), just as it should on a circle.' },
    wrong: [
      { math: ['x\' = x * cos(θ) + y * sin(θ)', 'y\' = y * cos(θ) - x * sin(θ)'], why: 'So close. With the signs swapped it turns clockwise instead.' },
      { math: ['x\' = x + θ', 'y\' = y + θ'], why: 'Adding slides the ship across the page without turning it at all.' },
    ],
  },
  why: 'Every 3D game, this one included, does this sum for every point on the screen each time the view turns.',
  T: () => 2.5,
  curve: (v) => span(90, (u) => disk.at(...turned(v, v.θ * u), 0.3)),
  judge(v) {
    const [x, y] = turned(v), off = Math.hypot(x - v.X, y - v.Y);
    if (Math.abs(x - v.X) <= 0.6 && Math.abs(y - v.Y) <= 0.6) return { ok: true, text: 'Lined up with the beacon.' };
    const more = (dir(v.X, v.Y) - dir(x, y) + 540) % 360 - 180;
    return { ok: false, text: `The nose is at (${fmt(x, 1)}, ${fmt(y, 1)}). ${more > 0 ? 'It needs to turn further.' : 'It turned too far.'}`, gap: { from: disk.at(x, y, 0.4), to: disk.at(v.X, v.Y, 0.4), label: `${fmt(off, 1)} away` } };
  },
  box: () => disk.box(3),
  tick: () => [29, 24, 0],
  draw(k, v, s) {
    disk.draw(k);
    const now = s.known ? v.θ * (s.t === null ? 1 : part(s.t, 2.5)) : 0, size = Math.hypot(v.x, v.y) / 10, base = dir(v.x, v.y);
    const put = (deg: number, front: number) => (x: number, y: number) => {
      const c = Math.cos((base + deg) * RAD) * size, q = Math.sin((base + deg) * RAD) * size;
      return disk.at(x * c - y * q, x * q + y * c, front);
    };
    k.line(circle([0, 0, 0], 10 * size, 60).map(([x, , z]) => disk.at(x, z)), k.pal.soft, 1.5, { dash: true });
    k.ball(disk.at(v.X, v.Y, 0.2), 0.5, k.pal.pen, { opacity: 0.5 });
    k.ring(disk.at(v.X, v.Y, 0.2), [0, 0, 1], 0.8, 0.12, k.pal.pen);
    ship(k, put(0, 0.15), k.pal.soft, 0.6);
    if (!s.known) return;
    ship(k, put(now, 0.5), k.pal.mark);
    if (now > 4) {
      k.line(span(40, (u) => polar(3, base + now * u, 0.3)), k.pal.y, 3.5);
      k.label('θ', polar(4.2, base + now / 2, 0.3), k.pal.y, 23, { maths: true });
    }
  },
};

// ---------------------------------------------------------------- spinning numbers

const pole = (v: Vals, u: number, front = 0.08) => polar(v.r1 * v.r2 ** u, v.a1 + v.a2 * u, front);
const spin: Level = {
  id: 'spin', title: 'Spinning numbers', branch: 'pure', stars: 5, after: 'turn', world: 'space', curveColour: 'y', close: 0.6,
  free: ['r2', 'a2'],
  vars: {
    r2: V('r_2', 'length of your arrow', '', 'none', 0.1, 5), a2: V('θ_2', 'angle of your arrow', '°', 'none', 0, 330, { step: 1 }),
    r1: V('r_1', 'length of the first arrow', '', 'none', 1, 10), a1: V('θ_1', 'angle of the first arrow', '°', 'none', 0, 90, { step: 1 }),
  },
  mission: (v) => `The first arrow is ${fmt(v.r1)} long and points at ${fmt(v.a1)}°. Which arrow do you multiply it by to land on the star, ${fmt(v.r)} away at ${fmt(v.a)}°?`,
  openMission: (v) => `Multiply the two arrows so that they land on the star, ${fmt(v.r)} away at ${fmt(v.a)}°.`,
  dragTip: 'Drag the tip of the answer arrow anywhere.',
  lines: [
    L('r', 'length of the answer', '', 'none', 'r = r_1 * r_2', (v) => ({ n: v.r, tol: 0.5 })),
    L('θ', 'angle of the answer', '°', 'none', 'θ = θ_1 + θ_2', (v) => ({ n: v.a, tol: 4 })),
  ],
  reading: 'An arrow with length r and angle θ is one number, written r × e^(iθ). Multiply two of them and the powers add, just as 10² × 10³ is 10⁵.',
  handle: { at: (v) => pole(v, 1, 0.5), set: (p, v) => { const [x, y] = disk.back(p); return { r2: Math.hypot(x, y) / v.r1, a2: (dir(x, y) - v.a1 + 360) % 360 }; } },
  explore: { given: { r1: 2, a1: 30, r: 6, a: 120 }, answer: { r2: 3, a2: 90 }, start: { r2: 1, a2: 10 } },
  pool: puzzles(
    [{ r1: 4, a1: 20, r: 10, a: 80 }, { r2: 2.5, a2: 60 }], [{ r1: 3, a1: 45, r: 9, a: 180 }, { r2: 3, a2: 135 }], [{ r1: 5, a1: 10, r: 8, a: 100 }, { r2: 1.6, a2: 90 }],
    [{ r1: 8, a1: 60, r: 4, a: 150 }, { r2: 0.5, a2: 90 }], [{ r1: 2, a1: 0, r: 9, a: 240 }, { r2: 4.5, a2: 240 }], [{ r1: 2.5, a1: 30, r: 10, a: 75 }, { r2: 4, a2: 45 }],
  ),
  steps: ({ given: { r1, a1, r, a }, answer: { r2, a2 } }) => [
    'Take the lengths and the angles one at a time. Lengths multiply and angles add.',
    `Length: ${fmt(r)} = ${fmt(r1)} × r_2, so r_2 = ${fmt(r)} ÷ ${fmt(r1)} = ${fmt(r2)}`,
    `Angle: ${a} = ${a1} + θ_2, so θ_2 = ${a} \u2212 ${a1} = ${fmt(a2)}. Your arrow is ${fmt(r2)} long at ${fmt(a2)}°`,
  ],
  pick: {
    ask: 'Multiplying by −1 turns a number right round, by 180°. So what does multiplying two arrows do?',
    right: { why: 'Stretch by one length and turn by one angle. That\'s why −1 × −1 = 1: two half turns bring you back.' },
    wrong: [
      { math: ['r = r_1 + r_2', 'θ = θ_1 + θ_2'], why: 'The angles are right, but the lengths multiply. An arrow 2 long times an arrow 3 long is 6 long.' },
      { math: ['r = r_1 * r_2', 'θ = θ_1 * θ_2'], why: 'The lengths are right, but the angles add. Two quarter turns make a half turn.' },
    ],
  },
  why: 'Turn by 90° twice and you\'ve turned by 180°, which is −1. So a quarter turn is the square root of −1. That\'s the famous i.',
  T: () => 3,
  curve: (v) => span(100, (u) => pole(v, u)),
  judge(v) {
    const r = v.r1 * v.r2, a = v.a1 + v.a2;
    const says = [Math.abs(r - v.r) > 0.5 && `too ${r < v.r ? 'short' : 'long'} (${fmt(r)}, not ${fmt(v.r)})`, Math.abs(a - v.a) > 4 && `turned too ${a < v.a ? 'little' : 'far'} (${fmt(a)}°, not ${fmt(v.a)}°)`].filter(Boolean);
    return says.length ? { ok: false, text: `The answer is ${says.join(' and ')}.` } : { ok: true, text: 'Stretched, turned and right on the star.' };
  },
  box: () => disk.box(3),
  tick: () => [29, 24, 0],
  draw(k, v, s) {
    disk.draw(k);
    for (const r of [5, 10]) k.line(span(60, (u) => polar(r, 360 * u)), k.pal.soft, 1.2, { opacity: 0.6 });
    const star = polar(v.r, v.a, 0.2), O = disk.at(0, 0, 0.3);
    k.line(span(10, (u) => { const i = Math.round(u * 10), q = i % 2 ? 0.55 : 1.3, a = (i * 36 + 90) * RAD; return add(star, [q * Math.cos(a), q * Math.sin(a), 0]); }), k.pal.pen, 4);
    arrow(k, O, polar(v.r1, v.a1, 0.3), k.pal.x, '1', [0.8, 0.7, 0]);
    if (!s.known) return;
    arrow(k, O, polar(v.r2, v.a2, 0.3), k.pal.z, '2', [0.8, 0.7, 0]);
    const u = s.t === null ? 1 : part(s.t, 3);
    arrow(k, O, pole(v, u, 0.4), k.pal.mark);
    // Copies of the arrow on its way round.
    for (let i = 1; i < 6; i++) if (i / 6 < u) k.line([O, pole(v, i / 6, 0.25)], k.pal.mark, 1.5, { opacity: 0.45 });
  },
};

// ---------------------------------------------------------------- follow the rule

const field = new Graph({ x: [0, 12], y: [0, 24], xs: 't', ys: 'y', xl: 'time', w: 32, h: 17 });
const drift = (v: Vals, t: number) => v.y0 * Math.exp(-v.k * t);
const rule: Level = {
  id: 'rule', title: 'Follow the rule', branch: 'pure', stars: 5, after: 'spin', world: 'desk', curveColour: 'y', close: 0.5,
  free: ['k'],
  vars: { k: V('k', 'strength of the rule', '', 'none', 0.05, 0.8, { step: 0.05 }), y0: V('y_0', 'height at the start', '', 'y', 5, 24), t: V('t', 'time', '', 'x', 1, 12) },
  mission: (v) => `The wind pushes the plane down, and it pushes harder the higher the plane is. Set the strength k so that the plane drifts from ${fmt(v.y0)} through the ring at height ${fmt(v.Y)} at time ${fmt(v.t)}.`,
  openMission: (v) => `Set up the wind so that the plane drifts through the ring at height ${fmt(v.Y)}.`,
  dragTip: 'Drag the end of the path. Every arrow in the wind changes with it.',
  lines: [
    L('s', 'slope at the start', '', 'x', 's = -k * y_0'),
    L('y', 'height at time t', '', 'y', 'y = y_0 * e^(-k * t)', (v) => ({ n: v.Y, tol: 0.5 })),
  ],
  reading: 'The rule is dy/dt = −ky. In words: how fast y changes is −k times y itself. The second line is the only path that obeys it everywhere.',
  handle: { at: (v) => field.at(v.t, drift(v, v.t)), set: (p, v) => ({ k: -Math.log(Math.min(0.99, Math.max(0.001, field.back(p)[1] / v.y0))) / v.t }) },
  explore: { given: { y0: 20, t: 5, Y: 7.36 }, answer: { k: 0.2 }, start: { k: 0.05 } },
  pool: puzzles([{ y0: 16, t: 4, Y: 2.17 }, { k: 0.5 }], [{ y0: 12, t: 10, Y: 4.41 }, { k: 0.1 }], [{ y0: 18, t: 3, Y: 5.42 }, { k: 0.4 }], [{ y0: 20, t: 6, Y: 3.31 }, { k: 0.3 }], [{ y0: 24, t: 8, Y: 7.23 }, { k: 0.15 }], [{ y0: 22, t: 4, Y: 8.09 }, { k: 0.25 }]),
  steps: ({ given: { y0, t, Y }, answer: { k } }) => [
    `How much is left? ${fmt(Y)} ÷ ${fmt(y0)} = ${fmt(Y / y0, 3)}. So e to the power −kt is ${fmt(Y / y0, 3)}.`,
    `ln undoes e: ln(${fmt(Y / y0, 3)}) = ${fmt(Math.log(Y / y0), 2)}. So k × ${fmt(t)} = ${fmt(-Math.log(Y / y0), 2)}.`,
    `${fmt(-Math.log(Y / y0), 2)} ÷ ${fmt(t)} = ${fmt(k)}, so k = ${fmt(k)}`,
  ],
  pick: {
    ask: 'The higher the plane is, the faster it sinks. Which pair fits that rule?',
    right: { why: 'The slope is always −k times the height. As the plane gets lower the slope gets gentler, so the path levels out.' },
    wrong: [
      { math: ['s = k * y_0', 'y = y_0 * e^(k * t)'], why: 'Without the minus, being higher makes it climb faster. The plane would shoot off the top.' },
      { math: ['s = -k', 'y = y_0 - k * t'], why: 'This sinks at the same rate at every height, so it\'s a straight line. The rule says the rate depends on y.' },
    ],
  },
  why: 'A rule about how things change is called a differential equation. Cooling tea, weather and rocket flight are all solved this way.',
  T: () => 4,
  curve: (v) => field.plot((t) => drift(v, t), 0, v.t),
  judge(v) {
    const y = drift(v, v.t);
    return check(y, v.Y, 0.5, { ok: 'It followed every arrow, straight through the ring.', low: `It sank to ${fmt(y, 1)}. The wind is too strong.`, high: `It's still up at ${fmt(y, 1)}. The wind is too weak.` }, (n) => field.at(v.t, n));
  },
  box: () => field.box(3),
  tick: () => [35, 18, 0],
  draw(k, v, s) {
    field.draw(k);
    k.ring(field.at(v.t, v.Y, 0.7), [1, 0, 0], 0.52, 0.13, k.pal.pen);
    k.label(`height ${fmt(v.Y)}`, add(field.at(v.t, v.Y, 0.7), [1.2, 1.7, 0]), k.pal.pen, 15);
    if (s.known) for (let i = 0; i < 9; i++) for (let j = 1; j < 8; j++) {
      const t = 0.7 + i * 1.35, y = j * 3, p = field.at(t, y, 0.05), up = (-v.k * y * 17 / 24) / (32 / 12), n = 1.5 / Math.hypot(1, up);
      const tip = add(p, [n, n * up, 0]);
      k.line([p, tip], k.pal.x, 2, { opacity: 0.55 });
      k.line([add(tip, [-n * 0.3 + n * up * 0.2, -n * up * 0.3 - n * 0.2, 0]), tip, add(tip, [-n * 0.3 - n * up * 0.2, -n * up * 0.3 + n * 0.2, 0])], k.pal.x, 2, { opacity: 0.55 });
    }
    const t = s.known && s.t !== null ? v.t * part(s.t, 4) : 0;
    plane(k, field.at(t, s.known ? drift(v, t) : v.y0, 0.9), [1, s.known ? (-v.k * drift(v, t) * 17 / 24) / (32 / 12) : 0, 0], 0.8);
  },
};

export const PURE = [undo, lines, cross, shortcut, roots, growing, steep, highest, paint, turnShip, spin, rule];
