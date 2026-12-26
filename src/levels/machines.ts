import { L, V, fmt, puzzles, span, type Kit, type Level, type V3, type Vals, type Verdict } from '../core';
import { Graph, add, along, arrow, check, circle, flag, lerp, measure } from '../scenes';

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
/** Starts and stops gently. */
const ease = (n: number) => { const q = clamp(n); return q * q * (3 - 2 * q); };
/** Turn a point about another, seen from the side. Positive lifts the right-hand end. */
const turnAbout = (p: V3, c: V3, a: number): V3 => {
  const x = p[0] - c[0], y = p[1] - c[1];
  return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a), p[2]];
};
/** The area of a round piston, b across. */
const round = (b: number) => (Math.PI * b * b) / 4;

// ---------------------------------------------------------------- tower crane

const TOWER: V3 = [16, 18, 0];
const holds = (v: Vals) => (v.C * v.c) / v.d;
const lean = (v: Vals) => clamp((holds(v) - v.W) / v.W, -1, 1) * 0.3;
const onJib = (dist: number, tilt: number): V3 => [TOWER[0] + dist * Math.cos(tilt), TOWER[1] + dist * Math.sin(tilt), 0];
const crane: Level = {
  id: 'crane', title: 'Balance the crane', branch: 'machines', stars: 1, after: 'throw', world: 'desk', curveColour: 'y', close: 0.5, plain: true,
  free: ['c'],
  vars: { c: V('c', 'distance to the counterweight', 'm', 'x', 1, 15), C: V('C', 'counterweight', 'tonnes', 'none', 4, 30), d: V('d', 'distance to the load', 'm', 'none', 5, 22) },
  mission: (v) => `The crane must lift ${fmt(v.W)} tonnes, ${fmt(v.d)} m from its tower. Where should the ${fmt(v.C)} tonne counterweight go so that nothing tips over?`,
  openMission: (v) => `Balance the crane so that it can lift ${fmt(v.W)} tonnes.`,
  dragTip: 'Drag the counterweight along the arm.',
  lines: [L('W', 'load it balances', 'tonnes', 'y', 'W = {C * c|d}', (v) => ({ n: v.W, tol: v.W * 0.06 }))],
  reading: 'It is C × c = W × d turned round: weight times distance has to match on both sides, just like a seesaw.',
  handle: { at: (v) => onJib(-v.c, 0), set: (p) => ({ c: TOWER[0] - p[0] }) },
  explore: { given: { C: 12, d: 18, W: 8 }, answer: { c: 12 }, start: { c: 3 } },
  pool: puzzles([{ C: 20, d: 15, W: 12 }, { c: 9 }], [{ C: 16, d: 20, W: 6 }, { c: 7.5 }], [{ C: 10, d: 12, W: 5 }, { c: 6 }], [{ C: 25, d: 20, W: 10 }, { c: 8 }], [{ C: 8, d: 16, W: 5 }, { c: 10 }], [{ C: 18, d: 21, W: 12 }, { c: 14 }]),
  steps: ({ given: { C, d, W }, answer: { c } }) => [
    `The load pulls round with ${fmt(W)} × ${fmt(d)} = ${fmt(W * d)}.`,
    `The other side has to match it: ${fmt(C)} × c = ${fmt(W * d)}. To undo a times, divide.`,
    `${fmt(W * d)} ÷ ${fmt(C)} = ${fmt(c)}, so c = ${fmt(c)}`,
  ],
  pick: {
    ask: 'A small weight far out can balance a big weight close in. Which formula gives the load the crane can balance?',
    right: { why: 'Moving the counterweight out makes it count for more. Reaching further with the load makes the load count for more, so you can lift less.' },
    wrong: [
      { math: ['W = {C * d|c}'], why: 'Upside down: here the crane would get stronger the further it reached. Hold a heavy bag at arm\'s length and see.' },
      { math: ['W = C'], why: 'Equal weights only balance at equal distances. A crane\'s two arms are different lengths.' },
    ],
  },
  why: 'Turning force is weight times distance. Seesaws, spanners, door handles and scissors all run on it.',
  T: () => 4,
  curve: (v) => span(40, (u) => onJib(-15 + (16 + v.d) * u, lean(v))),
  judge: (v) => check(holds(v), v.W, v.W * 0.06, {
    ok: 'Perfectly balanced. Up it goes.',
    low: `That only balances ${fmt(holds(v), 1)} tonnes, so the load wins and the crane tips forwards.`,
    high: `That would balance ${fmt(holds(v), 1)} tonnes. The counterweight wins and the crane tips backwards.`,
  }),
  box: () => [[0, 0, 4], [43, 26, -4]],
  tick: (v) => [TOWER[0] + v.d + 2.5, 9, 0],
  draw(k, v, s) {
    const tilt = s.known ? lean(v) * (s.t === null ? 1 : ease(s.t / 2.5)) : 0;
    const [x, y] = TOWER;
    k.box([x, 0.5, 0], [6, 1, 6], k.pal.soft);
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) k.rod([x + a, 1, b], [x + a, y - 0.6, b], 0.16, k.pal.mark);
    for (let i = 0; i < 5; i++) k.line([[x - 1, 1 + i * 3.2, -1], [x + 1, 4.2 + i * 3.2, -1]], k.pal.ink, 2);
    k.box([x, y - 0.3, 0], [2.8, 0.9, 2.8], k.pal.face);
    // The arm: two long rails with a zigzag between them.
    const up = (p: V3, n: number): V3 => [p[0] - n * Math.sin(tilt), p[1] + n * Math.cos(tilt), p[2]];
    const from = -15.6, to = v.d + 1.2, bits = 16;
    k.rod(onJib(from, tilt), onJib(to, tilt), 0.2, k.pal.mark);
    k.rod(up(onJib(-3, tilt), 2.6), up(onJib(to - 3, tilt), 1), 0.14, k.pal.mark);
    k.line(span(bits, (u) => { const q = -3 + (to - 0.5) * u, i = Math.round(u * bits); return i % 2 ? up(onJib(q, tilt), 2.6 - 1.6 * u) : onJib(q, tilt); }), k.pal.ink, 2);
    k.line([up(onJib(-3, tilt), 2.6), onJib(from, tilt)], k.pal.ink, 2);
    // The load, on a rope that hangs straight down.
    const big = 1.5 + Math.cbrt(v.W) * 0.75, hook = onJib(v.d, tilt);
    const rise = s.known && lean(v) > -0.02 ? (s.t === null ? 0 : 7 * ease((s.t - 0.4) / 3.2)) : 0;
    k.box([hook[0], rise + big / 2, 0], [big, big, big], k.pal.pen);
    k.line([hook, [hook[0], rise + big, 0]], k.pal.ink, 3);
    k.label(`${fmt(v.W)} tonnes`, [hook[0] + big / 2 + 0.5, rise + big / 2, -big / 2], k.pal.pen, 16, { left: true });
    // Until it's placed, the counterweight waits on the ground.
    const fat = 1.4 + Math.cbrt(v.C) * 0.6, at = s.known ? add(onJib(-v.c, tilt), [0, -fat / 2 - 0.2, 0]) : ([6, fat / 2, 0] as V3);
    k.box(at, [fat * 0.8, fat, fat], k.pal.x, { turn: [0, 0, s.known ? tilt : 0] });
    k.label(`${fmt(v.C)} tonnes`, add(at, [0, -fat / 2 - 1, -fat / 2]), k.pal.x, 16);
    measure(k, [x, y + 5, 0], [x + v.d, y + 5, 0], 'd', k.pal.x, [0, 0.4, 0], [0, 1.2, 0]);
    if (s.known && s.t === null) measure(k, [x - v.c, y + 5, 0], [x, y + 5, 0], 'c', k.pal.x, [0, 0.4, 0], [0, 1.2, 0]);
  },
};

// ---------------------------------------------------------------- loading a boat

const WATER = 14, TALL = 5, SHOW = 2; // the hull is 5 m tall, and heights are drawn double so you can see them
const sits = (v: Vals, m = v.m) => (v.M + m) / (v.ρ * v.L * v.w);
/** Height of the bottom of the boat. Past the top of the hull, water gets in and it goes down. */
const keel = (d: number) => (d > TALL ? Math.max(0.3, WATER - TALL * SHOW - (d - TALL) * 6) : WATER - d * SHOW);
const cargo: Level = {
  id: 'cargo', title: 'Load the boat', branch: 'machines', stars: 2, after: 'crane', world: 'desk', curveColour: 'y', close: 0.35, plain: true,
  free: ['m'],
  vars: {
    m: V('m', 'mass of the cargo', 'tonnes', 'y', 0, 1500, { step: 1 }), M: V('M', 'mass of the empty boat', 'tonnes', 'none', 50, 600, { step: 1 }),
    ρ: V('ρ', 'density of the water (rho)', 'tonnes per m³', 'none', 0.8, 1.3, { step: 0.005 }), L: V('L', 'length', 'm', 'none', 15, 40), w: V('w', 'width', 'm', 'none', 5, 12),
  },
  mission: (v) => `Load this boat in ${v.ρ === 1 ? 'a river' : v.ρ > 1.1 ? 'the Dead Sea' : 'the sea'} until it sits exactly ${fmt(v.D)} m deep, at the red line. Any deeper and the waves come in.`,
  openMission: (v) => `Load the boat until it sits exactly ${fmt(v.D)} m deep, at the red line.`,
  dragTip: 'Drag the bottom of the boat up or down.',
  lines: [L('d', 'how deep it sits', 'm', 'y', 'd = {M + m|ρ * L * w}', (v) => ({ n: v.D, tol: 0.08 }))],
  reading: 'Big M is the boat and small m is the cargo. ρ is "rho": the mass of each cubic metre of water. Salty water is a little heavier.',
  handle: { at: (v) => [22, WATER - sits(v) * SHOW, 0], set: (p, v) => ({ m: ((WATER - p[1]) / SHOW) * v.ρ * v.L * v.w - v.M }) },
  explore: { given: { M: 200, ρ: 1, L: 25, w: 8, D: 2.5 }, answer: { m: 300 }, start: { m: 50 } },
  pool: puzzles(
    [{ M: 240, ρ: 1, L: 30, w: 8, D: 3 }, { m: 480 }], [{ M: 410, ρ: 1.025, L: 40, w: 10, D: 3 }, { m: 820 }], [{ M: 120, ρ: 1, L: 20, w: 6, D: 2.5 }, { m: 180 }],
    [{ M: 328, ρ: 1.025, L: 32, w: 10, D: 2.5 }, { m: 492 }], [{ M: 324, ρ: 1, L: 36, w: 9, D: 3.5 }, { m: 810 }], [{ M: 160, ρ: 1.2, L: 20, w: 8, D: 3 }, { m: 416 }],
  ),
  steps: ({ given: { M, ρ, L: len, w, D }, answer: { m } }) => [
    `Sitting ${fmt(D)} m deep, the boat pushes aside ${fmt(len)} × ${fmt(w)} × ${fmt(D)} = ${fmt(len * w * D)} cubic metres of water.`,
    `That water has a mass of ${fmt(len * w * D)} × ${fmt(ρ, 3)} = ${fmt(len * w * D * ρ)} tonnes, so the boat and cargo together can be ${fmt(len * w * D * ρ)} tonnes.`,
    `Take off the boat itself: ${fmt(len * w * D * ρ)} \u2212 ${fmt(M)} = ${fmt(m)}, so m = ${fmt(m)}`,
  ],
  pick: {
    ask: 'A boat sinks until the water it pushes aside weighs as much as the boat. Which formula says how deep it sits?',
    right: { why: 'More mass pushes it deeper. A longer or wider boat, or heavier water, holds it higher.' },
    wrong: [
      { math: ['d = {m|ρ * L * w}'], why: 'This forgets the boat itself. Even an empty boat sits some way into the water.' },
      { math: ['d = {ρ * L * w|M + m}'], why: 'Upside down: adding cargo would make the boat float higher.' },
    ],
  },
  why: 'Archimedes worked this out over 2,000 years ago. Real ships have the line painted on them, and it\'s against the law to load past it.',
  T: () => 4,
  curve(v) {
    const y = keel(sits(v)), a = 22 - v.L / 2, b = 22 + v.L / 2, top = y + TALL * SHOW;
    const p: V3[] = [[a, top, 0], [a, y, 0], [b, y, 0], [b, top, 0]];
    return span(60, (u) => along(p, u));
  },
  judge(v) {
    const d = sits(v);
    if (d > TALL) return { ok: false, text: 'The water came over the sides and the boat sank. That\'s far too much cargo.' };
    return check(d, v.D, 0.08, {
      ok: 'Right on the line. Safe to sail.',
      low: `It only sits ${fmt(d)} m deep. There's room for more cargo.`,
      high: `It sits ${fmt(d)} m deep, and the line is under water. Take some off.`,
    }, (n) => [22 + v.L / 2 + 1, WATER - n * SHOW, -v.w / 2]);
  },
  box: () => [[0, 0, 7], [46, 25, -7]],
  view: [-0.2, 0.16, -1],
  tick: () => [40, 18, 0],
  draw(k, v, s) {
    const share = s.known ? (s.t === null ? 1 : clamp(s.t / 3)) : 0;
    const d = sits(v, v.m * share), sunk = d > TALL;
    const y = keel(d) + (s.t !== null && !sunk ? Math.sin(s.t * 3) * 0.12 * (1 - s.t / 4) : 0);
    const a = 22 - v.L / 2, b = 22 + v.L / 2, tall = TALL * SHOW, deck = y + tall, front = -v.w / 2 - 0.06;
    k.box([22, WATER / 2, 0], [47, WATER, 15], k.pal.water, { opacity: 0.3 });
    k.box([22, 0.15, 0], [47, 0.3, 15], '#d9c28c');
    k.box([22, y + tall / 2, 0], [v.L, tall, v.w], '#39435f');
    k.box([a + 2.4, deck + 2, 0], [3.6, 4, v.w * 0.7], k.pal.face);
    k.rod([a + 2.4, deck + 4, 0], [a + 2.4, deck + 6, 0], 0.6, k.pal.pen);
    // The painted line. Safe loading brings the water exactly up to it.
    k.line([[a, y + v.D * SHOW, front], [b, y + v.D * SHOW, front]], k.pal.pen, 6);
    k.label(`${fmt(v.D)} m`, [b + 2.2, y + v.D * SHOW, front], k.pal.pen, 16);
    k.line([[-1.5, WATER, -7.5], [45.5, WATER, -7.5]], k.pal.water, 3);
    const n = Math.min(27, Math.ceil(v.m / 35)), row = Math.max(3, Math.floor((v.L - 5.5) / 2.6));
    if (s.known) for (let i = 0; i < n; i++) {
      const land = ((i + 1) / n) * 3, high = s.t === null ? 0 : Math.max(0, land - s.t) * 14;
      if (high > 9) continue;
      k.box([a + 6 + (i % row) * 2.6, deck + 0.9 + Math.floor(i / row) * 1.8 + high, 0], [2.4, 1.7, v.w * 0.75], [k.pal.mark, k.pal.y, k.pal.x][(i * 2 + Math.floor(i / row)) % 3]);
    }
    if (sunk && s.t !== null) for (let i = 0; i < 8; i++) k.ball([a + 3 + i * (v.L / 8), y + tall + ((s.t * 5 + i * 1.7) % Math.max(1, WATER - y - tall + 3)), -2], 0.2 + (i % 3) * 0.1, '#ffffff', { flat: true });
    if (s.known && !sunk) measure(k, [a - 1.3, y, front], [a - 1.3, WATER, front], 'd', k.pal.y, [0.45, 0, 0], [-1.1, 0, 0]);
  },
};

// ---------------------------------------------------------------- gears

const TOOTH = 0.16; // radius for each tooth, so teeth on both wheels are the same size
const HUB: V3 = [7, 10.5, 0];
const second = (v: Vals): V3 => [HUB[0] + (v.A + v.B) * TOOTH, HUB[1], 0];
function gear(k: Kit, at: V3, teeth: number, angle: number, colour: string) {
  const r = teeth * TOOTH;
  k.rod(add(at, [0, 0, 0.6]), add(at, [0, 0, -0.6]), r - 0.22, colour);
  for (let i = 0; i < teeth; i++) {
    const a = angle + (i / teeth) * TAU;
    k.box([at[0] + r * Math.cos(a), at[1] + r * Math.sin(a), at[2]], [0.62, 0.42, 1.1], colour, { turn: [0, 0, a] });
  }
  k.rod(add(at, [0, 0, 1.6]), add(at, [0, 0, -1]), 0.4, k.pal.ink);
  k.line([add(at, [0, 0, -0.7]), [at[0] + (r - 0.4) * Math.cos(angle), at[1] + (r - 0.4) * Math.sin(angle), at[2] - 0.7]], k.pal.pen, 5);
}
const gears: Level = {
  id: 'gears', title: 'Change gear', branch: 'machines', stars: 2, after: 'cargo', world: 'desk', curveColour: 'y', close: 0.3, plain: true,
  free: ['B'],
  vars: {
    B: V('B', 'teeth on the second wheel', '', 'y', 8, 60, { step: 1 }), A: V('A', 'teeth on the motor wheel', '', 'none', 8, 30, { step: 1 }),
    n1: V('n_1', 'speed of the motor', 'turns per min', 'none', 100, 2000, { step: 10 }), T1: V('T_1', 'turning force of the motor', 'N m', 'none', 5, 100),
  },
  mission: (v) => `The motor spins at ${fmt(v.n1)} turns a minute, but this machine needs ${fmt(v.n)}. The motor's wheel has ${fmt(v.A)} teeth. How many should the second wheel have?`,
  openMission: (v) => `Make the second wheel spin at ${fmt(v.n)} turns a minute.`,
  dragTip: 'Drag the edge of the second wheel to make it bigger or smaller.',
  lines: [
    L('n_2', 'speed of the second wheel', 'turns per min', 'y', 'n_2 = n_1 * {A|B}', (v) => ({ n: v.n, tol: v.n * 0.015 })),
    L('T_2', 'turning force it gets', 'N m', 'none', 'T_2 = T_1 * {B|A}'),
  ],
  reading: 'The small 1 is the motor and the small 2 is the wheel it drives. Look at the two fractions: one is the other upside down.',
  handle: { at: (v) => add(second(v), [v.B * TOOTH, 0, 0]), set: (p, v) => ({ B: ((p[0] - HUB[0]) / TOOTH - v.A) / 2 }) },
  explore: { given: { n1: 600, A: 20, T1: 40, n: 300 }, answer: { B: 40 }, start: { B: 15 } },
  pool: puzzles(
    [{ n1: 900, A: 12, T1: 30, n: 300 }, { B: 36 }], [{ n1: 1200, A: 15, T1: 20, n: 360 }, { B: 50 }], [{ n1: 1500, A: 10, T1: 60, n: 600 }, { B: 25 }],
    [{ n1: 800, A: 24, T1: 50, n: 640 }, { B: 30 }], [{ n1: 1000, A: 18, T1: 40, n: 400 }, { B: 45 }], [{ n1: 500, A: 28, T1: 35, n: 700 }, { B: 20 }],
  ),
  steps: ({ given: { n1, A, n }, answer: { B } }) => [
    `Teeth can't slip, so both wheels pass the same number each minute. For the motor that's ${fmt(n1)} × ${fmt(A)} = ${fmt(n1 * A)}.`,
    `The second wheel has to pass ${fmt(n1 * A)} teeth as well: ${fmt(n)} × B = ${fmt(n1 * A)}.`,
    `${fmt(n1 * A)} ÷ ${fmt(n)} = ${fmt(B)}, so B = ${fmt(B)}`,
  ],
  pick: {
    ask: 'A small wheel drives a big wheel. The big one turns slower, but with more force. Which pair of formulas fits?',
    right: { why: 'More teeth on the second wheel means a slower turn and a stronger one. You never get both, and that\'s the deal every gearbox makes.' },
    wrong: [
      { math: ['n_2 = n_1 * {B|A}', 'T_2 = T_1 * {B|A}'], why: 'Faster and stronger together would be free energy. You have to pay for one with the other.' },
      { math: ['n_2 = n_1 * {A|B}', 'T_2 = T_1 * {A|B}'], why: 'Slower and weaker? Then nobody would bother with gears. What you lose in speed you gain in force.' },
    ],
  },
  why: 'That\'s why you change down to climb a hill on a bike: slower wheels, but a much stronger push.',
  T: () => 5,
  curve(v) { const c = second(v); return circle([0, 0, 0], v.B * TOOTH + 0.2, 72).map((p): V3 => [c[0] - p[0], c[1] + p[2], 0.7]); },
  judge(v) {
    const got = (v.n1 * v.A) / v.B;
    return check(got, v.n, v.n * 0.015, {
      ok: `${fmt(got, 0)} turns a minute, with ${fmt((v.T1 * v.B) / v.A, 0)} N m of turning force.`,
      low: `Only ${fmt(got, 0)} turns a minute. The second wheel is too big.`,
      high: `${fmt(got, 0)} turns a minute is too fast. The second wheel is too small.`,
    });
  },
  box: (v) => [[-1, 0, 3], [Math.max(26, HUB[0] + (v.A + 2 * v.B) * TOOTH + 2), 23, -3]],
  view: [-0.25, 0.14, -1],
  tick: (v) => add(second(v), [v.B * TOOTH + 2, 6, 0]),
  draw(k, v, s) {
    // Ten times slower than real life, or it would be a blur.
    const a = s.t === null ? 0 : (v.n1 / 600) * TAU * s.t, r = v.A * TOOTH;
    k.box([HUB[0], HUB[1] / 2 - 0.5, 3], [5, HUB[1] + 3, 2.6], k.pal.face);
    gear(k, HUB, v.A, a, k.pal.x);
    k.label(`motor: ${fmt(v.n1)}`, [HUB[0] - 1, HUB[1] + r + 1.8, 0], k.pal.x, 16);
    k.label(`needs ${fmt(v.n)} turns a minute`, [HUB[0] + r + 6, 21.8, 0], k.pal.pen, 16);
    if (!s.known) return;
    const c = second(v);
    k.box([c[0], c[1] / 2, 1.8], [1.4, c[1], 0.8], k.pal.soft);
    gear(k, c, v.B, Math.PI + Math.PI / v.B - (a * v.A) / v.B, k.pal.mark);
    k.label(`${fmt((v.n1 * v.A) / v.B, 0)}`, add(c, [0, -v.B * TOOTH * 0.5, -0.8]), k.pal.ink, 18);
  },
};

// ---------------------------------------------------------------- piston

const AXLE = 8, THROW = 22, FROM = 18; // the right push slides the block 22 m
const punch = (v: Vals) => v.P * round(v.b);
const slides = (v: Vals) => Math.min(28, (THROW * punch(v)) / v.F);
const piston: Level = {
  id: 'piston', title: 'Push the piston', branch: 'machines', stars: 2, after: 'gears', world: 'desk', curveColour: 'x', close: 0.9,
  free: ['b'],
  vars: { b: V('b', 'bore, the width of the piston', 'cm', 'y', 3, 14), P: V('P', 'pressure', 'kN per cm²', 'none', 0.1, 1) },
  mission: (v) => `Burning fuel makes a pressure of ${fmt(v.P)} kN on every square centimetre. How wide must the piston be to push with ${fmt(v.F)} kN?`,
  openMission: (v) => `Make the piston push with ${fmt(v.F)} kN, so the block stops at the flag.`,
  dragTip: 'Drag the top of the cylinder to make it wider.',
  lines: [L('F', 'force', 'kN', 'x', 'F = P * {π * b^2|4}', (v) => ({ n: v.F, tol: v.F * 0.04 }))],
  reading: 'π b² ÷ 4 is the area of a circle b across. It is the same as πr², because the radius is half the width. Engineers call the width the bore.',
  handle: { at: (v) => [6, AXLE + v.b * 0.45, 0], set: (p) => ({ b: (p[1] - AXLE) / 0.45 }) },
  explore: { given: { P: 0.5, F: 25.1 }, answer: { b: 8 }, start: { b: 4 } },
  pool: puzzles([{ P: 0.4, F: 31.4 }, { b: 10 }], [{ P: 0.6, F: 17 }, { b: 6 }], [{ P: 0.5, F: 47.5 }, { b: 11 }], [{ P: 0.8, F: 50.9 }, { b: 9 }], [{ P: 0.3, F: 33.9 }, { b: 12 }], [{ P: 0.6, F: 23.1 }, { b: 7 }]),
  steps: ({ given: { P, F }, answer: { b } }) => {
    const A = F / P, sq = (A * 4) / Math.PI;
    return [
      `Undo the pressure first: the area must be ${fmt(F)} ÷ ${fmt(P)} = ${fmt(A)} cm².`,
      `That's π × b² ÷ 4, so b² = ${fmt(A)} × 4 ÷ π = ${fmt(sq, 1)}.`,
      `Undo the square with a square root: √${fmt(sq, 1)} is about ${fmt(b)}, so b = ${fmt(b)}`,
    ];
  },
  pick: {
    ask: 'The hot gas pushes on every bit of the round piston. Which formula gives the total force?',
    right: { why: 'Pressure is the push on each square centimetre, so multiply by how many there are. That\'s the area of the circle.' },
    wrong: [
      { math: ['F = P * π * b^2'], why: 'πr² needs the radius. b goes all the way across, so this area is four times too big.' },
      { math: ['F = P * {π * b|4}'], why: 'Without the square it isn\'t an area. Twice the width gives four times the push, not twice.' },
    ],
  },
  why: 'A piston twice as wide pushes four times as hard. Diggers and car brakes use the same trick, with oil in place of burning gas.',
  T: () => 3,
  curve: (v) => span(60, (u) => [FROM + slides(v) * (1 - (1 - u) ** 2), AXLE, 0]),
  judge: (v) => check(punch(v), v.F, v.F * 0.04, {
    ok: 'Exactly the push we wanted.',
    low: `It only pushes with ${fmt(punch(v), 1)} kN, so the block stops short.`,
    high: `It pushes with ${fmt(punch(v), 1)} kN, and the block slides too far.`,
  }),
  box: () => [[-2, 0, 6], [50, 17, -6]],
  tick: () => [44, 12, 0],
  draw(k, v, s) {
    const u = s.t === null ? 0 : s.t / 3, gone = s.known ? slides(v) * (1 - (1 - u) ** 2) : 0;
    const r = s.known ? v.b * 0.45 : 2.5, push = Math.min(4, gone), face = 3 + push;
    k.box([32, 3, 0], [36, 6, 5], k.pal.face);
    k.box([6, (AXLE - r) / 2, 0], [9, Math.max(0.2, AXLE - r), 3], k.pal.soft);
    flag(k, FROM + THROW, `${fmt(v.F)} kN`, 6);
    if (s.known) {
      k.rod([0, AXLE, 0], [12, AXLE, 0], r + 0.15, k.pal.water, { opacity: 0.22 });
      for (const x of [0, 12]) k.ring([x, AXLE, 0], [1, 0, 0], r + 0.15, 0.14, k.pal.ink);
      if (s.t !== null && s.t > 0) k.rod([0.1, AXLE, 0], [face, AXLE, 0], r * 0.96, u < 0.2 ? k.pal.mark : k.pal.pen, { opacity: 0.6 - 0.4 * u });
      k.rod([face, AXLE, 0], [face + 1.4, AXLE, 0], r, k.pal.x);
      measure(k, [-1.3, AXLE - r, 0], [-1.3, AXLE + r, 0], 'b', k.pal.y, [0.45, 0, 0], [-1.1, 0, 0]);
    } else k.box([6, AXLE, 0], [12, 6, 5], k.pal.soft);
    k.rod([s.known ? face + 1.4 : 12, AXLE, 0], [12.2 + 3.8 + push, AXLE, 0], 0.4, k.pal.ink);
    k.box([FROM + gone, AXLE, 0], [4, 4, 4], k.pal.mark);
  },
};

// ---------------------------------------------------------------- ball bearing on a track

const R = 2.5, BASE = 1, BB = 0.45;
interface Track { p: V3[]; s: number[]; shelf: number; loop: [number, number] }
const tracks = new Map<number, Track>();
/** The track for a shelf this high: run up, loop, hump, climb, then a long flat shelf. */
function track(h: number): Track {
  const old = tracks.get(h);
  if (old) return old;
  const flat = (a: number, b: number, y: number, z: number, n: number) => span(n, (u): V3 => [a + (b - a) * u, y, z]);
  const parts: V3[][] = [
    flat(0, 5, BASE, 1, 25),
    span(160, (u) => [5 + R * Math.sin(u * TAU), BASE + R * (1 - Math.cos(u * TAU)), 1 - 2 * u]),
    flat(5, 7, BASE, -1, 10),
    span(80, (u) => [7 + 8 * u, BASE + 1.25 * (1 - Math.cos(u * TAU)), -1]),
    flat(15, 16, BASE, -1, 5),
    span(120, (u) => [16 + 10 * u, BASE + h * ease(u), -1]),
    flat(26, 50, BASE + h, -1, 120),
  ];
  const p: V3[] = [], s: number[] = [], ends: number[] = [];
  for (const part of parts) {
    for (const q of p.length ? part.slice(1) : part) { s.push(p.length ? s[s.length - 1] + Math.hypot(...add(q, p[p.length - 1], -1)) : 0); p.push(q); }
    ends.push(s[s.length - 1]);
  }
  const out: Track = { p, s, shelf: ends[5], loop: [ends[0], ends[1]] };
  tracks.set(h, out);
  if (tracks.size > 40) tracks.delete(tracks.keys().next().value!);
  return out;
}
/** The place this many metres along the track. */
function onTrack(tr: Track, s: number): V3 {
  let i = 0, j = tr.s.length - 1;
  if (s >= tr.s[j]) return tr.p[j];
  while (j - i > 1) { const m = (i + j) >> 1; if (tr.s[m] <= s) i = m; else j = m; }
  return lerp(tr.p[i], tr.p[j], clamp((s - tr.s[i]) / (tr.s[j] - tr.s[i])));
}
const rolls = (v: Vals) => (v.F * v.p - v.m * v.g * v.h) / v.f;
interface Ride { end: 'stop' | 'back' | 'fell' | 'off'; at: number; T: number; path: V3[] }
const rides = new Map<string, Ride>();
/** Follow the ball: at every place, what's left of its energy after climbing and rubbing is its speed. */
function ride(v: Vals): Ride {
  const key = [v.F, v.p, v.m, v.g, v.h, v.f].join();
  const old = rides.get(key);
  if (old) return old;
  const tr = track(v.h), sit = (q: V3): V3 => add(q, [0, BB, 0]);
  const pts: V3[] = [sit(tr.p[0])], ts = [0];
  let t = 0, end: Ride['end'] = 'off', at = tr.s[tr.s.length - 1];
  const speed = (i: number) => Math.sqrt(Math.max(0, (2 * (v.F * v.p - v.m * v.g * (tr.p[i][1] - BASE) - v.f * tr.s[i])) / v.m));
  const go = (p: V3, dt: number) => { t += dt; pts.push(p); ts.push(t); };
  let i = 1, v0 = speed(0);
  for (; i < tr.p.length; i++) {
    const v1 = speed(i), s = tr.s[i];
    const down = s > tr.loop[0] && s < tr.loop[1] ? (tr.p[i][1] - BASE - R) / R : -1; // above the middle of the loop this is over 0
    if (down > 0 && v1 * v1 < v.g * R * down) { end = 'fell'; at = s; break; }
    if (v1 <= 0) { end = s > tr.shelf ? 'stop' : 'back'; at = clamp(end === 'stop' ? rolls(v) : s, tr.s[i - 1], s); break; }
    go(sit(tr.p[i]), (2 * (s - tr.s[i - 1])) / Math.max(0.6, v0 + v1));
    v0 = v1;
  }
  if (end === 'stop') go(sit(onTrack(tr, at)), 0.2);
  if (end === 'fell' || end === 'off') {
    const from = pts[pts.length - 1], back = pts[pts.length - 2] ?? from;
    const d = add(from, back, -1), len = Math.hypot(...d) || 1, T = Math.sqrt(Math.max(0.1, 2 * (from[1] - BB)) / v.g) * (end === 'off' ? 1 : 1.1);
    for (let j = 1; j <= 24; j++) { const q = (T * j) / 24; go([from[0] + (d[0] / len) * v0 * q, Math.max(BB, from[1] - 0.5 * v.g * q * q), from[2]], T / 24); }
  }
  if (end === 'back') {
    let low = i - 1;
    while (low > 0 && tr.p[low][1] > BASE + 0.02) low--;
    const from = tr.s[i - 1], to = tr.s[low], T = 0.5 + (from - to) * 0.15;
    for (let j = 1; j <= 30; j++) go(sit(onTrack(tr, from + (to - from) * ease(j / 30))), T / 30);
    at = to;
  }
  // Even steps in time, which is what playback needs.
  let j = 0;
  const path = span(200, (u) => {
    const want = t * u;
    while (j < ts.length - 2 && ts[j + 1] < want) j++;
    return lerp(pts[j], pts[j + 1] ?? pts[j], clamp((want - ts[j]) / Math.max(1e-9, (ts[j + 1] ?? 1) - ts[j])));
  });
  const out: Ride = { end, at, T: Math.max(0.5, t), path };
  rides.set(key, out);
  if (rides.size > 60) rides.delete(rides.keys().next().value!);
  return out;
}
const coaster: Level = {
  id: 'coaster', title: 'Marble coaster', branch: 'machines', stars: 3, after: 'piston', world: 'desk', curveColour: 'y', close: 1.2,
  free: ['F'],
  vars: {
    F: V('F', 'force of the launcher', 'N', 'x', 5, 120), p: V('p', 'length of the push', 'm', 'none', 0.2, 1.5, { step: 0.05 }), m: V('m', 'mass of the ball', 'kg', 'none', 0.05, 1, { step: 0.05 }),
    g: V('g', 'gravity', 'm/s²', 'none', 5, 15), h: V('h', 'height of the shelf', 'm', 'y', 2, 10), f: V('f', 'friction', 'N', 'none', 0.1, 1, { step: 0.05 }),
  },
  mission: (v) => `Fire the ball bearing round the loop, over the hump and up onto the shelf, ${fmt(v.h)} m higher. The launcher pushes it for ${fmt(v.p)} m. What force makes it stop ${fmt(v.D)} m along the track?`,
  openMission: (v) => `Make the ball bearing stop at the flag, ${fmt(v.D)} m along the track.`,
  dragTip: 'Drag the round handle along the track to where the ball should stop.',
  lines: [
    L('E', 'energy from the launcher', 'J', 'none', 'E = F * p'),
    L('D', 'distance along the track', 'm', 'x', 'D = {E - m * g * h|f}', (v) => ({ n: v.D, tol: 1 })),
  ],
  reading: 'E is energy, measured in joules. Climbing uses up m g h of it. Friction, small f, then uses up f joules on every metre until there is none left.',
  handle: {
    at: (v) => add(onTrack(track(v.h), clamp(rolls(v), 0, 999)), [0, BB, 0]),
    set(p, v) {
      const tr = track(v.h);
      let best = 0, near = Infinity;
      tr.p.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] + BB - p[1], (q[2] - p[2]) * 0.2); if (d < near) { near = d; best = i; } });
      // Between two points, use the part of the way along, so small drags count.
      const a = tr.p[Math.max(0, best - 1)], b = tr.p[Math.min(tr.p.length - 1, best + 1)], sa = tr.s[Math.max(0, best - 1)], sb = tr.s[Math.min(tr.p.length - 1, best + 1)];
      const d = add(b, a, -1), k = clamp(((p[0] - a[0]) * d[0] + (p[1] - BB - a[1]) * d[1]) / Math.max(1e-9, d[0] ** 2 + d[1] ** 2));
      return { F: (v.m * v.g * v.h + v.f * (sa + (sb - sa) * k)) / v.p };
    },
  },
  explore: { given: { p: 0.5, m: 0.2, g: 10, h: 6, f: 0.3, D: 55 }, answer: { F: 57 }, start: { F: 20 } },
  pool: puzzles(
    [{ p: 0.5, m: 0.3, g: 10, h: 5, f: 0.25, D: 56 }, { F: 58 }], [{ p: 0.4, m: 0.2, g: 10, h: 8, f: 0.2, D: 60 }, { F: 70 }], [{ p: 0.5, m: 0.5, g: 10, h: 4, f: 0.5, D: 52 }, { F: 92 }],
    [{ p: 0.5, m: 0.1, g: 10, h: 7, f: 0.2, D: 55 }, { F: 36 }], [{ p: 0.8, m: 0.4, g: 10, h: 6, f: 0.4, D: 60 }, { F: 60 }], [{ p: 0.4, m: 0.2, g: 10, h: 5, f: 0.3, D: 54 }, { F: 65.5 }],
  ),
  steps: ({ given: { p, m, g, h, f, D }, answer: { F } }) => [
    `Climbing to the shelf takes m × g × h = ${fmt(m)} × ${fmt(g)} × ${fmt(h)} = ${fmt(m * g * h)} joules.`,
    `Friction takes ${fmt(f)} × ${fmt(D)} = ${fmt(f * D)} joules on the way.`,
    `So the launcher must give it E = ${fmt(m * g * h)} + ${fmt(f * D)} = ${fmt(m * g * h + f * D)} joules. The loop and the hump cost nothing extra, because the ball gets that energy back on the way down.`,
    `E = F × p, so F = ${fmt(m * g * h + f * D)} ÷ ${fmt(p)} = ${fmt(F)}`,
  ],
  pick: {
    ask: 'The launcher gives the ball energy. Climbing uses some, and friction rubs the rest away. Which steps say where it stops?',
    right: { why: 'Take away what the climb costs. Whatever is left gets shared out by friction, metre by metre.' },
    wrong: [
      { math: ['E = F * p', 'D = {E|f}'], why: 'This forgets the climb. On a flat track it would be right.' },
      { math: ['E = F * p', 'D = {E + m * g * h|f}'], why: 'The plus sign means climbing gives the ball energy. It would help on the way down, but the shelf is higher up.' },
    ],
  },
  why: 'You never needed to know the speed. Following the energy skips all of that, which is how engineers plan real roller coasters.',
  T: (v) => ride(v).T,
  curve: (v) => ride(v).path,
  judge(v): Verdict {
    const { end, at } = ride(v);
    if (end === 'fell') return { ok: false, text: 'It was too slow at the top of the loop and dropped off the track. Push harder.' };
    if (end === 'back') return { ok: false, text: 'It ran out of energy before it reached the shelf, and rolled back down. Push harder.' };
    if (end === 'off') return { ok: false, text: 'It shot off the far end of the track. Push more gently.' };
    const tr = track(v.h), up = (n: number) => add(onTrack(tr, n), [0, 0.1, -1.2]);
    return check(at, v.D, 1, {
      ok: 'It rolled to a stop right at the flag.',
      low: `It stopped ${fmt(at, 1)} m along, and the flag is at ${fmt(v.D)} m. It needs a little more energy.`,
      high: `It stopped ${fmt(at, 1)} m along, and the flag is at ${fmt(v.D)} m. That's a little too much energy.`,
    }, up);
  },
  box: (v) => [[-5, 0, 3], [53, BASE + v.h + 7, -4]],
  view: [-0.22, 0.24, -1],
  tick: (v) => add(onTrack(track(v.h), v.D), [3.5, 1.5, 0]),
  draw(k, v, s) {
    const tr = track(v.h), thin = tr.p.filter((_, i) => i % 4 === 0 || i === tr.p.length - 1);
    for (const z of [-0.4, 0.4]) k.line(thin.map((p) => add(p, [0, 0, z])), k.pal.x, 4);
    for (let i = 0; i < tr.p.length; i += 14) { const p = tr.p[i]; k.line([add(p, [0, 0, -0.4]), add(p, [0, 0, 0.4])], k.pal.ink, 2.5); }
    for (const x of [1, 11, 20, 23, 27, 33, 39, 45, 49.5]) { const q = tr.p.find((p) => p[0] >= x && p[2] === (x < 5 ? 1 : -1))!; k.rod([q[0], 0, q[2]], add(q, [0, -0.1, 0]), 0.14, k.pal.soft); }
    // How far along the track, every ten metres.
    for (let n = 10; n <= tr.s[tr.s.length - 1]; n += 10) { const p = onTrack(tr, n); k.ball(p, 0.24, k.pal.ink, { flat: true }); k.label(`${n} m`, add(p, [0, -1, -0.6]), k.pal.x, 13, { light: true }); }
    const stop = onTrack(tr, v.D);
    flag(k, stop[0], `${fmt(v.D)} m`, stop[1]);
    k.line([add(stop, [0, 0.06, -0.9]), add(stop, [0, 0.06, 0.9])], k.pal.pen, 6);
    measure(k, [51.5, BASE, -1], [51.5, BASE + v.h, -1], 'h', k.pal.y, [0.45, 0, 0], [1.1, 0, 0]);
    // The launcher: a plunger in a tube.
    const kick = s.t === null ? 0 : Math.min(1, s.t * 12);
    k.box([-3, BASE + BB, 1], [3, 1.6, 1.8], k.pal.mark);
    k.rod([-2, BASE + BB, 1], [-1.2 + kick * 0.7, BASE + BB, 1], 0.35, k.pal.ink);
    if (s.known && s.t === null) arrow(k, [-3.4, BASE + 2.6, 1], [-3.4 + 1 + v.F * 0.04, BASE + 2.6, 1], k.pal.x, 'F', [0.4, 1.1, 0]);
    k.ball(s.t === null || !s.known ? add(tr.p[0], [0, BB, 0]) : along(ride(v).path, s.t / ride(v).T), BB, '#aeb9cf');
  },
};

// ---------------------------------------------------------------- mobile crane

const FOOT: V3 = [10, 3.5, 0];
const reachOf = (v: Vals) => v.L * Math.cos(v.θ * RAD);
const safe = (v: Vals) => (v.C * v.c) / reachOf(v);
const tipOf = (v: Vals): V3 => [FOOT[0] + reachOf(v), FOOT[1] + v.L * Math.sin(v.θ * RAD), 0];
const boom: Level = {
  id: 'boom', title: 'Reach out', branch: 'machines', stars: 3, after: 'coaster', world: 'desk', curveColour: 'y', close: 0.7, plain: true,
  free: ['θ'],
  vars: { θ: V('θ', 'angle of the arm (theta)', '°', 'y', 5, 85), L: V('L', 'length of the arm', 'm', 'none', 10, 30), C: V('C', 'counterweight', 'tonnes', 'none', 4, 30), c: V('c', 'distance to the counterweight', 'm', 'none', 2, 7) },
  mission: (v) => `Lift ${fmt(v.W)} tonnes with an arm ${fmt(v.L)} m long. Lower the arm to reach out as far as you can, but stop just before the crane tips over.`,
  openMission: (v) => `Set the crane so that the most it can hold is exactly ${fmt(v.W)} tonnes.`,
  dragTip: 'Drag the end of the arm up or down.',
  lines: [
    L('d', 'how far it reaches', 'm', 'x', 'd = L * cos(θ)'),
    L('W', 'most it can hold', 'tonnes', 'y', 'W = {C * c|d}', (v) => ({ n: v.W, tol: v.W * 0.04 })),
  ],
  reading: 'θ is a Greek letter, said "theta". cos(θ) is the share of the arm that points along the ground: all of it when flat, and none when straight up.',
  handle: { at: tipOf, set: (p) => ({ θ: Math.atan2(p[1] - FOOT[1], Math.max(0.01, p[0] - FOOT[0])) / RAD }) },
  explore: { given: { L: 20, C: 10, c: 4, W: 4 }, answer: { θ: 60 }, start: { θ: 15 } },
  pool: puzzles(
    [{ L: 25, C: 12, c: 5, W: 4 }, { θ: 53.1 }], [{ L: 20, C: 8, c: 4, W: 2 }, { θ: 36.9 }], [{ L: 30, C: 20, c: 4, W: 8 }, { θ: 70.5 }],
    [{ L: 18, C: 9, c: 3, W: 2 }, { θ: 41.4 }], [{ L: 25, C: 14, c: 5, W: 3.5 }, { θ: 36.9 }], [{ L: 28, C: 16, c: 5, W: 5 }, { θ: 55.2 }],
  ),
  steps: ({ given: { L: len, C, c, W }, answer: { θ } }) => [
    `Balance first. The counterweight pulls round with ${fmt(C)} × ${fmt(c)} = ${fmt(C * c)}, so ${fmt(W)} × d can be ${fmt(C * c)} at most.`,
    `That lets it reach d = ${fmt(C * c)} ÷ ${fmt(W)} = ${fmt((C * c) / W)} m.`,
    `Now the arm: ${fmt((C * c) / W)} = ${fmt(len)} × cos(θ), so cos(θ) = ${fmt((C * c) / W / len, 3)}.`,
    `To undo cos, use acos on the calculator: acos(${fmt((C * c) / W / len, 3)}), so θ = ${fmt(θ)}`,
  ],
  pick: {
    ask: 'The lower the arm, the further it reaches and the easier it tips. Which steps tell you how much it can hold?',
    right: { why: 'cos gives the reach along the ground, and only that distance matters for tipping, not how high the load is.' },
    wrong: [
      { math: ['d = L', 'W = {C * c|d}'], why: 'That\'s only true with the arm flat on the ground. Lifting the arm brings the load closer in.' },
      { math: ['d = L * cos(θ)', 'W = {C * d|c}'], why: 'The two distances are swapped, so reaching further would make the crane stronger.' },
    ],
  },
  why: 'Every crane driver has a chart of these answers in the cab, and modern cranes work it out all day long to stop the driver going too far.',
  T: () => 4,
  curve: (v) => span(40, (u) => lerp(FOOT, tipOf(v), u)),
  judge: (v) => check(safe(v), v.W, v.W * 0.04, {
    ok: `It reaches ${fmt(reachOf(v), 1)} m, and that's the limit. Well judged.`,
    low: `Out there it can only hold ${fmt(safe(v), 1)} tonnes, so it tips over. Bring the load closer in.`,
    high: `It could hold ${fmt(safe(v), 1)} tonnes there. That's safe, but it only reaches ${fmt(reachOf(v), 1)} m. You can lower the arm.`,
  }),
  box: (v) => [[0, 0, 4], [FOOT[0] + v.L + 3, FOOT[1] + v.L + 2, -4]],
  tick: (v) => [Math.min(FOOT[0] + v.L, tipOf(v)[0] + 3), 9, 0],
  draw(k, v, s) {
    const tips = s.known && safe(v) < v.W * 0.96, hinge: V3 = [13, 0, 0];
    const a = tips && s.t !== null ? -0.24 * ease((s.t - 0.4) / 1.6) : 0;
    const at = (p: V3) => turnAbout(p, hinge, a), turn: V3 = [0, 0, a];
    k.box(at([9, 2.2, 0]), [9, 1.4, 4], k.pal.mark, { turn });
    k.box(at([11.5, 4, -1.2]), [2.4, 2.4, 1.6], k.pal.face, { turn });
    for (const x of [6, 9, 12]) for (const z of [-2, 2]) { const w = at([x, 1, z]); k.rod(w, add(w, [0, 0, z * 0.35]), 1, '#39435f'); }
    const fat = 1 + Math.cbrt(v.C) * 0.6;
    k.box(at([FOOT[0] - v.c, 3 + fat / 2, 0]), [fat * 0.8, fat, 3.4], k.pal.x, { turn });
    k.label(`${fmt(v.C)} tonnes`, at([FOOT[0] - v.c - 0.5, 4.2 + fat, 0]), k.pal.x, 15);
    const big = 1.4 + Math.cbrt(v.W) * 0.75;
    if (!s.known) {
      k.box([FOOT[0] + v.L * 0.75, big / 2, 0], [big, big, big], k.pal.pen);
      k.label(`${fmt(v.W)} tonnes`, [FOOT[0] + v.L * 0.75, big + 1.2, 0], k.pal.pen, 16);
      return;
    }
    const foot = at(FOOT), tip = at(tipOf(v));
    k.rod(foot, lerp(foot, tip, 0.55), 0.5, k.pal.mark);
    k.rod(lerp(foot, tip, 0.5), tip, 0.32, k.pal.face);
    const rise = tips || s.t === null ? 0 : Math.min(6, Math.max(0, tip[1] - big - 1)) * ease((s.t - 0.4) / 3);
    const high = Math.max(0, Math.min(rise, tip[1] - big));
    k.line([tip, [tip[0], Math.min(tip[1], high + big), 0]], k.pal.ink, 3);
    k.box([tip[0], high + big / 2, 0], [big, big, big], k.pal.pen);
    k.label(`${fmt(v.W)} tonnes`, [tip[0] + big / 2 + 0.4, high + big / 2, -big / 2], k.pal.pen, 16, { left: true });
    if (s.t !== null) return;
    measure(k, [FOOT[0], 0.1, -3], [tip[0], 0.1, -3], 'd', k.pal.x, [0, 0, 0.4], [0, 0, -1.2]);
    k.line(span(16, (u): V3 => [FOOT[0] + 4 * Math.cos(v.θ * RAD * u), FOOT[1] + 4 * Math.sin(v.θ * RAD * u), -0.6]), k.pal.y, 3);
    k.label('θ', [FOOT[0] + 5.3 * Math.cos((v.θ * RAD) / 2), FOOT[1] + 5.3 * Math.sin((v.θ * RAD) / 2), -0.6], k.pal.y, 21, { maths: true });
    k.line([FOOT, [FOOT[0] + 6, FOOT[1], 0]], k.pal.soft, 2, { dash: true });
  },
};

// ---------------------------------------------------------------- compression

const squash = new Graph({ x: [0, 100], y: [0, 20], xs: 'x', ys: 'r', xl: 'how far up the piston is, %', yl: 'times squashed', w: 22, h: 16 });
const swept = (v: Vals) => round(v.b) * v.s;
/** How many times smaller the space is once the piston is a share of the way up. */
const pressed = (v: Vals, u = 1) => (swept(v) + v.c) / (swept(v) * (1 - u) + v.c);
const compress: Level = {
  id: 'compress', title: 'Squeeze the fuel', branch: 'machines', stars: 3, after: 'boom', world: 'desk', curveColour: 'y', close: 0.7,
  free: ['c'],
  vars: { c: V('c', 'space left at the top', 'cm³', 'y', 10, 120), b: V('b', 'bore, the width', 'cm', 'none', 6, 12), s: V('s', 'stroke, how far it moves', 'cm', 'none', 6, 11) },
  mission: (v) => `The piston is ${fmt(v.b)} cm wide and moves ${fmt(v.s)} cm. How much space should be left at the top, so the fuel and air are squashed ${fmt(v.r)} times smaller?`,
  openMission: (v) => `Shape the cylinder so that it squashes the fuel and air ${fmt(v.r)} times smaller.`,
  dragTip: 'Drag the end of the curve up or down.',
  lines: [
    L('V', 'space the piston sweeps', 'cm³', 'none', 'V = {π * b^2|4} * s'),
    L('r', 'compression ratio', 'times', 'y', 'r = {V + c|c}', (v) => ({ n: v.r, tol: 0.3 })),
  ],
  reading: 'V + c is all the space with the piston at the bottom, and c is what\'s left with it at the top. The ratio is how many times one goes into the other.',
  handle: { at: (v) => squash.at(100, pressed(v)), set: (p, v) => ({ c: swept(v) / (Math.max(1.5, squash.back(p)[1]) - 1) }) },
  explore: { given: { b: 8, s: 10, r: 11 }, answer: { c: 50.3 }, start: { c: 115 } },
  pool: puzzles(
    [{ b: 8, s: 9, r: 10 }, { c: 50.3 }], [{ b: 7, s: 8, r: 9 }, { c: 38.5 }], [{ b: 9, s: 10, r: 12 }, { c: 57.8 }], [{ b: 10, s: 9, r: 9 }, { c: 88.4 }],
    [{ b: 8, s: 8, r: 14 }, { c: 30.9 }], [{ b: 7.5, s: 9, r: 11 }, { c: 39.8 }], [{ b: 9, s: 9, r: 16 }, { c: 38.2 }],
  ),
  steps: (p) => {
    const { b, s, r } = p.given, vol = swept(p.given);
    return [
      `The piston sweeps V = π × ${fmt(b)}² ÷ 4 × ${fmt(s)} = ${fmt(vol, 1)} cm³.`,
      `Split the fraction up: (V + c) ÷ c is V ÷ c + 1. So V ÷ c + 1 = ${fmt(r)}, and V ÷ c = ${fmt(r - 1)}.`,
      `${fmt(vol, 1)} ÷ ${fmt(r - 1)} = ${fmt(p.answer.c)}, so c = ${fmt(p.answer.c)}`,
    ];
  },
  pick: {
    ask: 'Squashing the fuel before it burns gives a much bigger push. Which steps say how many times smaller it gets?',
    right: { why: 'Compare all the space at the start with the little that\'s left at the end.' },
    wrong: [
      { math: ['V = {π * b^2|4} * s', 'r = {V|c}'], why: 'Close, but the space at the top is there at the start as well. You\'d be out by exactly 1.' },
      { math: ['V = {π * b^2|4} * s', 'r = {c|V + c}'], why: 'Upside down. This says what share of the space is left, not how many times smaller it is.' },
    ],
  },
  why: 'Petrol engines squash about 10 times. Diesels go to 16 or more, and that makes the air so hot that they don\'t need a spark.',
  T: () => 3,
  curve: (v) => squash.plot((x) => pressed(v, x / 100)),
  judge: (v) => check(pressed(v), v.r, 0.3, {
    ok: `Squashed ${fmt(pressed(v), 1)} times smaller. Now for the spark.`,
    low: `It's only squashed ${fmt(pressed(v), 1)} times. That's a weak bang. Leave less space.`,
    high: `Squashed ${fmt(pressed(v), 1)} times is too tight. The fuel goes off early and the engine knocks. Leave more space.`,
  }, (n) => squash.at(100, n)),
  box: () => [[-3.5, 0, 6], [44, 21, -8]],
  view: [-0.14, 0.2, -1],
  tick: () => [42, 17, 0],
  draw(k, v, s) {
    squash.draw(k);
    squash.goalY(k, v.r, `${fmt(v.r)} times`);
    const K = 1.15, x = 35, z = -1, r = v.b * 0.5, base = 3, u = s.t === null ? 0 : s.t / 3;
    const gap = s.known ? v.c / round(v.b) : 0, crown = base + v.s * K * (s.known ? u : 0), head = base + (v.s + gap) * K;
    k.rod([x, crown - 1.6, z], [x, crown, z], r, k.pal.x);
    k.rod([x, 0, z], [x, crown - 1.6, z], 0.5, k.pal.soft);
    for (const e of [-1, 1]) k.line([[x + e * (r + 0.1), 1, z], [x + e * (r + 0.1), s.known ? head : base + v.s * K, z]], k.pal.ink, 4);
    measure(k, [x + r + 1.3, base, z], [x + r + 1.3, base + v.s * K, z], 's', k.pal.x, [0.4, 0, 0], [1, 0, 0]);
    k.line([[x - r, base + v.s * K, z - r], [x + r, base + v.s * K, z - r]], k.pal.soft, 2, { dash: true });
    if (!s.known) return;
    k.rod([x, head, z], [x, head + 0.8, z], r + 0.3, k.pal.face);
    const hot = clamp((pressed(v, u) - 1) / 12), bang = s.t !== null && s.t >= 3;
    k.rod([x, crown, z], [x, Math.max(crown + 0.05, head), z], r * 0.98, bang ? k.pal.mark : hot > 0.35 ? k.pal.pen : k.pal.water, { opacity: 0.25 + hot * 0.5 });
    k.rod([x, head + 0.8, z], [x, head + 2, z], 0.35, k.pal.ink);
    k.label('c', [x - r - 1.2, base + (v.s + gap / 2) * K, z], k.pal.y, 23, { maths: true });
    squash.drop(k, s.t === null ? 100 : u * 100, pressed(v, s.t === null ? 1 : u));
  },
};

// ---------------------------------------------------------------- stacking a boat

const SEA_Y = 11, MID = 16, UP = 1.5, MAST = 16;
const centre = (v: Vals) => (v.M * v.k + v.m * v.h) / (v.M + v.m);
const holdUp = (v: Vals) => v.d / 2 + (v.w * v.w) / (12 * v.d);
const spare = (v: Vals) => holdUp(v) - centre(v);
/** How far a wave leans it over. With nothing to spare it keeps going. */
const heel = (S: number) => (S >= 0.25 ? 0.3 / S : Math.min(2.3, 1.2 + (0.25 - S) * 3));
const mastTop = (a: number): V3 => [MID + MAST * Math.sin(a), SEA_Y + MAST * Math.cos(a), -4.4];
const stack: Level = {
  id: 'stack', title: 'Don\'t capsize', branch: 'machines', stars: 4, after: 'compress', world: 'desk', curveColour: 'y', close: 0.9,
  free: ['h'],
  vars: {
    h: V('h', 'height of the middle of the cargo', 'm', 'y', 0.5, 8, { step: 0.01 }), M: V('M', 'mass of the boat', 'tonnes', 'none', 100, 500, { step: 1 }), k: V('k', 'height of the middle of the boat', 'm', 'none', 0.8, 2.5),
    m: V('m', 'mass of the cargo', 'tonnes', 'none', 100, 400, { step: 1 }), d: V('d', 'how deep it sits', 'm', 'none', 1.2, 3.5), w: V('w', 'width of the boat', 'm', 'none', 6, 12),
  },
  mission: (v) => `Stack the cargo as high as the rules allow. The balance point must stay ${fmt(v.S)} m below the tipping point, or a big wave could roll the boat right over.`,
  openMission: (v) => `Load the boat so that its balance point is ${fmt(v.S)} m below the tipping point.`,
  dragTip: 'Drag the middle of the cargo up or down.',
  lines: [
    L('G', 'balance point of the whole boat', 'm', 'none', 'G = {M * k + m * h|M + m}'),
    L('K', 'tipping point', 'm', 'none', 'K = {d|2} + {w^2|12 * d}'),
    L('S', 'safety to spare', 'm', 'y', 'S = K - G', (v) => ({ n: v.S, tol: 0.12 })),
  ],
  reading: 'All heights are measured up from the bottom of the boat. G is an average, but the heavier part counts for more. K depends only on the shape under water, so work it out first.',
  handle: { at: (v) => [MID, SEA_Y + (v.h - v.d) * UP, 0], set: (p, v) => ({ h: (p[1] - SEA_Y) / UP + v.d }) },
  explore: { given: { M: 300, k: 1.5, m: 200, d: 2, w: 8, S: 1 }, answer: { h: 4.42 }, start: { h: 7.8 } },
  pool: puzzles(
    [{ M: 300, k: 1.6, m: 200, d: 2.5, w: 9, S: 0.8 }, { h: 5.48 }], [{ M: 240, k: 1.2, m: 160, d: 2, w: 8, S: 0.9 }, { h: 5.12 }], [{ M: 200, k: 1, m: 150, d: 1.5, w: 7, S: 1 }, { h: 4.44 }],
    [{ M: 360, k: 1.8, m: 240, d: 2.4, w: 10, S: 1.2 }, { h: 5.98 }], [{ M: 200, k: 1.5, m: 300, d: 2.5, w: 10, S: 0.8 }, { h: 5.31 }], [{ M: 300, k: 1.4, m: 250, d: 2, w: 9, S: 1.1 }, { h: 5.53 }],
  ),
  steps: (p) => {
    const { M, k, m, d, w, S } = p.given, K = holdUp(p.given), G = K - S;
    return [
      `The tipping point first: K = ${fmt(d)} ÷ 2 + ${fmt(w)}² ÷ (12 × ${fmt(d)}) = ${fmt(d / 2)} + ${fmt((w * w) / 12 / d)} = ${fmt(K)} m.`,
      `Leave ${fmt(S)} m to spare, so the balance point can be at G = ${fmt(K)} \u2212 ${fmt(S)} = ${fmt(G)} m.`,
      `Undo the average: G × (M + m) = ${fmt(G)} × ${fmt(M + m)} = ${fmt(G * (M + m), 0)}. The boat is ${fmt(M)} × ${fmt(k)} = ${fmt(M * k)} of that, which leaves ${fmt(G * (M + m) - M * k, 0)} for the cargo.`,
      `${fmt(G * (M + m) - M * k, 0)} ÷ ${fmt(m)} is about ${fmt(p.answer.h)}, so h = ${fmt(p.answer.h)}`,
    ];
  },
  pick: {
    ask: 'Pile cargo high and a boat gets wobbly. Which steps tell you how much safety is left?',
    right: { why: 'The balance point has to stay below the tipping point. A wider boat lifts K a lot, because the width is squared.' },
    wrong: [
      { math: ['G = {k + h|2}', 'K = {d|2} + {w^2|12 * d}', 'S = K - G'], why: 'That\'s a plain average. The boat and the cargo have different masses, so the heavier one has to count for more.' },
      { math: ['G = {M * k + m * h|M + m}', 'K = {d|2} + {w^2|12 * d}', 'S = K + G'], why: 'Adding them says that piling the cargo higher makes the boat safer. Don\'t sail on that boat.' },
    ],
  },
  why: 'In 1628 the Swedish warship Vasa was built too tall and narrow. She sailed about 1,300 metres, met a breeze, and rolled over.',
  T: () => 5,
  curve: (v) => span(50, (u) => mastTop(heel(spare(v)) * u)),
  judge(v) {
    const S = spare(v);
    if (S <= 0.05) return { ok: false, text: `The balance point is ${S < 0 ? `${fmt(-S)} m above` : 'right at'} the tipping point. One wave and over she goes. Stack it lower.` };
    return check(S, v.S, 0.12, {
      ok: 'She leans, and she comes back up. That\'s as high as it goes.',
      low: `Only ${fmt(S)} m to spare, so she rolls much too far. Stack it lower.`,
      high: `${fmt(S)} m to spare is safer than it needs to be. You can stack it higher.`,
    });
  },
  box: () => [[-1, 0, 6], [33, 29, -6]],
  view: [-0.16, 0.16, -1],
  tick: () => [27, 20, 0],
  draw(k, v, s) {
    const S = spare(v), max = heel(S), u = s.t === null ? 0 : s.t / 5;
    const a = !s.known || s.t === null ? 0 : S <= 0.05 ? max * ease(u * 1.1) : max * Math.sin(u * 2.5 * TAU) * Math.min(1, 1.12 * (1 - u));
    const pivot: V3 = [MID, SEA_Y, 0], at = (x: number, up: number, z = 0) => turnAbout([MID + x, SEA_Y + (up - v.d) * UP, z], pivot, -a), turn: V3 = [0, 0, -a];
    k.box([MID, SEA_Y / 2, 0], [34, SEA_Y, 11], k.pal.water, { opacity: 0.3 });
    const swell = s.t === null ? 0 : 0.9 * Math.sin(u * Math.PI);
    k.line(span(60, (q): V3 => [-1 + 34 * q, SEA_Y + swell * Math.sin(q * 14 - u * 16), -5.6]), k.pal.x, 3.5);
    const wide = v.w * UP, sides = v.d + 1.4;
    k.box(at(0, 0.25), [wide, 0.5 * UP, 8], '#39435f', { turn });
    for (const e of [-1, 1]) k.box(at(e * (wide / 2 - 0.25), sides / 2), [0.5, sides * UP, 8], '#39435f', { turn });
    for (const z of [3.6, -3.8]) k.rod(at(0, sides * 0.4, z), turnAbout([MID, SEA_Y + MAST, z], pivot, -a), 0.13, k.pal.soft);
    k.rod(turnAbout([MID, SEA_Y + MAST - 0.6, 3.6], pivot, -a), turnAbout([MID, SEA_Y + MAST - 0.6, -3.8], pivot, -a), 0.13, k.pal.soft);
    k.line([at(-wide / 2, holdUp(v), -4.4), at(wide / 2, holdUp(v), -4.4)], k.pal.y, 3, { dash: true });
    k.label('K', at(wide / 2 + 1, holdUp(v), -4.4), k.pal.y, 21, { maths: true });
    if (!s.known) return;
    // The same cargo each time: the taller it's stacked, the narrower it gets.
    const tall = Math.max(0.3, 2 * (v.h - 0.55)), broad = Math.min(wide * 0.86, Math.max(3, (wide * 4) / tall)), rows = Math.max(1, Math.min(8, Math.round(tall / 1.5)));
    for (let i = 0; i < rows; i++) for (const e of [-1, 1]) k.box(at((e * broad) / 4, v.h + tall * ((i + 0.5) / rows - 0.5)), [broad / 2, (tall / rows) * UP, 6.5], [k.pal.mark, k.pal.water, k.pal.face][(i + (e + 1) / 2) % 3], { turn });
    const G = at(0, centre(v), -4.4);
    k.ball(G, 0.45, k.pal.pen, { flat: true });
    k.label('G', add(G, [-1.2, 0, 0]), k.pal.pen, 21, { maths: true });
    if (s.t === null) measure(k, at(1.6, centre(v), -4.4), at(1.6, holdUp(v), -4.4), 'S', k.pal.ink, [0.4, 0, 0], [1.1, 0, 0]);
  },
};

// ---------------------------------------------------------------- crank

const turnGraph = new Graph({ x: [0, 180], y: [0, 25], xs: 'θ', ys: 'y', xl: 'angle in degrees', yl: 'height of the piston in cm', w: 22, h: 16 });
const lift = (v: Vals, θ = v.θ) => v.r * Math.cos(θ * RAD) + Math.sqrt(Math.max(0, v.l * v.l - (v.r * Math.sin(θ * RAD)) ** 2));
const crank: Level = {
  id: 'crank', title: 'Turn the crank', branch: 'machines', stars: 4, after: 'stack', world: 'desk', curveColour: 'y', close: 0.5,
  free: ['θ'],
  vars: { θ: V('θ', 'angle of the crank (theta)', '°', 'x', 0, 180), r: V('r', 'length of the crank', 'cm', 'none', 2, 7), l: V('l', 'length of the rod', 'cm', 'none', 8, 16) },
  mission: (v) => `The valve has to open when the piston is ${fmt(v.y)} cm above the middle of the crank. The crank is ${fmt(v.r)} cm and the rod is ${fmt(v.l)} cm. How far round has it turned?`,
  openMission: (v) => `Stop the piston exactly ${fmt(v.y)} cm above the middle of the crank.`,
  dragTip: 'Drag the end of the curve left or right to turn the crank.',
  lines: [L('y', 'height of the piston', 'cm', 'y', 'y = r * cos(θ) + sqrt(l^2 - (r * sin(θ))^2)', (v) => ({ n: v.y, tol: 0.2 }))],
  reading: 'The first part is how high the crank reaches. The second is Pythagoras: the rod is the long side of a right-angled triangle, r sin(θ) is how far sideways it leans, and the root gives how high it reaches.',
  handle: { at: (v) => turnGraph.at(v.θ, lift(v)), set: (p) => ({ θ: turnGraph.back(p)[0] }) },
  explore: { given: { r: 5, l: 12, y: 13.69 }, answer: { θ: 60 }, start: { θ: 20 } },
  pool: puzzles(
    [{ r: 4, l: 10, y: 10.63 }, { θ: 70 }], [{ r: 5, l: 14, y: 13.97 }, { θ: 80 }], [{ r: 6, l: 15, y: 17.61 }, { θ: 55 }], [{ r: 4.5, l: 12, y: 10.37 }, { θ: 100 }],
    [{ r: 5, l: 11, y: 13.95 }, { θ: 45 }], [{ r: 6, l: 16, y: 12.92 }, { θ: 110 }], [{ r: 4, l: 9, y: 6.31 }, { θ: 120 }],
  ),
  steps: ({ given: { r, l, y }, answer: { θ } }) => {
    const top = r * r + y * y - l * l;
    return [
      `The crank, the rod and the height y make a triangle, and you know all three sides: ${fmt(r)}, ${fmt(l)} and ${fmt(y)}.`,
      `The cosine rule finds an angle from three sides: cos(θ) = (r² + y² \u2212 l²) ÷ (2 × r × y).`,
      `That's (${fmt(r * r)} + ${fmt(y * y, 1)} \u2212 ${fmt(l * l)}) ÷ (2 × ${fmt(r)} × ${fmt(y)}) = ${fmt(top, 1)} ÷ ${fmt(2 * r * y, 1)} = ${fmt(top / (2 * r * y), 3)}.`,
      `acos(${fmt(top / (2 * r * y), 3)}) is about ${fmt(θ)}, so θ = ${fmt(θ)}`,
    ];
  },
  pick: {
    ask: 'The crank goes round, and a rod turns that into up and down. Which formula gives the height of the piston?',
    right: { why: 'Add how high the crank reaches to how high the leaning rod reaches. The more the rod leans, the less height it gives.' },
    wrong: [
      { math: ['y = r * cos(θ) + l'], why: 'That would be right if the rod always stood straight up. It leans over as the crank turns, so it loses some height.' },
      { math: ['y = r * cos(θ) + sqrt(l^2 + (r * sin(θ))^2)'], why: 'The rod is the longest side of the triangle, so the other side has to be shorter than it. That means take away, not add.' },
    ],
  },
  why: 'Look at the curve: it\'s nearly a cosine wave, but not quite. That small difference is why four-cylinder engines buzz.',
  T: () => 3,
  curve: (v) => turnGraph.plot((x) => lift(v, x), 0, v.θ),
  judge: (v) => check(lift(v), v.y, 0.2, {
    ok: `The piston is at ${fmt(lift(v), 1)} cm, and the valve opens.`,
    low: `The piston is only at ${fmt(lift(v), 1)} cm. The crank has turned too far.`,
    high: `The piston is still up at ${fmt(lift(v), 1)} cm. Turn the crank further.`,
  }, (n) => turnGraph.at(v.θ, n)),
  box: () => [[-3.5, 0, 3], [44, 24, -5]],
  view: [-0.14, 0.18, -1],
  tick: () => [42, 18, 0],
  draw(k, v, s) {
    turnGraph.draw(k);
    turnGraph.goalY(k, v.y, `${fmt(v.y)} cm`);
    const X = 34, Y = 6, K = 0.72, a = s.known ? v.θ * (s.t === null ? 1 : s.t / 3) : 0;
    const up = lift(v, a) * K, pin: V3 = [X + v.r * K * Math.sin(a * RAD), Y + v.r * K * Math.cos(a * RAD), -0.6];
    k.box([X, 0.4, 1], [9, 0.8, 4], k.pal.soft);
    k.box([X, Y / 2, 1.4], [1.2, Y, 0.8], k.pal.soft);
    k.rod([X, Y, 0.4], [X, Y, -0.2], v.r * K + 0.8, k.pal.face);
    k.rod([X, Y, 0.8], [X, Y, -0.6], 0.4, k.pal.ink);
    k.line([[X, Y, -0.65], pin], k.pal.pen, 6);
    k.rod(pin, [X, Y + up, -0.6], 0.3, k.pal.mark);
    k.rod([X, Y + up - 0.9, -0.6], [X, Y + up + 0.9, -0.6], 2.3, k.pal.x, { opacity: 0.75 });
    const low = Y + (v.l - v.r) * K - 1, high = Y + (v.l + v.r) * K + 1.4;
    for (const e of [-1, 1]) k.line([[X + e * 2.5, low, -0.6], [X + e * 2.5, high, -0.6]], k.pal.ink, 4);
    k.line([[X - 4.5, Y + v.y * K, -0.6], [X + 4.5, Y + v.y * K, -0.6]], k.pal.pen, 3, { dash: true });
    measure(k, [X + 6, Y, -0.6], [X + 6, Y + v.y * K, -0.6], 'y', k.pal.y, [0.4, 0, 0], [1.1, 0, 0]);
    if (s.known) turnGraph.drop(k, a, lift(v, a));
  },
};

// ---------------------------------------------------------------- the whole engine

const PLAN: [number, number] = [2.5, 2]; // the corner of the drawing, where 1 cm is 1 square
const pace = (v: Vals) => (v.s * v.n) / 3000;
const size = (v: Vals) => v.N * round(v.b) * v.s;
const power = (v: Vals) => (v.p * size(v) * v.n) / 120000;
const engine: Level = {
  id: 'engine', title: 'Build an engine', branch: 'machines', stars: 4, after: 'crank', world: 'desk', curveColour: 'y', close: 0.35,
  free: ['s', 'b'],
  vars: {
    s: V('s', 'stroke, how far the piston moves', 'cm', 'y', 5, 14), b: V('b', 'bore, the width of the piston', 'cm', 'x', 5, 14), n: V('n', 'engine speed', 'turns per min', 'none', 2000, 9000, { step: 100 }),
    N: V('N', 'number of cylinders', '', 'none', 1, 6, { step: 1 }), p: V('p', 'average pressure', 'MPa', 'none', 0.5, 2),
  },
  mission: (v) => `Design a ${fmt(v.N)} cylinder engine that makes ${fmt(v.P)} kW at ${fmt(v.n)} turns a minute. The pistons should average ${fmt(v.u)} m/s. Any faster and they'd shake themselves to bits.`,
  openMission: (v) => `Design an engine that makes ${fmt(v.P)} kW, with pistons moving at ${fmt(v.u)} m/s.`,
  dragTip: 'Drag the corner of the cylinder on the plan. Across changes the bore, and up changes the stroke.',
  lines: [
    L('u', 'average piston speed', 'm/s', 'none', 'u = {s * n|3000}', (v) => ({ n: v.u, tol: 0.4 })),
    L('V', 'size of the engine', 'cm³', 'none', 'V = N * {π * b^2|4} * s'),
    L('P', 'power', 'kW', 'y', 'P = {p * V * n|120000}', (v) => ({ n: v.P, tol: v.P * 0.04 })),
  ],
  reading: 'Big N counts cylinders and small n is the engine speed. Big P is power and small p is pressure. The 3000 and 120000 only tidy up the units, such as minutes into seconds.',
  handle: { at: (v) => [PLAN[0] + v.b, PLAN[1] + v.s, 1.8], set: (p) => ({ b: p[0] - PLAN[0], s: p[1] - PLAN[1] }) },
  explore: { given: { N: 4, n: 6000, p: 1, u: 18, P: 102.1 }, answer: { s: 9, b: 8.5 }, start: { s: 5.5, b: 12 } },
  pool: puzzles(
    [{ N: 4, n: 6000, p: 1.1, u: 16, P: 112 }, { s: 8, b: 9 }], [{ N: 3, n: 5400, p: 1.2, u: 18, P: 81.4 }, { s: 10, b: 8 }], [{ N: 6, n: 6600, p: 1, u: 18.7, P: 178.4 }, { s: 8.5, b: 9 }],
    [{ N: 4, n: 4500, p: 1.5, u: 15, P: 159.5 }, { s: 10, b: 9.5 }], [{ N: 2, n: 7500, p: 1, u: 18, P: 70.7 }, { s: 7.2, b: 10 }], [{ N: 6, n: 3600, p: 1.4, u: 14.4, P: 287.4 }, { s: 12, b: 11 }],
  ),
  steps: ({ given: { N, n, p, u, P }, answer: { s, b } }) => {
    const vol = (P * 120000) / (p * n), each = vol / N / s;
    return [
      `Only the first line has a single unknown, so start there: s = ${fmt(u)} × 3000 ÷ ${fmt(n)} = ${fmt(s)}`,
      `Now the power. V = ${fmt(P)} × 120000 ÷ (${fmt(p)} × ${fmt(n)}) = ${fmt(vol, 0)} cm³.`,
      `Share that between ${fmt(N)} cylinders and divide by the stroke: ${fmt(vol, 0)} ÷ ${fmt(N)} ÷ ${fmt(s)} = ${fmt(each, 1)} cm² for each piston.`,
      `That's π × b² ÷ 4, so b = √(${fmt(each, 1)} × 4 ÷ π) = ${fmt(b)}. Together, s = ${fmt(s)} and b = ${fmt(b)} makes your engine.`,
    ];
  },
  pick: {
    ask: 'Piston speed sets the stroke, and power sets the size. Which set of steps describes the whole engine?',
    right: { why: 'More cylinders, more pressure or more speed all give more power. The piston speed is what stops you going too far.' },
    wrong: [
      { math: ['u = {s * n|6000}', 'V = N * {π * b^2|4} * s', 'P = {p * V * n|120000}'], why: 'Each turn takes the piston up and back down again, so it covers the stroke twice. This only counts it once.' },
      { math: ['u = {s * n|3000}', 'V = {π * b^2|4} * s', 'P = {p * V * n|120000}'], why: 'That\'s the size of just one cylinder. The others are doing their share of the work too.' },
    ],
  },
  why: 'This is how real engines begin: a few simple formulas pulling against each other. Racing engines use a short stroke so that they can spin faster.',
  T: () => 4,
  curve(v) {
    const [x, y] = PLAN;
    const p: V3[] = [[x, y, 1.8], [x, y + v.s, 1.8], [x + v.b, y + v.s, 1.8], [x + v.b, y, 1.8]];
    return span(60, (u) => along(p, u));
  },
  judge(v) {
    const u = pace(v), P = power(v);
    if (u > v.u + 0.4) return { ok: false, text: `The pistons race along at ${fmt(u, 1)} m/s and break. Make the stroke shorter.` };
    if (u < v.u - 0.4) return { ok: false, text: `The pistons only average ${fmt(u, 1)} m/s. There's room for a longer stroke.` };
    return check(P, v.P, v.P * 0.04, {
      ok: `${fmt(P, 0)} kW, and it purrs. That's a real engine.`,
      low: `The stroke is right, but it only makes ${fmt(P, 1)} kW. Make the pistons wider.`,
      high: `The stroke is right, but it makes ${fmt(P, 1)} kW, which is too much. Make the pistons narrower.`,
    });
  },
  box: () => [[-1, 0, 4], [51, 20, -5]],
  view: [-0.16, 0.22, -1],
  tick: () => [44, 17, 0],
  draw(k, v, s) {
    const [px, py] = PLAN;
    k.page(0, 0, 18, 18, 2);
    k.label('plan of one cylinder', [9, 19.2, 1.9], k.pal.soft, 14, { light: true });
    k.line([[px - 1, py, 1.85], [px + 14.5, py, 1.85]], k.pal.ink, 3);
    if (s.known) {
      k.strip([[px, py, 1.9], [px + v.b, py, 1.9]], [[px, py + v.s, 1.9], [px + v.b, py + v.s, 1.9]], k.pal.water, 0.4);
      measure(k, [px, py - 0.9, 1.8], [px + v.b, py - 0.9, 1.8], 'b', k.pal.x, [0, 0.35, 0], [0, -0.9, 0]);
      measure(k, [px - 1, py, 1.8], [px - 1, py + v.s, 1.8], 's', k.pal.y, [0.35, 0, 0], [-0.8, 0, 0]);
    }
    // The engine itself, turning over slowly.
    const N = Math.round(v.N), x0 = 22, wide = 20, gap = wide / N, axis = 4, rod = 5.5;
    const r = s.known ? Math.min(v.b * 0.15, gap * 0.48) : 1.2, throwBy = s.known ? v.s * 0.16 : 1.3;
    const turn = s.t === null ? 0 : s.t * TAU * 1.4, broken = s.known && s.t !== null && s.t > 1.5 && pace(v) > v.u + 0.4;
    const now = broken ? 1.5 * TAU * 1.4 : turn;
    k.box([x0 + wide / 2, 0.6, 0], [wide + 2, 1.2, 5], k.pal.soft);
    k.rod([x0 - 1, axis, 0], [x0 + wide + 1, axis, 0], 0.35, k.pal.ink);
    k.rod([x0 + wide + 1, axis, 0], [x0 + wide + 1.8, axis, 0], 3, k.pal.face);
    k.label(`${N} cylinder${N > 1 ? 's' : ''}`, [x0 + wide / 2, 16.5, 0], k.pal.ink, 15);
    for (let i = 0; i < N; i++) {
      const x = x0 + gap * (i + 0.5), a = now + (i * TAU) / N, pin: V3 = [x, axis + throwBy * Math.cos(a), throwBy * Math.sin(a)];
      const up = axis + throwBy * Math.cos(a) + Math.sqrt(rod * rod - (throwBy * Math.sin(a)) ** 2), top = axis + rod + throwBy + 1.3;
      k.rod([x, axis, 0], pin, 0.3, k.pal.pen);
      k.rod(pin, [x, up, 0], 0.2, k.pal.mark);
      k.rod([x, up - 0.5, 0], [x, up + 0.6, 0], r * 0.95, broken && i === 0 ? k.pal.pen : k.pal.x);
      k.rod([x, axis + rod - throwBy - 0.7, 0], [x, top, 0], r, k.pal.water, { opacity: 0.25 });
      k.rod([x, top, 0], [x, top + 0.6, 0], r + 0.1, k.pal.face);
      // A flash at the top of every second turn.
      if (s.t !== null && !broken && Math.cos(a) > 0.8 && Math.floor(a / TAU + 0.5) % 2) k.rod([x, up + 0.6, 0], [x, top, 0], r * 0.9, k.pal.mark, { opacity: 0.8 });
      if (broken && i < 2) for (let j = 0; j < 4; j++) k.ball([x + Math.sin(j * 2 + s.t!) * 0.6, top + 0.8 + ((s.t! * 3 + j * 1.1) % 4), 0], 0.35 + j * 0.12, '#8b97b5', { opacity: 0.5 });
    }
    // Power, on a tall gauge.
    const gx = 48, full = 11, share = s.known ? clamp(power(v) / v.P, 0, 1.5) * (broken ? 0 : s.t === null ? 1 : ease(s.t / 3)) : 0;
    k.rod([gx, 0, 0], [gx, 17, 0], 1, k.pal.face, { opacity: 0.35 });
    if (share > 0.01) k.rod([gx, 0, 0], [gx, share * full, 0], 0.85, k.pal.y);
    k.line([[gx - 1.6, full, -1], [gx + 1.6, full, -1]], k.pal.pen, 5);
    k.label(`${fmt(v.P)} kW`, [gx, 18.4, 0], k.pal.pen, 16);
  },
};

export const MACHINES = [crane, cargo, gears, piston, coaster, boom, compress, stack, crank, engine];
