import { L, V, fmt, puzzles, span, type Kit, type Level, type V3, type Vals } from '../core';
import { Graph, add, check, floorScale, measure, tank } from '../scenes';

// ---------------------------------------------------------------- tank

const level = new Graph({ x: [0, 10], y: [0, 100], xs: 't', ys: 'V', xl: 'seconds', yl: 'litres', w: 24, h: 16 });
const fill: Level = {
  id: 'tank', title: 'Fill the tank', branch: 'flow', stars: 1, after: 'throw', world: 'desk', clock: true, curveColour: 'y', close: 0.6,
  free: ['Q'],
  vars: { Q: V('Q', 'flow', 'litres per s', 'y', 0.5, 40), t: V('t', 'time', 's', 'x', 1, 10) },
  mission: (v) => `The tap runs for ${fmt(v.t)} seconds. Fill the tank to the ${fmt(v.V)} litre line, no more and no less.`,
  openMission: (v) => `Fill the tank to the ${fmt(v.V)} litre line, no more and no less.`,
  dragTip: 'Drag the end of the line up or down.',
  lines: [L('V', 'volume', 'litres', 'y', 'V = Q * t', (v) => ({ n: v.V, tol: 1.5 }))],
  reading: 'Q is the flow: how many litres come out every second. Scientists use Q for the quantity that flows.',
  handle: { at: (v) => level.at(v.t, v.Q * v.t), set: (p, v) => ({ Q: level.back(p)[1] / v.t }) },
  explore: { given: { t: 5, V: 60 }, answer: { Q: 12 }, start: { Q: 4 } },
  pool: puzzles([{ t: 4, V: 60 }, { Q: 15 }], [{ t: 8, V: 72 }, { Q: 9 }], [{ t: 6, V: 48 }, { Q: 8 }], [{ t: 5, V: 90 }, { Q: 18 }], [{ t: 10, V: 65 }, { Q: 6.5 }], [{ t: 3, V: 75 }, { Q: 25 }]),
  steps: ({ given: { t, V: vol }, answer: { Q } }) => [
    `The tank needs ${vol} litres, and the tap has ${t} seconds to do it.`,
    `So ${vol} = Q × ${t}. To undo a times, divide.`,
    `${vol} ÷ ${t} = ${fmt(Q)}, so Q = ${fmt(Q)}`,
  ],
  pick: {
    ask: 'Water comes in at a steady rate. Which formula gives how much is in the tank?',
    right: { why: 'Every second adds the same amount. It is the steady cruise formula again, with litres in place of metres.' },
    wrong: [
      { math: ['V = {Q|t}'], why: 'That would leave less water in the tank the longer the tap runs.' },
      { math: ['V = Q + t'], why: 'Litres per second and seconds are different things, so adding them means nothing.' },
    ],
  },
  why: 'Speed fills up distance, flow fills up volume, and wages fill up a bank account. They\'re all the same formula.',
  T: (v) => v.t,
  curve: (v) => level.plot((t) => v.Q * t, 0, v.t),
  judge: (v) => check(v.Q * v.t, v.V, 1.5, {
    ok: 'Right on the line.',
    low: `Only ${fmt(v.Q * v.t, 1)} litres. It needs ${fmt(v.V)}.`,
    high: `${fmt(v.Q * v.t, 1)} litres is too much. Mind your feet.`,
  }, (n) => level.at(v.t, n)),
  box: () => [[-3.5, 0, 2], [42, 21, -6]],
  tick: () => [40, 14, 0],
  draw(k, v, s) {
    level.draw(k);
    level.goalY(k, v.V, `${fmt(v.V)} litres`);
    const x0 = 29, x1 = 38, tall = 16, up = (n: number) => (Math.min(n, 104) / 100) * 15;
    const t = s.t ?? 0, now = s.known ? v.Q * t : 0;
    tank(k, x0, x1, 0, up(now), tall);
    k.line([[x0, up(v.V), -4.5], [x1, up(v.V), -4.5]], k.pal.pen, 5);
    k.rod([26, 18, 0], [31, 18, 0], 0.5, k.pal.soft);
    k.rod([31, 18, 0], [31, 17, 0], 0.5, k.pal.soft);
    if (s.t !== null && s.known && t < v.t) k.rod([31, 17, 0], [31, up(now), 0], 0.1 + Math.sqrt(v.Q) * 0.09, k.pal.water);
    if (now > 101) k.disc([33.5, 0.05, 0], 5 + (now - 100) * 0.03, k.pal.water, { opacity: 0.5 });
    if (s.known) level.drop(k, s.t ?? v.t, v.Q * (s.t ?? v.t));
  },
};

// ---------------------------------------------------------------- pressure

const SEA = 42;
const depthAt = (v: Vals, u: number) => { const q = Math.min(1, u / 0.7); return v.h * q * q * (3 - 2 * q); };
const press = (v: Vals) => v.ρ * v.g * v.h;
const pressure: Level = {
  id: 'pressure', title: 'Under pressure', branch: 'flow', stars: 2, after: 'tank', world: 'desk', curveColour: 'y', close: 0.8,
  free: ['h'],
  vars: { h: V('h', 'depth', 'm', 'y', 0, 40), ρ: V('ρ', 'density (rho)', 'tonnes per m³', 'none', 0.5, 2), g: V('g', 'gravity', 'm/s²', 'none', 1, 15) },
  mission: (v) => `The treasure lies where the pressure is ${fmt(v.P)} kPa. Dive to exactly that depth. Any deeper and the hull cracks.`,
  dragTip: 'Drag the end of the dive up or down.',
  lines: [L('P', 'pressure of the water', 'kPa', 'y', 'P = ρ * g * h', (v) => ({ n: v.P, tol: 8 }))],
  reading: 'ρ is a Greek r, said "rho". It is how heavy each cubic metre is: 1 for fresh water, and more for salty water.',
  handle: { at: (v) => [34, SEA - v.h, 0], set: (p) => ({ h: SEA - p[1] }) },
  explore: { given: { ρ: 1, g: 10, P: 300 }, answer: { h: 30 }, start: { h: 10 } },
  pool: puzzles([{ ρ: 1, g: 10, P: 250 }, { h: 25 }], [{ ρ: 1.2, g: 10, P: 360 }, { h: 30 }], [{ ρ: 0.8, g: 10, P: 160 }, { h: 20 }], [{ ρ: 1.5, g: 10, P: 420 }, { h: 28 }], [{ ρ: 1.1, g: 10, P: 374 }, { h: 34 }], [{ ρ: 1.2, g: 10, P: 216 }, { h: 18 }]),
  steps: ({ given: { ρ, g, P }, answer: { h } }) => [
    `Each metre down adds ρ × g = ${fmt(ρ)} × ${fmt(g)} = ${fmt(ρ * g)} kPa.`,
    `So ${fmt(P)} = ${fmt(ρ * g)} × h. To undo a times, divide.`,
    `${fmt(P)} ÷ ${fmt(ρ * g)} = ${fmt(h)}, so h = ${fmt(h)}`,
  ],
  pick: {
    ask: 'The deeper you go, the more water is pressing down on you. Which formula gives the pressure?',
    right: { why: 'It is the weight of the water stacked above you: how dense it is, how hard gravity pulls, and how much of it there is.' },
    wrong: [
      { math: ['P = {ρ * g|h}'], why: 'This makes the pressure drop as you go down. Divers\' ears would disagree.' },
      { math: ['P = ρ * h'], why: 'Without gravity, water has no weight, so it wouldn\'t press on you at all.' },
    ],
  },
  why: 'The shape of the sea doesn\'t matter, only the depth. A narrow pipe 30 m deep presses just as hard as an ocean.',
  T: () => 4,
  curve: (v) => span(80, (u) => [2 + 32 * u, SEA - depthAt(v, u), 0]),
  judge: (v) => check(press(v), v.P, 8, {
    ok: 'Right beside the treasure, and the hull is holding.',
    low: `The pressure there is only ${fmt(press(v))} kPa. The treasure is deeper.`,
    high: `${fmt(press(v))} kPa! The hull cracked. That was too deep.`,
  }),
  box: () => [[-4, 0, 6], [38, SEA + 4, -6]],
  view: [-0.25, 0.12, -1],
  tick: (v) => [34, SEA - v.h + 3, 0],
  draw(k, v, s) {
    k.box([17, SEA / 2, 0], [40, SEA, 10], k.pal.water, { opacity: 0.32 });
    for (let d = 0; d <= 40; d += 10) {
      k.line([[-3, SEA - d, -5], [-2, SEA - d, -5]], k.pal.y, 3);
      k.label(d ? `${d} m` : 'surface', [-4.6, SEA - d, -5], k.pal.y, 14, { light: true });
    }
    k.box([17, 0.6, 0], [40, 1.2, 10], '#d9c28c');
    const u = s.t === null ? 0 : s.t / 4;
    const h = s.known ? depthAt(v, u) : 0, x = 2 + 32 * (s.known ? u : 0), y = SEA - h;
    const now = v.ρ * v.g * h, cracked = s.t !== null && now > v.P + 8;
    k.rod([x - 1.8, y, 0], [x + 1.8, y, 0], 1, cracked ? k.pal.pen : k.pal.mark);
    k.ball([x + 1.9, y, 0], 0.98, cracked ? k.pal.pen : k.pal.mark);
    k.ball([x - 1.9, y, 0], 0.98, cracked ? k.pal.pen : k.pal.mark);
    k.rod([x, y + 0.9, 0], [x, y + 1.9, 0], 0.5, cracked ? k.pal.pen : k.pal.mark);
    k.disc([x + 1.2, y, -1.05], 0.4, k.pal.ink, { axis: [0, 0, -1] });
    if (cracked) for (let i = 0; i < 6; i++) k.ball([x - 1 + i * 0.5, y + 1.5 + ((s.t! * 5 + i * 1.3) % 5), 0], 0.2 + (i % 3) * 0.08, '#ffffff', { flat: true });
    if (s.t !== null && s.t >= 4 && Math.abs(press(v) - v.P) <= 8) {
      k.box([x + 0.5, y - 2, -2], [2.2, 1.2, 1.4], '#a8703a');
      k.box([x + 0.5, y - 1.2, -2], [2.2, 0.5, 1.4], k.pal.mark);
    }
    if (s.known) {
      k.label(`${fmt(now, 0)} kPa`, [x, y + 3, 0], k.pal.ink, 16);
      if (s.t === null) measure(k, [35.5, SEA, 0], [35.5, SEA - v.h, 0], 'h', k.pal.y, [0.45, 0, 0], [1.2, 0, 0]);
    }
  },
};

// ---------------------------------------------------------------- pipes you can see into

const AXIS = 6;
/** Area in cm² turned into a size on screen. */
const wide = (A: number) => Math.sqrt(Math.max(0, A)) * 0.9;
const narrow = (x: number, a: number, b: number) => { const q = Math.min(1, Math.max(0, (x - 13) / 6)); return a + (b - a) * q * q * (3 - 2 * q); };
/** A see-through pipe whose radius changes along the way. */
function pipe(k: Kit, r: (x: number) => number, to: number) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    k.line(span(50, (u): V3 => [to * u, AXIS + r(to * u) * Math.sin(a), r(to * u) * Math.cos(a)]), k.pal.ink, 1.8);
  }
  const top = span(50, (u): V3 => [to * u, AXIS + r(to * u), 0]);
  k.strip(top, top.map((p): V3 => [p[0], 2 * AXIS - p[1], 0]), k.pal.water, 0.4);
  for (const x of [0, 9, 23, to]) k.ring([x, AXIS, 0], [1, 0, 0], Math.max(0.1, r(x)), 0.1, k.pal.soft);
}

const squeeze: Level = {
  id: 'squeeze', title: 'Squeeze', branch: 'flow', stars: 2, after: 'pressure', world: 'desk', curveColour: 'x', close: 0.3,
  free: ['A2'],
  vars: { A2: V('A_2', 'area of the narrow part', 'cm²', 'x', 0.5, 30), A1: V('A_1', 'area of the wide part', 'cm²', 'none', 2, 30), v1: V('v_1', 'speed in the wide part', 'm/s', 'none', 0.5, 8) },
  mission: (v) => `Water enters at ${fmt(v.v1)} m/s through a pipe of ${fmt(v.A1)} cm². Squeeze the pipe so that it leaves at ${fmt(v.v2)} m/s.`,
  openMission: (v) => `Shape the pipe so that water leaves at ${fmt(v.v2)} m/s.`,
  dragTip: 'Drag the edge of the pipe in or out.',
  lines: [L('v_2', 'speed in the narrow part', 'm/s', 'x', 'v_2 = {A_1 * v_1|A_2}', (v) => ({ n: v.v2, tol: v.v2 * 0.06 }))],
  reading: 'The small 1 means the wide part and the small 2 means the narrow part. It is A₁v₁ = A₂v₂ turned round.',
  handle: { at: (v) => [27, AXIS + wide(v.A2), 0], set: (p) => ({ A2: (Math.max(0.1, p[1] - AXIS) / 0.9) ** 2 }) },
  explore: { given: { A1: 12, v1: 2, v2: 6 }, answer: { A2: 4 }, start: { A2: 9 } },
  pool: puzzles([{ A1: 10, v1: 3, v2: 15 }, { A2: 2 }], [{ A1: 20, v1: 2, v2: 8 }, { A2: 5 }], [{ A1: 16, v1: 3, v2: 8 }, { A2: 6 }], [{ A1: 24, v1: 1, v2: 8 }, { A2: 3 }], [{ A1: 9, v1: 4, v2: 12 }, { A2: 3 }], [{ A1: 21, v1: 2, v2: 6 }, { A2: 7 }]),
  steps: ({ given: { A1, v1, v2 }, answer: { A2 } }) => [
    `The same amount of water has to pass every point. In the wide part that's ${A1} × ${v1} = ${A1 * v1}.`,
    `So in the narrow part, A_2 × ${v2} must be ${A1 * v1} as well.`,
    `${A1 * v1} ÷ ${v2} = ${fmt(A2)}, so A_2 = ${fmt(A2)}`,
  ],
  pick: {
    ask: 'Put your thumb over the end of a hose and the water shoots out faster. Which formula fits?',
    right: { why: 'Water can\'t be squashed or left behind, so a smaller gap means a faster flow.' },
    wrong: [
      { math: ['v_2 = {A_2 * v_1|A_1}'], why: 'Upside down: here a smaller gap would slow the water down.' },
      { math: ['v_2 = v_1'], why: 'If the speed stayed the same, less water would come out than went in. Where would the rest go?' },
    ],
  },
  why: 'Rivers rush through narrow places for the same reason, and blood speeds up in a narrowed artery.',
  T: () => 4,
  curve: (v) => span(60, (u) => [32 * u, AXIS + narrow(32 * u, wide(v.A1), wide(v.A2)), 0]),
  judge(v) {
    const got = (v.A1 * v.v1) / v.A2;
    return check(got, v.v2, v.v2 * 0.06, {
      ok: `Out it comes at ${fmt(got, 1)} m/s.`,
      low: `It leaves at only ${fmt(got, 1)} m/s. Squeeze harder.`,
      high: `It leaves at ${fmt(got, 1)} m/s. That's squeezed too much.`,
    });
  },
  box: () => [[-3, 0, 5], [44, 13, -5]],
  view: [-0.2, 0.3, -1],
  tick: () => [40, 9, 0],
  draw(k, v, s) {
    const r1 = wide(v.A1), r2 = s.known ? wide(v.A2) : r1;
    const r = (x: number) => narrow(x, r1, r2);
    if (s.known) pipe(k, r, 32);
    else pipe(k, () => r1, 13);
    k.label(`in: ${fmt(v.v1)} m/s`, [3, AXIS + r1 + 1.4, 0], k.pal.x, 16);
    k.label(`out: ${fmt(v.v2)} m/s`, [38, 10.5, 0], k.pal.pen, 16);
    for (const x of [4, 28]) k.rod([x, 0, 0], [x, AXIS - (s.known || x < 9 ? r(x) : r1), 0], 0.18, k.pal.soft);
    if (!s.known) return;
    // Floating dots that keep pace with the water at each point, so they bunch up and spread out.
    const speed = (x: number) => (x < 32 ? (v.A1 * v.v1) / Math.max(0.3, (r(x) / 0.9) ** 2) : (v.A1 * v.v1) / v.A2);
    const t = s.t ?? 0, gap = 0.55;
    const places: number[] = [];
    let x = 0;
    for (let i = 0; i < 900 && x < 42; i++) { places.push(x); x += Math.min(1.5, speed(x) * 0.02 + 0.004); }
    const each = Math.max(1, Math.round(gap / 0.02 / 2)), slide = Math.floor((t * 50) % each);
    for (let i = slide, n = 0; i < places.length && n < 110; i += each, n++) {
      const px = places[i], rr = (px < 32 ? r(px) : r2) * 0.62, a = n * 2.4;
      k.ball([px, AXIS + rr * Math.sin(a), rr * Math.cos(a)], 0.16, k.pal.x, { flat: true });
    }
    measure(k, [5, AXIS - r1, -r1 - 0.5], [5, AXIS + r1, -r1 - 0.5], 'A_1', k.pal.x, [0.4, 0, 0], [1.4, 0, 0]);
    measure(k, [27, AXIS - r2, -r2 - 0.5], [27, AXIS + r2, -r2 - 0.5], 'A_2', k.pal.x, [0.4, 0, 0], [1.4, 0, 0]);
  },
};

// ---------------------------------------------------------------- fountain

const DROP = 5; // the hole is this far up, so the water always falls for one second
const jet = (v: Vals) => Math.sqrt(2 * v.g * v.h);
/** Time to fall from the hole to the ground. */
export const fallTime = (H: number, g: number) => Math.sqrt((2 * H) / g);
export function drawJet(k: Kit, speed: number, H: number, g: number, t: number | null, depth: number, wideTank = 7) {
  const T = fallTime(H, g);
  k.box([-wideTank / 2, H / 2 - 0.15, 0], [wideTank + 0.6, H - 0.3, wideTank + 0.6], k.pal.face);
  tank(k, -wideTank, 0, 0, depth, 23, H);
  if (t === null) return;
  for (let i = 0; i < 26; i++) {
    const u = (t * 1.3 + i / 26) % 1, s = u * T;
    if (t < s) continue;
    k.ball([speed * s, H + 0.2 - 0.5 * g * s * s, 0], 0.32, k.pal.water);
  }
}
const fountain: Level = {
  id: 'fountain', title: 'Fountain', branch: 'flow', stars: 3, after: 'squeeze', world: 'desk', curveColour: 'y', close: 0.7,
  free: ['h'],
  vars: { h: V('h', 'depth of the water', 'm', 'y', 0.5, 22), g: V('g', 'gravity', 'm/s²', 'none', 5, 15) },
  mission: (v) => `Water squirts out of a hole at the bottom of the tank. How deep must the water be for it to come out at ${fmt(v.v)} m/s and reach the bucket?`,
  dragTip: 'Drag the top of the water up or down.',
  lines: [L('v', 'speed of the jet', 'm/s', 'x', 'v = sqrt(2 * g * h)', (v) => ({ n: v.v, tol: 0.8 }))],
  reading: 'Do everything under the root first, then take the square root.',
  handle: { at: (v) => [-3.5, DROP + v.h, 0], set: (p) => ({ h: p[1] - DROP }) },
  explore: { given: { g: 10, v: 10 }, answer: { h: 5 }, start: { h: 14 } },
  pool: puzzles([{ g: 10, v: 20 }, { h: 20 }], [{ g: 10, v: 14 }, { h: 9.8 }], [{ g: 10, v: 12 }, { h: 7.2 }], [{ g: 10, v: 18 }, { h: 16.2 }], [{ g: 10, v: 8 }, { h: 3.2 }], [{ g: 10, v: 19 }, { h: 18.1 }]),
  steps: ({ given: { g, v }, answer: { h } }) => [
    `Square both sides to lose the root: ${v}² = ${v * v}.`,
    `So ${v * v} = 2 × ${g} × h = ${2 * g} × h. To undo a times, divide.`,
    `${v * v} ÷ ${2 * g} = ${fmt(h, 1)}, so h = ${fmt(h, 1)}`,
  ],
  pick: {
    ask: 'Deeper water pushes harder, so the jet comes out faster. Which formula gives its speed?',
    right: { why: 'It is exactly the speed you would have after falling from the top of the water. Because of the root, water 4 times as deep only comes out twice as fast.' },
    wrong: [
      { math: ['v = 2 * g * h'], why: 'The root is missing. This is the speed squared, so the jet would be ridiculously fast.' },
      { math: ['v = g * h'], why: 'That mixes up two formulas. Speed after falling is g × time, not g × height.' },
    ],
  },
  why: 'A drop at the top has height, and a drop at the hole has speed. One turns into the other, just like a ball falling.',
  T: () => 3,
  curve: (v) => { const T = fallTime(DROP, v.g); return span(60, (u) => [jet(v) * T * u, DROP + 0.2 - 0.5 * v.g * (T * u) ** 2, 0]); },
  judge: (v) => check(jet(v), v.v, 0.8, {
    ok: 'Straight into the bucket.',
    low: `The jet comes out at only ${fmt(jet(v), 1)} m/s and falls short.`,
    high: `The jet comes out at ${fmt(jet(v), 1)} m/s and shoots over the bucket.`,
  }),
  box: () => [[-9, 0, 5], [25, 28, -5]],
  view: [-0.25, 0.2, -1],
  tick: (v) => [v.v + 3, 3, 0],
  draw(k, v, s) {
    floorScale(k, 25, -4);
    drawJet(k, jet(v), DROP, v.g, s.known ? s.t : null, s.known ? v.h : 0);
    // The bucket stands where a jet of the right speed comes down.
    const x = v.v * fallTime(DROP, v.g);
    k.rod([x, 0, 0], [x, 0.3, 0], 0.8, k.pal.pen);
    k.ring([x, 1.6, 0], [0, 1, 0], 0.95, 0.12, k.pal.pen);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.line([[x + 0.8 * Math.cos(a), 0.2, 0.8 * Math.sin(a)], [x + 0.95 * Math.cos(a), 1.6, 0.95 * Math.sin(a)]], k.pal.pen, 3); }
    k.label(`${fmt(v.v)} m/s lands here`, [x, 0, -4], k.pal.pen, 15);
    if (s.known) measure(k, [-7.8, DROP, -3.5], [-7.8, DROP + v.h, -3.5], 'h', k.pal.y, [0.45, 0, 0], [-1.2, 0, 0]);
  },
};

// ---------------------------------------------------------------- wing

const push = (v: Vals) => 0.5 * v.ρ * (v.v2 ** 2 - v.v1 ** 2);
const HOVER = 9;
const rise = (v: Vals) => Math.max(-7, Math.min(9, ((push(v) * v.A - v.L) / Math.max(20, v.L)) * 16));
const wing: Level = {
  id: 'wing', title: 'Wing lift', branch: 'flow', stars: 4, after: 'fountain', world: 'desk', curveColour: 'y', close: 0.7,
  free: ['v2'],
  vars: {
    v2: V('v_2', 'air speed over the top', 'm/s', 'x', 5, 35), v1: V('v_1', 'air speed underneath', 'm/s', 'none', 2, 25),
    ρ: V('ρ', 'density of the air', 'kg per m³', 'none', 0.4, 2), A: V('A', 'area of the wing', 'm²', 'none', 0.1, 1.5),
  },
  mission: (v) => `This glider weighs ${fmt(v.L)} newtons. Shape the wing so the air over the top goes fast enough to hold it level.`,
  dragTip: 'Drag the end of the flight path. Level is what you want.',
  lines: [
    L('ΔP', 'pressure difference', 'Pa', 'none', 'ΔP = {1|2} * ρ * (v_2^2 - v_1^2)'),
    L('L', 'lift', 'N', 'y', 'L = ΔP * A', (v) => ({ n: v.L, tol: v.L * 0.06 })),
  ],
  reading: 'Δ is a Greek D, said "delta", and it means "difference in". So ΔP counts as one letter: how much lower the pressure is on top.',
  handle: {
    at: (v) => [38, HOVER + rise(v), 0],
    set: (p, v) => { const lift = v.L + ((p[1] - HOVER) / 16) * Math.max(20, v.L); return { v2: Math.sqrt(Math.max(0, (2 * lift) / (v.ρ * v.A)) + v.v1 ** 2) }; },
  },
  explore: { given: { ρ: 1.2, v1: 10, A: 0.5, L: 90 }, answer: { v2: 20 }, start: { v2: 14 } },
  pool: puzzles([{ ρ: 1.2, v1: 8, A: 0.4, L: 54 }, { v2: 17 }], [{ ρ: 1.2, v1: 12, A: 0.5, L: 76.8 }, { v2: 20 }], [{ ρ: 1.2, v1: 15, A: 0.5, L: 120 }, { v2: 25 }], [{ ρ: 1.2, v1: 5, A: 0.9, L: 77.8 }, { v2: 13 }], [{ ρ: 1.2, v1: 16, A: 0.5, L: 194.4 }, { v2: 30 }], [{ ρ: 1.2, v1: 9, A: 0.8, L: 69.1 }, { v2: 15 }]),
  steps: ({ given: { ρ, v1, A, L: lift }, answer: { v2 } }) => {
    const dp = lift / A, sq = (2 * dp) / ρ;
    return [
      `Start from the lift: the pressure difference must be ${fmt(lift)} ÷ ${fmt(A)} = ${fmt(dp)}.`,
      `Undo the ½ and the ρ: ${fmt(dp)} × 2 ÷ ${fmt(ρ)} = ${fmt(sq)}. That's v_2² \u2212 v_1², and v_1² is ${v1 * v1}.`,
      `So v_2² = ${fmt(sq)} + ${v1 * v1} = ${fmt(sq + v1 * v1)}, and its square root is ${fmt(v2, 1)}`,
    ];
  },
  pick: {
    ask: 'Where air moves faster, its pressure is lower. Which steps give the lift on the wing?',
    right: { why: 'The speeds are squared, and the difference between them is what counts. Then every bit of wing area feels that push.' },
    wrong: [
      { math: ['ΔP = {1|2} * ρ * (v_2 - v_1)^2', 'L = ΔP * A'], why: 'Squaring the difference isn\'t the same as the difference of the squares. Try 5 and 3: 2² is 4, but 25 − 9 is 16.' },
      { math: ['ΔP = {1|2} * ρ * (v_2^2 - v_1^2)', 'L = {ΔP|A}'], why: 'Dividing by the area says a bigger wing lifts less. Then planes would have tiny wings.' },
    ],
  },
  why: 'This is Bernoulli\'s rule. Real wings also push air downwards, and both ways of looking at it give the same lift.',
  T: () => 4,
  curve: (v) => span(60, (u) => [2 + 36 * u, HOVER + rise(v) * u * u, 0]),
  judge(v) {
    const lift = push(v) * v.A;
    return check(lift, v.L, v.L * 0.06, {
      ok: 'Level flight. The lift exactly balances the weight.',
      low: `The lift is only ${fmt(lift, 0)} N, so the glider sinks.`,
      high: `The lift is ${fmt(lift, 0)} N, so the glider climbs too steeply.`,
    });
  },
  box: () => [[-3, 0, 7], [42, 20, -7]],
  view: [-0.25, 0.28, -1],
  tick: () => [40, 12, 0],
  draw(k, v, s) {
    floorScale(k, 40, -7);
    k.line([[0, HOVER, 0], [40, HOVER, 0]], k.pal.pen, 2, { dash: true });
    k.label('level', [41.5, HOVER, 0], k.pal.pen, 15, { left: true });
    const u = s.t === null ? 0 : s.t / 4, r = s.known ? rise(v) : 0;
    const at: V3 = [2 + 36 * u, HOVER + r * u * u, 0], slope = Math.atan((2 * r * u) / 36);
    const turn: V3 = [0, 0, slope];
    k.rod(add(at, [-2.5, 0, 0]), add(at, [2.6, 5 * Math.tan(slope), 0]), 0.35, k.pal.mark);
    k.box(add(at, [0.4, 0.35, 0]), [1.7, 0.18, 11], k.pal.face, { turn });
    k.box(add(at, [-2.4, 0.7, 0]), [0.8, 1.3, 0.12], k.pal.pen, { turn });
    k.box(add(at, [-2.4, 0.25, 0]), [0.8, 0.12, 3], k.pal.face, { turn });
    if (!s.known) return;
    // Air streaming past: quicker streaks on top.
    for (const [side, speed, c, name] of [[1, v.v2, k.pal.x, 'v_2'], [-1, v.v1, k.pal.soft, 'v_1']] as const) {
      const y = at[1] + side * 1.6, len = speed * 0.22;
      k.line([[at[0] + 3.5, y, -5.6], [at[0] + 3.5 - len, y, -5.6]], c, 4);
      k.cone([at[0] + 3.5 - len, y, -5.6], [-1, 0, 0], 0.28, 0.8, c);
      k.label(name, [at[0] + 4.8, y, -5.6], c, 21, { maths: true });
    }
    const lift = push(v) * v.A, k1 = 4.5 / Math.max(20, v.L);
    const tall = Math.max(-5, Math.min(9, lift * k1));
    k.line([add(at, [0, 0.4, 0]), add(at, [0, 0.4 + tall, 0])], k.pal.y, 4.5);
    k.cone(add(at, [0, 0.4 + tall, 0]), [0, Math.sign(tall) || 1, 0], 0.35, 0.9, k.pal.y);
    k.label('L', add(at, [1, 0.4 + tall, 0]), k.pal.y, 21, { maths: true });
    k.line([add(at, [0, -0.4, 0]), add(at, [0, -4.9, 0])], k.pal.pen, 4.5);
    k.cone(add(at, [0, -4.9, 0]), [0, -1, 0], 0.35, 0.9, k.pal.pen);
    k.label('weight', add(at, [1.9, -4.7, 0]), k.pal.pen, 14);
  },
};

// ---------------------------------------------------------------- thin pipes

const steep = new Graph({ x: [0, 5], y: [0, 100], xs: 'r', ys: 'Q', xl: 'radius in mm', yl: 'ml each second', w: 24, h: 16 });
const ooze = (v: Vals, r = v.r) => (Math.PI * r ** 4 * v.dP) / (8 * v.μ * v.L);
const thin: Level = {
  id: 'pipes', title: 'Thin pipes', branch: 'flow', stars: 4, after: 'wing', world: 'desk', curveColour: 'y', close: 0.6,
  free: ['r'],
  vars: {
    r: V('r', 'radius of the pipe', 'mm', 'x', 0.5, 5), dP: V('ΔP', 'pressure difference', 'kPa', 'none', 0.5, 10),
    L: V('L', 'length of the pipe', 'm', 'none', 0.5, 5), μ: V('μ', 'thickness of the liquid (mu)', 'mPa·s', 'none', 0.5, 10),
  },
  mission: (v) => `Push ${v.μ > 1 ? `syrup ${fmt(v.μ)} times as thick as water` : 'water'} through a ${fmt(v.L)} m pipe. How wide must it be to let through ${fmt(v.Q)} ml each second?`,
  openMission: (v) => `Make a pipe that lets through ${fmt(v.Q)} ml each second.`,
  dragTip: 'Drag the end of the curve. Watch how steep it gets.',
  lines: [L('Q', 'flow', 'ml per s', 'y', 'Q = {π * r^4 * ΔP|8 * μ * L}', (v) => ({ n: v.Q, tol: v.Q * 0.1 }))],
  reading: 'r⁴ is r × r × r × r. μ is a Greek m, said "mew", and it says how thick and sticky the liquid is. Water is 1.',
  handle: { at: (v) => steep.at(v.r, ooze(v)), set: (p) => ({ r: steep.back(p)[0] }) },
  explore: { given: { dP: 1, L: 1, μ: 1, Q: 31.8 }, answer: { r: 3 }, start: { r: 1.5 } },
  pool: puzzles([{ dP: 5, L: 2, μ: 1, Q: 15.7 }, { r: 2 }], [{ dP: 2, L: 2, μ: 2, Q: 50.3 }, { r: 4 }], [{ dP: 6, L: 3, μ: 1, Q: 63.6 }, { r: 3 }], [{ dP: 4, L: 2, μ: 1, Q: 30.7 }, { r: 2.5 }], [{ dP: 9, L: 3, μ: 5, Q: 60.3 }, { r: 4 }], [{ dP: 8, L: 2, μ: 2, Q: 63.6 }, { r: 3 }]),
  steps: ({ given: { dP, L: len, μ, Q }, answer: { r } }) => {
    const four = (Q * 8 * μ * len) / (Math.PI * dP);
    return [
      `Turn the formula round to get r⁴ on its own: r⁴ = Q × 8 × μ × L ÷ (π × ΔP).`,
      `That's ${fmt(Q)} × 8 × ${fmt(μ)} × ${fmt(len)} ÷ (3.142 × ${fmt(dP)}) = ${fmt(four, 1)}.`,
      `To undo a fourth power, take the square root twice: √${fmt(four, 1)} = ${fmt(Math.sqrt(four), 2)}, and √${fmt(Math.sqrt(four), 2)} = ${fmt(r, 1)}. So r = ${fmt(r, 1)}`,
    ];
  },
  pick: {
    ask: 'Liquid drags on the walls of a pipe, so thin pipes are much worse than you\'d expect. Which formula fits?',
    right: { why: 'The fourth power is real. Halve the width and only a sixteenth gets through.' },
    wrong: [
      { math: ['Q = {π * r^2 * ΔP|8 * μ * L}'], why: 'r² counts the size of the hole, but not the drag from the walls. Thin pipes are worse than that.' },
      { math: ['Q = {π * r^4 * ΔP * L|8 * μ}'], why: 'With L on top, a longer pipe would let more through. More wall means more drag, so it lets less through.' },
    ],
  },
  why: 'This is why a slightly blocked artery is so serious. Lose a fifth of the width and you lose more than half the flow.',
  T: () => 3,
  curve: (v) => steep.plot((r) => ooze(v, r), 0, v.r),
  judge: (v) => check(ooze(v), v.Q, v.Q * 0.1, {
    ok: `${fmt(ooze(v), 1)} ml each second. That'll do nicely.`,
    low: `Only ${fmt(ooze(v), 1)} ml gets through each second. It needs to be wider.`,
    high: `${fmt(ooze(v), 1)} ml gets through each second. That's too wide.`,
  }, (n) => steep.at(v.r, n)),
  box: () => [[-3.5, 0, 2], [44, 21, -6]],
  tick: () => [41, 14, 0],
  draw(k, v, s) {
    steep.draw(k);
    steep.goalY(k, v.Q, `${fmt(v.Q)} ml`);
    const r = s.known ? v.r * 0.42 : 0.3, y = 14;
    k.box([28.5, y + 1, 0], [4, 5, 4], k.pal.water, { opacity: 0.55 });
    if (s.known) k.rod([30.5, y, 0], [38, y, 0], r, k.pal.water, { opacity: 0.6 });
    const t = s.t ?? 0, got = s.known ? Math.min(9, (ooze(v) * t) / 3 / v.Q * 6) : 0;
    tank(k, 36, 42, 0, got, 9.5);
    k.line([[36, 6, -3], [42, 6, -3]], k.pal.pen, 5);
    if (s.t !== null && s.known) k.rod([38, y, 0], [38, got, 0], r * 0.6, k.pal.water);
    if (s.known) { steep.drop(k, v.r, ooze(v)); k.label('r', [34, y + r + 1, 0], k.pal.x, 21, { maths: true }); }
  },
};

export const FLOW = [fill, pressure, squeeze, fountain, wing, thin];
