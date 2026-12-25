import { L, V, dice, fmt, metres, puzzles, span, type Level, type V3, type Vals } from '../core';
import { BALL, add, airTime, arrow, flag, flight, flightCurve, floorScale, judgeLanding, measure, paper, peak, rocket, seconds, target } from '../scenes';
import { drawJet, fallTime } from './flow';
import { drawThrow } from './motion';

// ---------------------------------------------------------------- fountain throw

const jetSpeed = (v: Vals) => Math.sqrt(2 * v.g * v.h);
const reach = (v: Vals) => jetSpeed(v) * fallTime(v.H, v.g);
const fountainThrow: Level = {
  id: 'jet', title: 'Fountain throw', branch: 'boss', stars: 3, after: 'wall', also: ['fountain'], world: 'desk', curveColour: 'y', close: 0.8,
  free: ['h'],
  vars: { h: V('h', 'depth of the water', 'm', 'y', 0.5, 20), H: V('H', 'height of the hole', 'm', 'none', 2, 12), g: V('g', 'gravity', 'm/s²', 'none', 1, 20) },
  mission: (v) => `The hole in the tank is ${fmt(v.H)} m up${v.g === 10 ? '' : `, and gravity here is ${fmt(v.g)}`}. How deep must the water be for the jet to land in the circle, ${fmt(v.d)} m away?`,
  openMission: (v) => `Make the jet land in the circle, ${fmt(v.d)} m away.`,
  dragTip: 'Drag the top of the water up or down.',
  lines: [
    L('v', 'speed of the jet', 'm/s', 'x', 'v = sqrt(2 * g * h)'), L('t', 'time to fall', 's', 'none', 't = sqrt({2 * H|g})'),
    L('d', 'distance', 'm', 'x', 'd = v * t', (v) => ({ n: v.d, tol: 1 })),
  ],
  reading: 'Small h is the depth of the water, and big H is how high the hole is. Work backwards from the last line to the first.',
  handle: { at: (v) => [-3.5, v.H + v.h, 0], set: (p, v) => ({ h: p[1] - v.H }) },
  explore: { given: { H: 5, g: 10, d: 10 }, answer: { h: 5 }, start: { h: 2 } },
  pool: puzzles([{ H: 8, g: 10, d: 16 }, { h: 8 }], [{ H: 4, g: 10, d: 16 }, { h: 16 }], [{ H: 10, g: 10, d: 20 }, { h: 10 }], [{ H: 7.2, g: 10, d: 12 }, { h: 5 }], [{ H: 9, g: 1.6, d: 12 }, { h: 4 }], [{ H: 6, g: 10, d: 18 }, { h: 13.5 }]),
  steps: ({ given: { H, g, d }, answer: { h } }) => {
    const t = fallTime(H, g), v = d / t;
    return [
      `The fall only depends on the hole: t = √(2 × ${fmt(H)} ÷ ${fmt(g)}) = ${fmt(t, 3)} seconds.`,
      `The jet must cover ${fmt(d)} m in that time, so v = ${fmt(d)} ÷ ${fmt(t, 3)} = ${fmt(v)} m/s.`,
      `Undo the first line: square v to get ${fmt(v * v, 1)}, then divide by 2 × ${fmt(g)}. So h = ${fmt(h, 1)}`,
    ];
  },
  pick: {
    ask: 'The water\'s depth sets the speed, and then the jet falls like a ball rolled off a table. Which steps are right?',
    right: { why: 'Depth gives speed, height gives time, and speed × time gives distance. Three formulas you already know.' },
    wrong: [
      { math: ['v = sqrt(2 * g * h)', 't = {2 * H|g}', 'd = v * t'], why: 'The fall needs a root too. H = ½gt², so t² is 2H ÷ g, and t is its square root.' },
      { math: ['v = g * h', 't = sqrt({2 * H|g})', 'd = v * t'], why: 'The speed is wrong. It comes from v² = 2gh, so there has to be a root.' },
    ],
  },
  why: 'Put the three lines together and gravity cancels: d = 2√(hH). The jet lands in the same place on the Moon, just more slowly.',
  T: () => 3,
  curve: (v) => { const T = fallTime(v.H, v.g); return span(60, (u) => [jetSpeed(v) * T * u, v.H + 0.2 - 0.5 * v.g * (T * u) ** 2, 0]); },
  judge: (v) => judgeLanding(reach(v), v.d),
  box: (v) => [[-9, 0, 5], [Math.max(22, v.d + 4), v.H + 24, -5]],
  view: [-0.25, 0.2, -1],
  tick: (v) => [v.d + 4, 2, 0],
  draw(k, v, s) {
    floorScale(k, 25, -4);
    drawJet(k, jetSpeed(v), v.H, v.g, s.known ? s.t : null, s.known ? v.h : 0);
    target(k, [v.d, 0, 0], `${fmt(v.d)} m`);
    measure(k, [1.2, 0, 1.5], [1.2, v.H, 1.5], 'H', k.pal.y, [0.45, 0, 0], [1.2, 0, 0]);
    if (s.known) measure(k, [-7.8, v.H, -3.5], [-7.8, v.H + v.h, -3.5], 'h', k.pal.y, [0.45, 0, 0], [-1.2, 0, 0]);
  },
};

// ---------------------------------------------------------------- railgun

const volts = (v: Vals, t = v.t) => v.V0 * (1 - Math.exp(-t / (v.R * v.C)));
/** Fired at 45°, so both parts of the speed are the same. */
const shot = (v: Vals): Vals => { const part = v.b * volts(v) * Math.SQRT1_2; return { ...v, vx: part, vy: part }; };
const railgun: Level = {
  id: 'railgun', title: 'Railgun', branch: 'boss', stars: 4, after: 'jet', also: ['charge'], world: 'desk', curveColour: 'y', close: 0.8,
  free: ['t'],
  vars: {
    t: V('t', 'time spent charging', 's', 'x', 0.5, 12, { step: 0.05 }), R: V('R', 'resistance', 'thousand ohms', 'none', 1, 20), C: V('C', 'size of the store', 'mF', 'none', 0.1, 2),
    V0: V('V_0', 'battery', 'volts', 'none', 5, 24), b: V('b', 'speed for each volt', 'm/s', 'none', 0.5, 2), g: V('g', 'gravity', 'm/s²', 'none', 1.6, 15),
  },
  mission: (v) => `The launcher is set at 45° and charges from a ${fmt(v.V0)} volt battery. How long should you charge it to hit the circle, ${fmt(v.d)} m away${v.g === 10 ? '' : `, where gravity is ${fmt(v.g)}`}?`,
  openMission: (v) => `Charge the launcher, then let go at the right moment to hit the circle ${fmt(v.d)} m away.`,
  dragTip: 'Drag the round handle where the ball lands.',
  lines: [
    L('V', 'voltage in the store', 'volts', 'none', 'V = V_0 * (1 - e^(-{t|R * C}))'), L('v', 'launch speed', 'm/s', 'none', 'v = b * V'),
    L('d', 'distance', 'm', 'x', 'd = {v^2|g}', (v) => ({ n: v.d, tol: 1 })),
  ],
  reading: 'Big V is voltage and small v is speed. At 45° the distance formula shrinks to v² ÷ g.',
  handle: { at: (v) => [(v.b * volts(v)) ** 2 / v.g, BALL, 0], set: (p, v) => ({ t: -v.R * v.C * Math.log(1 - Math.min(0.999, Math.sqrt(Math.max(0.05, p[0]) * v.g) / v.b / v.V0)) }) },
  explore: { given: { R: 8, C: 0.5, V0: 20, b: 1.2, g: 10, d: 23 }, answer: { t: 4 }, start: { t: 1.2 } },
  pool: puzzles(
    [{ R: 5, C: 1, V0: 24, b: 1, g: 10, d: 11.7 }, { t: 3 }], [{ R: 6, C: 0.5, V0: 20, b: 1.2, g: 10, d: 18.4 }, { t: 2.5 }], [{ R: 12, C: 0.5, V0: 24, b: 1.2, g: 10, d: 26.5 }, { t: 5 }],
    [{ R: 4, C: 0.8, V0: 12, b: 0.8, g: 1.6, d: 25.5 }, { t: 3.5 }], [{ R: 10, C: 0.5, V0: 12, b: 1, g: 3.7, d: 11.8 }, { t: 4 }], [{ R: 5, C: 0.8, V0: 22, b: 1, g: 10, d: 24.7 }, { t: 5 }],
  ),
  steps: ({ given: { R, C, V0, b, g, d }, answer: { t } }) => {
    const v = Math.sqrt(d * g), V1 = v / b, left = 1 - V1 / V0;
    return [
      `Work backwards. v² = ${fmt(d)} × ${fmt(g)} = ${fmt(d * g)}, so v = ${fmt(v)} m/s.`,
      `Each volt gives ${fmt(b)} m/s, so V = ${fmt(v)} ÷ ${fmt(b)} = ${fmt(V1)} volts.`,
      `That's ${fmt(V1 / V0, 3)} of the battery's ${V0}, so ${fmt(left, 3)} is still missing. ln(${fmt(left, 3)}) = ${fmt(Math.log(left), 3)}.`,
      `t = ${fmt(-Math.log(left), 3)} × R × C = ${fmt(-Math.log(left), 3)} × ${fmt(R)} × ${fmt(C)}, so t = ${fmt(t)}`,
    ];
  },
  pick: {
    ask: 'Charging gives voltage, voltage gives speed, and speed gives distance. Which chain is right?',
    right: { why: 'The store fills quickly and then slows down, and twice the speed goes four times as far.' },
    wrong: [
      { math: ['V = V_0 * e^(-{t|R * C})', 'v = b * V', 'd = {v^2|g}'], why: 'That\'s a store being emptied. The longer you waited, the weaker the shot would be.' },
      { math: ['V = V_0 * (1 - e^(-{t|R * C}))', 'v = b * V', 'd = {v|g}'], why: 'v ÷ g is a time, not a distance. The speed has to be squared.' },
    ],
  },
  why: 'Long chains look scary, but you only ever undo one link at a time. That\'s how real engineering sums are done.',
  T: (v) => airTime(shot(v)),
  curve: (v) => flightCurve(shot(v)),
  judge: (v) => judgeLanding((v.b * volts(v)) ** 2 / v.g, v.d),
  box: (v) => [[-12, -1, 3], [v.d * 1.3 + 3, Math.max(14, v.d * 0.4), -3]],
  tick: (v) => [v.d + 4.5, 1, 0],
  draw(k, v, s) {
    const wide = Math.ceil((v.d * 1.3) / 5) * 5;
    k.page(-12, 0, wide + 5, 20, 4);
    floorScale(k, wide);
    target(k, [v.d, 0, 0], `${fmt(v.d)} m`);
    // Two rails at 45°, and the store of charge that feeds them.
    for (const z of [-0.7, 0.7]) k.rod([-3.6, 0.2, z], [0.8, 3.7, z], 0.17, k.pal.x);
    for (const d of [0, 1.3, 2.6]) k.rod([-3 + d, 0.7 + d * 0.8, -0.7], [-3 + d, 0.7 + d * 0.8, 0.7], 0.12, k.pal.soft);
    const full = s.known ? volts(v) / v.V0 : 0;
    k.box([-7.5, 5.2, 1], [3, 10.4, 2], k.pal.face, { opacity: 0.35 });
    if (full > 0.01) k.box([-7.5, 0.2 + full * 5, 0.9], [2.6, full * 10, 1.6], k.pal.mark);
    k.line([[-6, 1, 0], [-4.6, 0.4, 0], [-3.6, 0.4, 0]], k.pal.ink, 4);
    k.label(s.known ? `${fmt(volts(v), 1)} V` : `${fmt(v.V0)} V battery`, [-7.5, 11.6, 0.9], k.pal.ink, 16);
    paper(k, s.t === null ? [-2.6, 1.9, 0] : flight(shot(v), s.t));
    if (!s.known) return;
    seconds(k, (t) => flight(shot(v), t), airTime(shot(v)));
    measure(k, [0, 0.08, -2], [(v.b * volts(v)) ** 2 / v.g, 0.08, -2], 'd', k.pal.x);
  },
};

// ---------------------------------------------------------------- windy throws

const mean = (v: Vals) => v.vx * airTime(v) + v.w;
const wobble = (v: Vals) => v.s * airTime(v);
/** The path in the average wind, which pushes harder and harder on the way. `extra` is this throw's own gust. */
const blown = (v: Vals, t: number, extra = 0): V3 => { const p = flight(v, t), u = t / airTime(v); return [p[0] + (v.w + extra) * u * u, p[1], extra ? 0.25 * extra * Math.sin(extra * 9) * u : 0]; };
const gusts = (() => { const roll = dice(12); return Array.from({ length: 40 }, () => Math.sqrt(-2 * Math.log(1 - roll() * 0.985)) * Math.cos(2 * Math.PI * roll())); })();
const windy: Level = {
  id: 'windy', title: 'Windy throws', branch: 'boss', stars: 4, after: 'railgun', also: ['spread'], world: 'desk', curveColour: 'y', many: true,
  free: ['vy', 'vx'],
  vars: {
    vy: V('v_y', 'up speed', 'm/s', 'y', 1, 25), vx: V('v_x', 'sideways speed', 'm/s', 'x', 0, 30), g: V('g', 'gravity', 'm/s²', 'none', 5, 15),
    w: V('w', 'average push from the wind', 'm', 'x', -8, 8), s: V('s', 'spread for each second', 'm', 'none', 0.2, 3),
  },
  mission: (v) => `The wind moves each throw by about ${fmt(Math.abs(v.w))} m ${v.w < 0 ? 'back' : 'on'}, but it gusts. Aim so the average lands ${fmt(v.d)} m away, and keep the spread within ${fmt(v.S)} m.`,
  openMission: (v) => `Make 40 throws land around ${fmt(v.d)} m on average, with a spread of ${fmt(v.S)} m or less.`,
  dragTip: 'Drag the top of the throw. High throws spend longer in the wind.',
  lines: [
    L('t', 'time in the air', 's', 'none', 't = {2 * v_y|g}'), L('m', 'average landing place', 'm', 'x', 'm = v_x * t + w', (v) => ({ n: v.d, tol: 1 })),
    L('σ', 'spread', 'm', 'none', 'σ = s * t', (v) => ({ n: v.S + 1e-9, under: true })),
  ],
  reading: 'σ is "sigma", the spread, just as on the peg board. About two thirds of the throws land within one σ of the average.',
  handle: {
    at: (v) => [(v.vx * airTime(v)) / 2 + v.w / 4, peak(v) + BALL, 0],
    set: (p, v) => { const vy = Math.max(1, Math.sqrt(2 * v.g * Math.max(0.05, p[1] - BALL))); return { vy, vx: ((p[0] - v.w / 4) * v.g) / vy }; },
  },
  explore: { given: { g: 10, w: 4, s: 1, d: 24, S: 2 }, answer: { vy: 10, vx: 10 }, start: { vy: 18, vx: 3 } },
  pool: puzzles(
    [{ g: 10, w: -3, s: 0.5, d: 21, S: 1.5 }, { vy: 15, vx: 8 }], [{ g: 10, w: 5, s: 1.5, d: 20, S: 1.8 }, { vy: 6, vx: 12.5 }], [{ g: 10, w: -4, s: 1, d: 26, S: 2 }, { vy: 10, vx: 15 }],
    [{ g: 10, w: 6, s: 0.5, d: 30, S: 1 }, { vy: 10, vx: 12 }], [{ g: 10, w: -2, s: 2, d: 16, S: 2.4 }, { vy: 6, vx: 15 }], [{ g: 10, w: 3, s: 0.8, d: 27, S: 1.6 }, { vy: 10, vx: 12 }],
  ),
  steps: ({ given: { g, w, s, d, S }, answer: { vy, vx } }) => {
    const t = (2 * vy) / g, back = d - w;
    return [
      `Start with the spread, because it limits the time: ${fmt(s)} × t can be at most ${fmt(S)}, so t can be at most ${fmt(S / s)} seconds.`,
      `The longest time allowed is the gentlest throw. t = ${fmt(t)} needs v_y = ${fmt(t)} × ${fmt(g)} ÷ 2 = ${fmt(vy)}.`,
      `Now aim off for the wind: ${fmt(d)} ${w < 0 ? '+' : '\u2212'} ${fmt(Math.abs(w))} = ${fmt(back)} m, and ${fmt(back)} ÷ ${fmt(t)} = ${fmt(vx)}. So v_y = ${fmt(vy)} and v_x = ${fmt(vx)} works.`,
    ];
  },
  pick: {
    ask: 'The wind has all the time in the air to push the ball about. Which steps are right?',
    right: { why: 'The average push shifts every throw, so add it on. The gusts spread the throws out, and more time means more spread.' },
    wrong: [
      { math: ['t = {2 * v_y|g}', 'm = v_x * t + w', 'σ = {s|t}'], why: 'This says a longer flight is steadier. The longer the ball is up, the more gusts hit it.' },
      { math: ['t = {2 * v_y|g}', 'm = v_x * t - w', 'σ = s * t'], why: 'The wind pushes the ball by w, so w is added. You aim off by taking it away, which is a different step.' },
    ],
  },
  why: 'You can cancel an average push by aiming off, but you can\'t cancel luck. You can only give it less time to act.',
  T: airTime,
  curve: (v) => span(120, (u) => blown(v, airTime(v) * u)),
  judge(v) {
    const m = mean(v), o = wobble(v);
    if (o > v.S + 1e-9) return { ok: false, text: `The throws are spread by ${fmt(o)} m, which is too much. Give the wind less time.` };
    const land = judgeLanding(m, v.d);
    const near = gusts.filter((n) => Math.abs(m + n * o - v.d) <= 1 + v.S).length;
    return land.ok ? { ok: true, text: `Well aimed. ${near} of the 40 throws landed close to the circle.` } : { ...land, text: `On average they landed ${metres(m)} away, and the circle is at ${metres(v.d)}.` };
  },
  box: (v) => [[-4, -1, 2], [v.d * 1.25 + 4, 18, -4]],
  tick: (v) => [v.d + 6, 1, 0],
  draw(k, v, s) {
    drawThrow(k, { ...v, vx: 0, vy: 1 }, { t: null, known: false }, 16);
    k.disc([v.d, 0.03, 0], 1 + v.S, k.pal.pen, { opacity: 0.1 });
    // A windsock.
    const x = v.d * 0.55, blow = Math.sign(v.w) || 1;
    k.rod([x, 0, 3.2], [x, 12, 3.2], 0.12, k.pal.soft);
    k.rod([x, 11.4, 3.2], [x + blow * (1.2 + Math.abs(v.w) * 0.4), 10.8, 3.2], 0.45, k.pal.pen);
    k.label('w', [x + blow * (2.6 + Math.abs(v.w) * 0.4), 11.4, 3.2], k.pal.x, 23, { maths: true });
    if (!s.known) return;
    const T = airTime(v), o = wobble(v), now = s.t;
    if (now !== null) for (const n of gusts) k.ball(blown(v, Math.min(now, T), n * o), 0.3, k.pal.pen, { flat: true });
    if (now !== null) paper(k, blown(v, now));
    arrow(k, [0, BALL, 0], [v.vx * 0.4, BALL, 0], k.pal.x, 'v_x', [0.6, 1.1, 0]);
    arrow(k, [0, BALL, 0], [0, BALL + v.vy * 0.4, 0], k.pal.y, 'v_y', [-1.3, 0, 0]);
    // The spread, as a bell lying on the floor.
    const m = mean(v);
    k.line(span(50, (u) => { const q = (u - 0.5) * 6; return [m + q * o, 0.08, -2.2 - 1.8 * Math.exp((-q * q) / 2)]; }), k.pal.y, 3);
    measure(k, [m, 0.08, -2.2], [m + o, 0.08, -2.2], 'σ', k.pal.y, [0, 0, 0.3], [0, 0, 1]);
  },
};

// ---------------------------------------------------------------- moon landing

const slide = (v: Vals) => (v.u * v.u) / (2 * v.k); // how far along it takes to stop
const fallSpeed = (v: Vals) => Math.sqrt(Math.max(0, 2 * v.g * (v.h - v.b)));
const stopIn = (v: Vals) => (v.a > v.g ? (fallSpeed(v) ** 2) / (2 * (v.a - v.g)) : Infinity);
/** When each part of the landing ends: braking sideways, falling, then braking to land. */
function legs(v: Vals) {
  const V1 = fallSpeed(v), net = v.a - v.g, t1 = v.u / v.k, t2 = V1 / v.g;
  // Either it stops on the engine, or it reaches the ground still moving.
  const room = V1 * V1 - 2 * net * v.b;
  const t3 = room <= 0 ? V1 / net : Math.abs(net) < 1e-6 ? v.b / Math.max(0.1, V1) : (V1 - Math.sqrt(room)) / net;
  return { V1, net, t1, t2, t3, hit: room > 0 ? Math.sqrt(room) : 0 };
}
function craft(v: Vals, t: number): V3 {
  const { V1, net, t1, t2, t3 } = legs(v);
  if (t < t1) return [v.u * t - 0.5 * v.k * t * t, v.h, 0];
  if (t < t1 + t2) return [slide(v), v.h - 0.5 * v.g * (t - t1) ** 2, 0];
  const q = Math.min(t3, t - t1 - t2);
  return [slide(v), Math.max(0, v.b - V1 * q + 0.5 * net * q * q), 0];
}
const moon: Level = {
  id: 'landing', title: 'Moon landing', branch: 'boss', stars: 5, after: 'windy', also: ['transfer'], world: 'space', curveColour: 'y', close: 1, clock: true,
  free: ['k', 'a'],
  vars: {
    k: V('k', 'sideways braking', 'm/s²', 'x', 0.5, 6), a: V('a', 'engine on the way down', 'm/s²', 'y', 1.7, 12), u: V('u', 'sideways speed', 'm/s', 'none', 5, 20),
    h: V('h', 'starting height', 'm', 'y', 25, 65), b: V('b', 'height the engine lights', 'm', 'none', 5, 22), g: V('g', 'gravity', 'm/s²', 'none', 1, 4),
  },
  mission: (v) => `You're ${fmt(v.h)} m up and moving sideways at ${fmt(v.u)} m/s. Brake to stop above the pad, ${fmt(v.d)} m along. Then drop, and light the engine ${fmt(v.b)} m up so that you touch down gently.`,
  openMission: () => 'Brake to a stop above the pad, then drop and touch down at zero speed.',
  dragTip: 'Drag the end of the path. Left and right changes the sideways braking, up and down changes the engine.',
  lines: [
    L('d', 'stopping distance, sideways', 'm', 'x', 'd = {u^2|2 * k}', (v) => ({ n: v.d, tol: 1 })),
    L('v', 'speed when the engine lights', 'm/s', 'none', 'v^2 = 2 * g * (h - b)'),
    L('s', 'stopping distance, downwards', 'm', 'y', 's = {v^2|2 * (a - g)}', (v) => ({ n: v.b, tol: 1 })),
  ],
  reading: 'All three lines are the braking formula. On the way down gravity fights the engine, so only a − g is left to slow you.',
  handle: {
    at: (v) => [slide(v), Math.max(-6, v.b - stopIn(v)), 0],
    set: (p, v) => ({ k: (v.u * v.u) / (2 * Math.max(0.5, p[0])), a: v.g + fallSpeed(v) ** 2 / (2 * Math.max(0.5, v.b - p[1])) }),
  },
  explore: { given: { u: 12, d: 24, h: 60, b: 12, g: 1.6 }, answer: { k: 3, a: 8 }, start: { k: 5, a: 4.5 } },
  pool: puzzles(
    [{ u: 10, d: 25, h: 50, b: 10, g: 1.6 }, { k: 2, a: 8 }], [{ u: 16, d: 32, h: 60, b: 20, g: 1.6 }, { k: 4, a: 4.8 }], [{ u: 15, d: 37.5, h: 50, b: 16, g: 1.6 }, { k: 3, a: 5 }],
    [{ u: 8, d: 20, h: 48, b: 12, g: 1.6 }, { k: 1.6, a: 6.4 }], [{ u: 12, d: 30, h: 40, b: 10, g: 1.6 }, { k: 2.4, a: 6.4 }], [{ u: 14, d: 35, h: 45, b: 12, g: 1.6 }, { k: 2.8, a: 6 }],
  ),
  steps: ({ given: { u, d, h, b, g }, answer: { k, a } }) => {
    const sq = 2 * g * (h - b);
    return [
      `Sideways first. ${fmt(d)} = ${fmt(u)}² ÷ (2 × k), so k = ${fmt(u * u)} ÷ (2 × ${fmt(d)}) = ${fmt(k)}`,
      `Now the drop from ${fmt(h)} to ${fmt(b)}: v² = 2 × ${fmt(g)} × ${fmt(h - b)} = ${fmt(sq)}.`,
      `You must stop in ${fmt(b)} m, so a \u2212 g = ${fmt(sq)} ÷ (2 × ${fmt(b)}) = ${fmt(sq / 2 / b)}.`,
      `Add gravity back on: a = ${fmt(sq / 2 / b)} + ${fmt(g)} = ${fmt(a)}. With k = ${fmt(k)} you land safely.`,
    ];
  },
  pick: {
    ask: 'Stop sideways, fall, then stop again just as you touch the ground. Which set of steps gets you down?',
    right: { why: 'The speed you pick up while falling is the speed the engine must take away, with gravity still pulling you down.' },
    wrong: [
      { math: ['d = {u^2|2 * k}', 'v^2 = 2 * g * (h - b)', 's = {v^2|2 * a}'], why: 'This forgets that gravity keeps pulling while the engine burns. You\'d need more room than you think.' },
      { math: ['d = {u^2|2 * k}', 'v^2 = 2 * g * h', 's = {v^2|2 * (a - g)}'], why: 'You don\'t fall the whole height. The engine lights at b, so the drop is only h − b.' },
    ],
  },
  why: 'Tidy up the last two lines and you get a = g × h ÷ b. Light the engine at a quarter of the height and it must push four times as hard as gravity.',
  T: (v) => { const { t1, t2, t3 } = legs(v); return t1 + t2 + t3; },
  curve(v) { const { t1, t2, t3 } = legs(v); return span(160, (u) => craft(v, (t1 + t2 + t3) * u)); },
  judge(v) {
    const x = slide(v), s = stopIn(v);
    if (Math.abs(x - v.d) > 1) return { ok: false, text: `You stopped ${metres(x)} along, and the pad is at ${metres(v.d)}. Brake ${x < v.d ? 'more gently' : 'harder'} sideways.`, gap: { from: [x, 0.2, -2], to: [v.d, 0.2, -2], label: `${metres(Math.abs(x - v.d))} ${x < v.d ? 'short' : 'too far'}` } };
    if (s > v.b + 1) return { ok: false, text: `You hit the ground at ${fmt(legs(v).hit, 1)} m/s. The engine isn't strong enough to stop you in ${fmt(v.b)} m.` };
    if (s < v.b - 1) return { ok: false, text: `The engine is too strong. You stopped ${metres(v.b - s)} above the pad.`, gap: { from: [v.d + 2, v.b - s, 0], to: [v.d + 2, 0, 0], label: metres(v.b - s) } };
    return { ok: true, text: 'Touchdown! The dust barely moved.' };
  },
  box: (v) => [[-5, -1, 4], [Math.max(38, v.d + 8), v.h + 6, -5]],
  view: [-0.2, 0.12, -1],
  tick: (v) => [v.d + 7, 8, 0],
  draw(k, v, s) {
    floorScale(k, 45, -4);
    // Wide enough for the legs, which reach 1.5 m each way, when the landing is within the 1 m allowed.
    k.disc([v.d, 0.05, 0], 2.5, k.pal.pen, { opacity: 0.35 });
    target(k, [v.d, 0, 0], `${fmt(v.d)} m`, 2.5);
    flag(k, v.d + 6, 'pad');
    for (const [x, r] of [[6, 2], [15, 1.2], [42, 2.4]]) k.ring([x, 0, 7], [0, 1, 0], r, 0.18, k.pal.soft);
    k.line([[v.d - 5, v.b, 0], [v.d + 5, v.b, 0]], k.pal.mark, 2.5, { dash: true });
    k.label(`engine on at ${fmt(v.b)} m`, [v.d + 6, v.b, 0], k.pal.mark, 14, { left: true });
    measure(k, [-3, 0, 0], [-3, v.h, 0], 'h', k.pal.y, [0.5, 0, 0], [-1.6, 0, 0]);
    const { t1, t2, t3, hit } = legs(v), t = s.t ?? 0, total = t1 + t2 + t3;
    const at = s.known ? craft(v, t) : ([0, v.h, 0] as V3), down = t > t1 + t2 && t < total && s.t !== null;
    if (s.t !== null && t >= total && hit > 3 && s.known) {
      for (let i = 0; i < 9; i++) { const q = i * 0.7; k.box(add(at, [Math.cos(q) * (1 + i * 0.3), 0.3 + (i % 3) * 0.5, Math.sin(q) * 2]), [0.8, 0.5, 0.6], i % 2 ? k.pal.pen : '#ffffff', { turn: [q, q, 0] }); }
      return;
    }
    const body = add(at, [0, 1.9, 0]);
    rocket(k, body, [0, 1, 0], down ? 0.6 + v.a * 0.12 : 0, 1.7);
    for (const q of [-1, 1]) k.rod(add(body, [q * 0.5, -1, 0]), add(body, [q * 1.5, -1.9, 0]), 0.12, k.pal.soft);
    // The sideways brake fires forwards.
    if (s.known && s.t !== null && t < t1) k.cone(add(body, [1.5 + v.k * 0.15, 0, 0]), [1, 0, 0], 0.45, 0.8 + v.k * 0.5, k.pal.mark);
  },
};

export const BOSS = [fountainThrow, railgun, windy, moon];
