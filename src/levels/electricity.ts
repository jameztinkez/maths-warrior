import { L, V, dice, fmt, puzzles, span, type Kit, type Level, type V3, type Vals } from '../core';
import { Graph, add, along, check } from '../scenes';

// ---------------------------------------------------------------- parts of a circuit

/** A wire with charges running along it. The faster the current, the faster they go. */
function wire(k: Kit, pts: V3[], current: number, t: number) {
  k.line(pts, k.pal.ink, 5);
  if (current <= 0.001) return;
  // Even steps along the wire, whatever the lengths of its sides.
  const lens = pts.slice(1).map((p, i) => Math.hypot(...add(p, pts[i], -1)));
  const total = lens.reduce((a, b) => a + b, 0), n = Math.max(2, Math.round(total / 2.2));
  for (let i = 0; i < n; i++) {
    let d = ((i / n) * total + t * Math.min(9, 1 + current)) % total, j = 0;
    while (j < lens.length - 1 && d > lens[j]) d -= lens[j++];
    k.ball(along([pts[j], pts[j + 1]], lens[j] ? d / lens[j] : 0), 0.24, k.pal.x, { flat: true });
  }
}
function battery(k: Kit, at: V3, volts: string) {
  k.rod(add(at, [0, -1.8, 0]), add(at, [0, 1.3, 0]), 0.95, '#39435f');
  k.rod(add(at, [0, 0.4, 0]), add(at, [0, 1.35, 0]), 0.97, k.pal.mark);
  k.rod(add(at, [0, 1.35, 0]), add(at, [0, 1.8, 0]), 0.4, k.pal.soft);
  k.label(volts, add(at, [-2.6, 0, -1]), k.pal.pen, 17);
}
/** Glows from 0 (off) to 1 (just right). Anything well over 1 has blown. */
function bulb(k: Kit, at: V3, glow: number) {
  const blown = glow > 1.35;
  k.rod(add(at, [0, -1.4, 0]), add(at, [0, -0.6, 0]), 0.55, k.pal.soft);
  k.ball(add(at, [0, 0.5, 0]), 1.15, blown ? '#39435f' : glow > 0.05 ? '#ffe97a' : '#ffffff', { opacity: blown ? 0.8 : 0.35 + Math.min(1, glow) * 0.6 });
  if (!blown && glow > 0.05) k.ball(add(at, [0, 0.5, 0]), 1.3 + Math.min(1.3, glow) * 1.7, k.pal.mark, { flat: true, opacity: Math.min(1, glow) * 0.35 });
}
/** Striped like a real one, running left to right. */
function resistor(k: Kit, at: V3, name: string, upright = false) {
  const p = (d: number): V3 => (upright ? add(at, [0, d, 0]) : add(at, [d, 0, 0]));
  k.rod(p(-1.4), p(1.4), 0.5, '#e8cfa2');
  [k.pal.pen, k.pal.x, k.pal.y].forEach((c, i) => k.rod(p(-0.7 + i * 0.55), p(-0.45 + i * 0.55), 0.53, c));
  if (name) k.label(name, add(at, upright ? [1.5, 0, 0] : [0, 1.4, 0]), k.pal.ink, 21, { maths: true });
}
const square = (x0: number, y0: number, x1: number, y1: number): V3[] => [[x0, y0, 0], [x0, y1, 0], [x1, y1, 0], [x1, y0, 0], [x0, y0, 0]];

// ---------------------------------------------------------------- bulb

const ohm = new Graph({ x: [0, 10], y: [0, 30], xs: 'I', ys: 'V', xl: 'amps', yl: 'volts', w: 22, h: 16 });
const bulbs: Level = {
  id: 'bulb', title: 'Light the bulb', branch: 'electricity', stars: 1, after: 'throw', world: 'desk', curveColour: 'y', close: 0.5,
  free: ['R'],
  vars: { R: V('R', 'resistance', 'ohms', 'y', 0.5, 30), I: V('I', 'current the bulb needs', 'amps', 'x', 0.2, 10) },
  mission: (v) => `The battery gives ${fmt(v.B)} volts and the bulb needs exactly ${fmt(v.I)} amps. Which resistor should go in?`,
  openMission: (v) => `The battery gives ${fmt(v.B)} volts. Light the bulb without blowing it.`,
  dragTip: 'Drag the end of the line up or down.',
  lines: [L('V', 'voltage', 'volts', 'y', 'V = I * R', (v) => ({ n: v.B, tol: v.B * 0.05 }))],
  reading: 'Voltage is the push, current is how much flows, and resistance is how hard it is to get through. I stands for intensity.',
  handle: { at: (v) => ohm.at(v.I, v.I * v.R), set: (p, v) => ({ R: ohm.back(p)[1] / v.I }) },
  explore: { given: { B: 12, I: 2 }, answer: { R: 6 }, start: { R: 2 } },
  pool: puzzles([{ B: 9, I: 3 }, { R: 3 }], [{ B: 24, I: 4 }, { R: 6 }], [{ B: 20, I: 5 }, { R: 4 }], [{ B: 12, I: 1.5 }, { R: 8 }], [{ B: 9, I: 0.5 }, { R: 18 }], [{ B: 18, I: 4 }, { R: 4.5 }]),
  steps: ({ given: { B, I }, answer: { R } }) => [
    `The battery's push is V = ${B}, and you want I = ${I}.`,
    `So ${B} = ${I} × R. To undo a times, divide.`,
    `${B} ÷ ${I} = ${fmt(R)}, so R = ${fmt(R)}`,
  ],
  pick: {
    ask: 'More push means more current, and more resistance means less. Which formula fits?',
    right: { why: 'To push the same current through twice the resistance you need twice the voltage. This is Ohm\'s law.' },
    wrong: [
      { math: ['V = {I|R}'], why: 'This says a bigger resistance needs less push. It\'s the other way round.' },
      { math: ['V = I + R'], why: 'Amps and ohms are different things, so adding them means nothing.' },
    ],
  },
  why: 'It works just like water: voltage is the pressure, current is the flow and resistance is a narrow pipe.',
  T: () => 3,
  curve: (v) => ohm.plot((i) => i * v.R, 0, v.I),
  judge(v) {
    const got = v.B / v.R;
    return check(v.I * v.R, v.B, v.B * 0.05, {
      ok: `Glowing nicely at ${fmt(v.I, 1)} amps.`,
      low: `With so little resistance ${fmt(got, 1)} amps rush through, and the bulb blows.`,
      high: `Only ${fmt(got, 1)} amps get through that much resistance, so the bulb is dim.`,
    }, (n) => ohm.at(v.I, n));
  },
  box: () => [[-3.5, 0, 2], [44, 21, -4]],
  tick: () => [42, 17, 0],
  draw(k, v, s) {
    ohm.draw(k);
    ohm.goalY(k, v.B, `${fmt(v.B)} volts`);
    const on = s.known && s.t !== null;
    wire(k, square(29, 3, 41, 13), on ? v.B / v.R : 0, s.t ?? 0);
    battery(k, [29, 8, 0], `${fmt(v.B)} V`);
    resistor(k, [35, 13, 0], 'R');
    bulb(k, [41, 8, 0], on ? (v.B / v.R / v.I) * Math.min(1, s.t! * 2) : 0);
    k.label(`needs ${fmt(v.I)} A`, [41, 4.6, -1], k.pal.ink, 14);
    if (s.known) ohm.drop(k, v.I, v.I * v.R);
  },
};

// ---------------------------------------------------------------- fuse

const heat = new Graph({ x: [0, 10], y: [0, 120], xs: 'I', ys: 'P', xl: 'amps', yl: 'watts', w: 22, h: 16 });
const fuse: Level = {
  id: 'fuse', title: 'Don\'t blow the fuse', branch: 'electricity', stars: 1, after: 'bulb', world: 'desk', curveColour: 'y', close: 0.5,
  free: ['I'],
  vars: { I: V('I', 'current', 'amps', 'x', 0.2, 10), V: V('V', 'voltage', 'volts', 'none', 3, 48) },
  mission: (v) => `The heater runs at ${fmt(v.V)} volts and needs ${fmt(v.P)} watts to boil the water. Any more and the fuse blows. How many amps is that?`,
  openMission: (v) => `Give the heater exactly ${fmt(v.P)} watts. Any more and the fuse blows.`,
  dragTip: 'Drag the end of the line along.',
  lines: [L('P', 'power', 'watts', 'y', 'P = I * V', (v) => ({ n: v.P, tol: v.P * 0.05 }))],
  reading: 'Power is how much energy is used each second. It\'s measured in watts, the number printed on bulbs and kettles.',
  handle: { at: (v) => heat.at(v.I, v.I * v.V), set: (p) => ({ I: heat.back(p)[0] }) },
  explore: { given: { V: 12, P: 60 }, answer: { I: 5 }, start: { I: 2 } },
  pool: puzzles([{ V: 9, P: 27 }, { I: 3 }], [{ V: 24, P: 96 }, { I: 4 }], [{ V: 20, P: 90 }, { I: 4.5 }], [{ V: 12, P: 78 }, { I: 6.5 }], [{ V: 14, P: 98 }, { I: 7 }], [{ V: 6, P: 48 }, { I: 8 }]),
  steps: ({ given: { V: volts, P }, answer: { I } }) => [
    `Every amp at ${volts} volts carries ${volts} watts.`,
    `So ${P} = I × ${volts}. To undo a times, divide.`,
    `${P} ÷ ${volts} = ${fmt(I)}, so I = ${fmt(I)}`,
  ],
  pick: {
    ask: 'Power depends on how hard the electricity is pushed and how much of it flows. Which formula fits?',
    right: { why: 'Twice the push or twice the flow both give twice the power.' },
    wrong: [
      { math: ['P = {V|I}'], why: 'That gives the resistance, not the power.' },
      { math: ['P = {I|V}'], why: 'This says pushing harder gives you less power.' },
    ],
  },
  why: 'A 3,000 watt kettle at 230 volts takes 13 amps. That\'s why UK plugs have a 13 amp fuse.',
  T: () => 3,
  curve: (v) => heat.plot((i) => i * v.V, 0, v.I),
  judge: (v) => check(v.I * v.V, v.P, v.P * 0.05, {
    ok: 'Boiling, and the fuse is fine.',
    low: `That's only ${fmt(v.I * v.V, 1)} watts. The water stays lukewarm.`,
    high: `${fmt(v.I * v.V, 1)} watts is too much. The fuse blew.`,
  }, (n) => heat.at(v.I, n)),
  box: () => [[-3.5, 0, 2], [44, 21, -4]],
  tick: () => [42, 16, 0],
  draw(k, v, s) {
    heat.draw(k);
    heat.goalY(k, v.P, `${fmt(v.P)} watts`);
    const share = s.known ? (v.I * v.V) / v.P : 0, on = s.t !== null, blown = on && share > 1.05 && s.t! > 1.2;
    const live = on && !blown;
    if (blown) { k.line([[33.4, 13, 0], [29, 13, 0], [29, 3, 0], [41, 3, 0], [41, 13, 0], [36.6, 13, 0]], k.pal.ink, 5); }
    else wire(k, square(29, 3, 41, 13), live ? v.I : 0, s.t ?? 0);
    battery(k, [29, 8, 0], `${fmt(v.V)} V`);
    // The fuse: a glass tube with a thin wire in it.
    k.rod([33.4, 13, 0], [36.6, 13, 0], 0.6, blown ? '#39435f' : '#ffffff', { opacity: 0.5 });
    for (const x of [33.4, 36.2]) k.rod([x, 13, 0], [x + 0.5, 13, 0], 0.65, k.pal.soft);
    if (blown) for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 1 + ((s.t! * 3 + i) % 2); k.line([[35, 13, 0], [35 + r * Math.cos(a), 13 + r * Math.sin(a), -0.6]], k.pal.pen, 3); }
    k.label('fuse', [35, 14.8, 0], k.pal.ink, 14);
    // The pan of water on its heater.
    k.box([41, 5.4, 0], [3.6, 0.7, 3], live ? k.pal.pen : k.pal.soft);
    k.rod([41, 5.8, 0], [41, 8, 0], 1.5, k.pal.face);
    if (live && share > 0.9) for (let i = 0; i < 7; i++) { const u = (s.t! * 0.9 + i / 7) % 1; k.ball([40.2 + (i % 3) * 0.8, 8.2 + u * 4, ((i * 0.7) % 2) - 1], 0.25 + u * 0.35, k.pal.soft, { flat: true, opacity: 0.5 * (1 - u) }); }
    if (s.known) heat.drop(k, v.I, v.I * v.V);
  },
};

// ---------------------------------------------------------------- one path or two

const pair = (v: Vals, b = v.R2) => 1 / (1 / v.R1 + 1 / Math.max(0.01, b));
const total = (v: Vals, b = v.R2) => pair(v, b) + v.R3;
const mix = new Graph({ x: [0, 20], y: [0, 16], xs: 'R_2', ys: 'R', xl: 'ohms', w: 20, h: 16 });
const paths: Level = {
  id: 'paths', title: 'One path or two', branch: 'electricity', stars: 2, after: 'fuse', world: 'desk', curveColour: 'y', close: 0.4,
  free: ['R2'],
  vars: { R2: V('R_2', 'second path', 'ohms', 'x', 0.5, 20), R1: V('R_1', 'first path', 'ohms', 'none', 1, 20), R3: V('R_3', 'after they join', 'ohms', 'none', 0, 10) },
  mission: (v) => `The current splits through R_1 and R_2, then joins up for R_3. Pick R_2 so that the whole circuit comes to ${fmt(v.R)} ohms.`,
  openMission: (v) => `Pick resistors so that the whole circuit comes to ${fmt(v.R)} ohms.`,
  dragTip: 'Drag the end of the curve along.',
  lines: [
    L('R_p', 'the two paths together', 'ohms', 'none', 'R_p = {1|{1|R_1} + {1|R_2}}'),
    L('R', 'whole circuit', 'ohms', 'y', 'R = R_p + R_3', (v) => ({ n: v.R, tol: 0.15 })),
  ],
  reading: 'Side by side, you add the fractions 1 ÷ R and then flip the answer over. One after another, you just add.',
  handle: { at: (v) => mix.at(v.R2, total(v)), set: (p) => ({ R2: mix.back(p)[0] }) },
  explore: { given: { R1: 6, R3: 4, R: 6 }, answer: { R2: 3 }, start: { R2: 12 } },
  pool: puzzles([{ R1: 4, R3: 5, R: 7 }, { R2: 4 }], [{ R1: 10, R3: 2, R: 7 }, { R2: 10 }], [{ R1: 12, R3: 5, R: 8 }, { R2: 4 }], [{ R1: 20, R3: 6, R: 10 }, { R2: 5 }], [{ R1: 6, R3: 1, R: 4 }, { R2: 6 }], [{ R1: 12, R3: 2, R: 6 }, { R2: 6 }]),
  steps: ({ given: { R1, R3, R }, answer: { R2 } }) => [
    `Take off the part that's just added on: the two paths together must make ${R} \u2212 ${R3} = ${R - R3}.`,
    `So 1 ÷ ${R - R3} = 1 ÷ ${R1} + 1 ÷ R_2. That gives 1 ÷ R_2 = ${fmt(1 / (R - R3), 3)} \u2212 ${fmt(1 / R1, 3)} = ${fmt(1 / (R - R3) - 1 / R1, 3)}.`,
    `Flip it over: 1 ÷ ${fmt(1 / (R - R3) - 1 / R1, 3)} is about ${fmt(R2)}, so R_2 = ${fmt(R2)}`,
  ],
  pick: {
    ask: 'Open a second checkout and the queue moves faster. Which steps give the resistance when there are two paths side by side?',
    right: { why: 'A second path always makes it easier, so two together have less resistance than either one alone.' },
    wrong: [
      { math: ['R_p = R_1 + R_2', 'R = R_p + R_3'], why: 'Adding is for one after another. Here the current gets a choice, which makes things easier, not harder.' },
      { math: ['R_p = {R_1 + R_2|2}', 'R = R_p + R_3'], why: 'Two equal paths would come out the same as one. Really they halve it.' },
    ],
  },
  why: 'Every plug you add at home is another path side by side. That lowers the resistance, so more and more current flows.',
  T: () => 3,
  curve: (v) => mix.plot((b) => total(v, b), 0, v.R2),
  judge: (v) => check(total(v), v.R, 0.15, {
    ok: `${fmt(total(v), 1)} ohms altogether.`,
    low: `It comes to ${fmt(total(v))} ohms. The second path is too easy.`,
    high: `It comes to ${fmt(total(v))} ohms. The second path is too hard.`,
  }, (n) => mix.at(v.R2, n)),
  box: () => [[-3.5, 0, 2], [48, 21, -4]],
  tick: () => [46, 17, 0],
  draw(k, v, s) {
    mix.draw(k);
    mix.goalY(k, v.R, `${fmt(v.R)} ohms`);
    const t = s.t ?? 0, on = s.known && s.t !== null, I = on ? 24 / total(v) : 0;
    const share = v.R2 / (v.R1 + v.R2);
    wire(k, [[31, 10, 0], [27, 10, 0], [27, 3, 0], [46, 3, 0], [46, 10, 0], [38, 10, 0]].reverse() as V3[], I, t);
    wire(k, [[31, 10, 0], [31, 13.5, 0], [38, 13.5, 0], [38, 10, 0]], I * share, t);
    wire(k, [[31, 10, 0], [31, 6.5, 0], [38, 6.5, 0], [38, 10, 0]], I * (1 - share), t);
    battery(k, [27, 6.5, 0], '');
    resistor(k, [34.5, 13.5, 0], `R_1`);
    resistor(k, [34.5, 6.5, 0], `R_2`);
    resistor(k, [42, 10, 0], `R_3`);
    k.label(`${fmt(v.R1)}`, [34.5, 12.2, -0.6], k.pal.ink, 14);
    k.label(`${fmt(v.R3)}`, [42, 8.7, -0.6], k.pal.ink, 14);
    if (s.known) { k.label(`${fmt(v.R2)}`, [34.5, 5.2, -0.6], k.pal.x, 14); mix.drop(k, v.R2, total(v)); }
  },
};

// ---------------------------------------------------------------- junctions

const VOLT = 0.62; // metres of height for each volt
const lift = (volts: number) => 1 + Math.max(-1, Math.min(34, volts)) * VOLT;
const JX = 16;
const pad = (v: Vals): V3 => [8 + v.I1 * 2, 0.5, -11 + v.I2 * 1.2];
const drops = (v: Vals) => ({ left: v.V1 - v.I1 * v.R1, right: v.V2 - v.I2 * v.R2, post: (v.I1 + v.I2) * v.R3 });
const junctions: Level = {
  id: 'junctions', title: 'Junctions', branch: 'electricity', stars: 3, after: 'paths', world: 'desk', curveColour: 'y', close: 0.6,
  free: ['I1', 'I2'],
  vars: {
    I1: V('I_1', 'current from the left', 'amps', 'x', 0, 6), I2: V('I_2', 'current from the right', 'amps', 'z', 0, 6),
    R1: V('R_1', 'left resistor', 'ohms', 'none', 1, 8), R2: V('R_2', 'right resistor', 'ohms', 'none', 1, 8), R3: V('R_3', 'shared resistor', 'ohms', 'none', 1, 8),
  },
  mission: (v) => `Two batteries, ${fmt(v.V1)} volts and ${fmt(v.V2)} volts, push current through one shared resistor. Find both currents so that all three slopes meet at the post.`,
  openMission: () => 'Two batteries share one resistor. Find both currents so that all three slopes meet at the post.',
  dragTip: 'Drag the round handle on the floor. Left and right changes I₁, near and far changes I₂.',
  lines: [
    L('I_3', 'shared current', 'amps', 'none', 'I_3 = I_1 + I_2'),
    L('V_1', 'left loop', 'volts', 'x', 'V_1 = I_1 * R_1 + I_3 * R_3', (v) => ({ n: v.V1, tol: 0.6 })),
    L('V_2', 'right loop', 'volts', 'z', 'V_2 = I_2 * R_2 + I_3 * R_3', (v) => ({ n: v.V2, tol: 0.6 })),
  ],
  reading: 'Two rules, both named after Kirchhoff. What flows into a junction flows out again. And going round a loop, the resistors use up exactly what the battery gives.',
  handle: { floor: true, at: pad, set: (p) => ({ I1: (p[0] - 8) / 2, I2: (p[2] + 11) / 1.2 }) },
  explore: { given: { R1: 2, R2: 3, R3: 4, V1: 16, V2: 15 }, answer: { I1: 2, I2: 1 }, start: { I1: 5, I2: 4 } },
  pool: puzzles(
    [{ R1: 3, R2: 2, R3: 4, V1: 15, V2: 16 }, { I1: 1, I2: 2 }], [{ R1: 2, R2: 5, R3: 3, V1: 18, V2: 17 }, { I1: 3, I2: 1 }], [{ R1: 4, R2: 3, R3: 2, V1: 22, V2: 16 }, { I1: 3, I2: 2 }],
    [{ R1: 5, R2: 4, R3: 2, V1: 20, V2: 22 }, { I1: 2, I2: 3 }], [{ R1: 1, R2: 6, R3: 3, V1: 19, V2: 21 }, { I1: 4, I2: 1 }], [{ R1: 3, R2: 1, R3: 4, V1: 19, V2: 19 }, { I1: 1, I2: 3 }],
  ),
  steps: ({ given: { R1, R2, R3, V1, V2 }, answer: { I1, I2 } }) => {
    const a = R1 + R3, b = R2 + R3;
    return [
      `Put I_1 + I_2 in place of I_3. The left loop becomes ${fmt(V1)} = ${fmt(a)} × I_1 + ${fmt(R3)} × I_2, and the right loop becomes ${fmt(V2)} = ${fmt(R3)} × I_1 + ${fmt(b)} × I_2.`,
      `Make the I_2 parts match: multiply the left one by ${fmt(b)} and the right one by ${fmt(R3)}, then take one from the other. That leaves ${fmt(V1 * b - V2 * R3)} = ${fmt(a * b - R3 * R3)} × I_1.`,
      `I_1 = ${fmt(V1 * b - V2 * R3)} ÷ ${fmt(a * b - R3 * R3)} = ${fmt(I1)}. Put that back in the left loop: I_2 = (${fmt(V1)} \u2212 ${fmt(a)} × ${fmt(I1)}) ÷ ${fmt(R3)} = ${fmt(I2)}`,
    ];
  },
  pick: {
    ask: 'Both currents go through the shared resistor. Which set of rules is right?',
    right: { why: 'The shared resistor feels both currents, so I₃ appears in both loops. That ties the two together.' },
    wrong: [
      { math: ['V_1 = I_1 * R_1 + I_1 * R_3', 'V_2 = I_2 * R_2 + I_2 * R_3'], why: 'This treats them as two separate circuits. It forgets that the other battery is pushing through R₃ too.' },
      { math: ['I_3 = I_1 - I_2', 'V_1 = I_1 * R_1 + I_3 * R_3', 'V_2 = I_2 * R_2 + I_3 * R_3'], why: 'Both currents flow into the junction, so they add up. Nothing gets lost on the way.' },
    ],
  },
  why: 'Two unknowns need two equations. Every circuit in your phone was worked out like this, with millions of unknowns.',
  T: () => 3,
  curve: (v) => { const d = drops(v); return [[0, lift(v.V1), 0], [JX - 1, lift(d.left), 0], [JX, lift(d.post), 0], [JX + 1, lift(d.right), 0], [2 * JX, lift(v.V2), 0]]; },
  judge(v) {
    const d = drops(v), a = d.post - d.left, b = d.post - d.right;
    if (Math.abs(a) <= 0.6 && Math.abs(b) <= 0.6) return { ok: true, text: `All three meet at ${fmt(d.post, 1)} volts.` };
    const say = (x: number, side: string) => `the ${side} slope arrives ${fmt(Math.abs(x), 1)} volts too ${x < 0 ? 'high' : 'low'}`;
    return { ok: false, text: `They don't meet: ${[Math.abs(a) > 0.6 && say(a, 'left'), Math.abs(b) > 0.6 && say(b, 'right')].filter(Boolean).join(', and ')}.` };
  },
  box: () => [[-4, 0, 3], [36, 17, -12]],
  view: [-0.12, 0.42, -1],
  tick: () => [JX + 3, 14, 0],
  draw(k, v, s) {
    k.page(-3, 0, 35, 21, 2);
    for (let u = 0; u <= 30; u += 10) k.label(`${u} V`, [-2.2, lift(u), 1.8], k.pal.y, 13, { light: true });
    k.line([[-3, 1, 1.9], [35, 1, 1.9]], k.pal.soft, 2);
    k.rod([0, 0, 0], [0, lift(v.V1), 0], 0.8, k.pal.mark);
    k.rod([2 * JX, 0, 0], [2 * JX, lift(v.V2), 0], 0.8, k.pal.mark);
    k.label(`${fmt(v.V1)} V`, [0, lift(v.V1) + 1.4, 0], k.pal.pen, 17);
    k.label(`${fmt(v.V2)} V`, [2 * JX, lift(v.V2) + 1.4, 0], k.pal.pen, 17);
    k.label('R_1', [8, 1.6, -0.5], k.pal.ink, 20, { maths: true });
    k.label('R_2', [24, 1.6, -0.5], k.pal.ink, 20, { maths: true });
    k.label('R_3', [JX + 1.6, 1.6, -0.5], k.pal.ink, 20, { maths: true });
    if (!s.known) { k.rod([JX, 0, 0], [JX, 1.2, 0], 0.7, k.pal.face); return; }
    const d = drops(v), share = s.t === null ? 1 : Math.min(1, s.t / 1.5);
    k.rod([JX, 0, 0], [JX, Math.max(0.05, lift(d.post)), 0], 0.55, k.pal.y);
    k.line([[0, lift(v.V1), 0], [JX * share, lift(v.V1 + (d.left - v.V1) * share), 0]], k.pal.x, 6);
    k.line([[2 * JX, lift(v.V2), 0], [2 * JX - JX * share, lift(v.V2 + (d.right - v.V2) * share), 0]], k.pal.z, 6);
    if (s.t !== null) for (let i = 0; i < 8; i++) {
      const u = (i / 8 + s.t * 0.12 * Math.max(0.3, v.I1)) % 1, w = (i / 8 + s.t * 0.12 * Math.max(0.3, v.I2)) % 1;
      if (u < share) k.ball([JX * u, lift(v.V1 + (d.left - v.V1) * u) + 0.3, 0], 0.26, k.pal.x, { flat: true });
      if (w < share) k.ball([2 * JX - JX * w, lift(v.V2 + (d.right - v.V2) * w) + 0.3, 0], 0.26, k.pal.z, { flat: true });
    }
    // The control pad on the floor.
    k.line([[8, 0.06, -11], [20, 0.06, -11], [20, 0.06, -3.8], [8, 0.06, -3.8], [8, 0.06, -11]], k.pal.soft, 2);
    k.line([[8, 0.06, -11], pad({ ...v, I2: 0 })], k.pal.x, 4);
    k.line([pad({ ...v, I2: 0 }), pad(v)], k.pal.z, 4);
    k.label('I_1', add(pad({ ...v, I2: 0 }), [0.2, 0, -1]), k.pal.x, 20, { maths: true });
    k.label('I_2', add(pad(v), [1.6, 0, 0]), k.pal.z, 20, { maths: true });
    k.ball(pad(v), 0.4, k.pal.ink, { flat: true });
  },
};

// ---------------------------------------------------------------- charge up

const rampG = new Graph({ x: [0, 12], y: [0, 24], xs: 't', ys: 'V', xl: 'seconds', yl: 'volts', w: 26, h: 16 });
export const chargeAt = (v: Vals, t: number) => v.V0 * (1 - Math.exp(-t / (v.R * v.C)));
const charge: Level = {
  id: 'charge', title: 'Charge up', branch: 'electricity', stars: 4, after: 'junctions', world: 'desk', clock: true, curveColour: 'y', close: 0.5,
  free: ['R'],
  vars: {
    R: V('R', 'resistance', 'thousand ohms', 'none', 0.5, 40), C: V('C', 'size of the store', 'mF', 'none', 0.1, 2), V0: V('V_0', 'battery', 'volts', 'y', 5, 24), t: V('t', 'time', 's', 'x', 1, 12),
  },
  mission: (v) => `The gate opens in ${fmt(v.t)} seconds, and only if the store has exactly ${fmt(v.V)} volts in it. The battery gives ${fmt(v.V0)}. Which resistor fills it at the right rate?`,
  openMission: (v) => `The gate only opens if the store has exactly ${fmt(v.V)} volts in it when the clock stops.`,
  dragTip: 'Drag the end of the curve up or down.',
  lines: [L('V', 'voltage in the store', 'volts', 'y', 'V = V_0 * (1 - e^(-{t|R * C}))', (v) => ({ n: v.V, tol: 0.35 }))],
  reading: 'R × C is a time in seconds. After that long the store is 63% full, whatever the battery. The store is called a capacitor.',
  handle: { at: (v) => rampG.at(v.t, chargeAt(v, v.t)), set: (p, v) => ({ R: -v.t / (v.C * Math.log(1 - Math.min(0.999, Math.max(0.02, rampG.back(p)[1] / v.V0)))) }) },
  explore: { given: { C: 0.5, V0: 10, t: 4, V: 6.32 }, answer: { R: 8 }, start: { R: 30 } },
  pool: puzzles(
    [{ C: 0.5, V0: 12, t: 7, V: 8 }, { R: 12.7 }], [{ C: 1, V0: 20, t: 6, V: 12.6 }, { R: 6 }], [{ C: 0.2, V0: 9, t: 5, V: 6 }, { R: 22.8 }],
    [{ C: 1, V0: 24, t: 8, V: 20.75 }, { R: 4 }], [{ C: 0.4, V0: 12, t: 10, V: 8.56 }, { R: 20 }], [{ C: 0.5, V0: 20, t: 5, V: 16 }, { R: 6.2 }],
  ),
  steps: ({ given: { C, V0, t, V: volts }, answer: { R } }) => {
    const left = 1 - volts / V0;
    return [
      `How full is it? ${fmt(volts)} ÷ ${V0} = ${fmt(volts / V0, 3)}. So the e part must be what's missing: 1 \u2212 ${fmt(volts / V0, 3)} = ${fmt(left, 3)}.`,
      `ln undoes e: ln(${fmt(left, 3)}) = ${fmt(Math.log(left), 3)}. That's \u2212t ÷ (R × C), so R × C = ${t} ÷ ${fmt(-Math.log(left), 3)} = ${fmt(-t / Math.log(left), 2)}.`,
      `Divide by C: ${fmt(-t / Math.log(left), 2)} ÷ ${C} = ${fmt(R, 1)}, so R = ${fmt(R, 1)}`,
    ];
  },
  pick: {
    ask: 'The fuller the store gets, the more it pushes back, so it fills quickly at first and then slowly. Which formula fits?',
    right: { why: 'The e part starts at 1 and fades to 0, so the voltage starts at 0 and climbs towards the battery\'s.' },
    wrong: [
      { math: ['V = V_0 * e^(-{t|R * C})'], why: 'That starts full and runs down. It\'s the formula for a store being emptied.' },
      { math: ['V = {V_0 * t|R * C}'], why: 'A steady climb would go straight past the battery\'s voltage and never stop.' },
    ],
  },
  why: 'Camera flashes, phone screens and heart defibrillators all charge up on this curve.',
  T: (v) => v.t,
  curve: (v) => rampG.plot((t) => chargeAt(v, t), 0, v.t),
  judge: (v) => check(chargeAt(v, v.t), v.V, 0.35, {
    ok: 'The gate swings open.',
    low: `Only ${fmt(chargeAt(v, v.t), 1)} volts by then. It's filling too slowly.`,
    high: `${fmt(chargeAt(v, v.t), 1)} volts by then. It filled too fast.`,
  }, (n) => rampG.at(v.t, n)),
  box: () => [[-3.5, 0, 2], [46, 21, -5]],
  tick: () => [44, 12, 0],
  draw(k, v, s) {
    rampG.draw(k);
    rampG.goalY(k, v.V, `${fmt(v.V)} volts`);
    k.line([rampG.at(v.t, 0), rampG.at(v.t, 24)], k.pal.soft, 2, { dash: true });
    const t = s.t ?? 0, now = s.known ? chargeAt(v, t) : 0;
    // The store: two plates, with charge piling up on each.
    for (const [y, c] of [[9.5, k.pal.pen], [6.5, k.pal.x]] as const) k.box([32, y, 0], [5, 0.4, 5], c);
    const n = Math.min(24, Math.round(now));
    for (let i = 0; i < n; i++) {
      const x = 30.2 + (i % 6) * 0.72, z = 1.6 - Math.floor(i / 6) * 1;
      k.ball([x, 9.95, z], 0.27, k.pal.pen, { flat: true });
      k.ball([x, 6.95, z], 0.27, k.pal.x, { flat: true });
    }
    k.rod([32, 0, 0], [32, 6.3, 0], 0.25, k.pal.soft);
    k.label(`${fmt(now, 1)} V`, [32, 11.6, 0], k.pal.ink, 17);
    const open = s.t !== null && t >= v.t && Math.abs(now - v.V) <= 0.35;
    for (const side of [-1, 1]) {
      k.rod([41, 0, side * 3.2], [41, 7, side * 3.2], 0.4, k.pal.ink);
      k.box(open ? [42.5, 3.2, side * 3] : [41, 3.2, side * 1.5], open ? [2.9, 6, 0.3] : [0.3, 6, 2.9], k.pal.mark);
    }
    if (s.known) rampG.drop(k, s.t ?? v.t, chargeAt(v, s.t ?? v.t));
  },
};

// ---------------------------------------------------------------- radio

const dial = new Graph({ x: [60, 130], y: [0, 1], xs: 'f', ys: 'volume', xl: 'MHz', w: 26, h: 15 });
const tuned = (v: Vals) => 1000 / (2 * Math.PI * Math.sqrt(v.L * v.C));
const radio: Level = {
  id: 'radio', title: 'Tune the radio', branch: 'electricity', stars: 5, after: 'charge', world: 'desk', curveColour: 'y', close: 0.9,
  free: ['C'],
  vars: { C: V('C', 'size of the store', 'pF', 'x', 1, 30), L: V('L', 'size of the coil', 'µH', 'none', 0.1, 4) },
  mission: (v) => `The station is on ${fmt(v.f)} MHz. The coil in your radio is ${fmt(v.L)} µH. Turn the dial until the circuit swings at just that rate.`,
  openMission: (v) => `Tune the circuit to the station on ${fmt(v.f)} MHz.`,
  dragTip: 'Drag the top of the peak along the dial.',
  lines: [L('f', 'frequency', 'MHz', 'x', 'f = {1000|2 * π * sqrt(L * C)}', (v) => ({ n: v.f, tol: 1.2 }))],
  reading: 'The full rule is f = 1 ÷ (2π√(LC)). The 1000 is there because C and L are in tiny units, picofarads and microhenries.',
  handle: { at: (v) => dial.at(Math.min(130, Math.max(60, tuned(v))), 0.92), set: (p, v) => ({ C: (1000 / (2 * Math.PI * Math.max(60, dial.back(p)[0]))) ** 2 / v.L }) },
  explore: { given: { L: 1, f: 100.7 }, answer: { C: 2.5 }, start: { C: 5 } },
  pool: puzzles([{ L: 1, f: 79.6 }, { C: 4 }], [{ L: 0.5, f: 89 }, { C: 6.4 }], [{ L: 0.4, f: 91.9 }, { C: 7.5 }], [{ L: 0.3, f: 77.7 }, { C: 14 }], [{ L: 0.8, f: 99.5 }, { C: 3.2 }], [{ L: 0.2, f: 106.1 }, { C: 11.3 }]),
  steps: ({ given: { L: coil, f }, answer: { C } }) => {
    const root = 1000 / (2 * Math.PI * f);
    return [
      `Turn it round to get the root on its own: √(L × C) = 1000 ÷ (2 × π × ${fmt(f)}) = ${fmt(root, 3)}.`,
      `Square both sides: L × C = ${fmt(root, 3)}² = ${fmt(root * root, 3)}.`,
      `Divide by L: ${fmt(root * root, 3)} ÷ ${fmt(coil)} = ${fmt(C, 1)}, so C = ${fmt(C, 1)}`,
    ];
  },
  pick: {
    ask: 'Charge sloshes back and forth between the coil and the store. Bigger ones slosh more slowly. Which formula gives the rate?',
    right: { why: 'Bigger L or C goes on the bottom, so it swings more slowly. A weight on a spring has a formula just like it.' },
    wrong: [
      { math: ['f = 1000 * 2 * π * sqrt(L * C)'], why: 'This makes bigger parts swing faster. Think of a long pendulum: big things swing slowly.' },
      { math: ['f = {1000|2 * π * L * C}'], why: 'The square root is missing, so the dial would be far too touchy.' },
    ],
  },
  why: 'Thousands of radio signals hit the aerial at once. The circuit only swings along with the one that matches its own rhythm.',
  T: () => 3,
  curve: (v) => dial.plot((f) => 0.02 + 0.9 / (1 + ((f - tuned(v)) / 2.2) ** 2), 60, 130, 140),
  judge: (v) => check(tuned(v), v.f, 1.2, {
    ok: 'Loud and clear.',
    low: `You're tuned to ${fmt(tuned(v), 1)} MHz. All you hear is hiss.`,
    high: `You're tuned to ${fmt(tuned(v), 1)} MHz. All you hear is hiss.`,
  }),
  box: () => [[-3.5, 0, 2], [46, 20, -5]],
  tick: () => [44, 15, 0],
  draw(k, v, s) {
    dial.draw(k);
    k.line([dial.at(v.f, 0), dial.at(v.f, 1.04)], k.pal.pen, 4);
    k.label(`${fmt(v.f)} MHz`, add(dial.at(v.f, 1.04), [0, 0.9, 0]), k.pal.pen, 16);
    // The radio, and the sound coming out of it: a clean wave if it's in tune, hiss if not.
    k.box([37, 4, 0], [11, 7, 3.4], k.pal.mark);
    k.disc([34, 4, -1.75], 2.4, '#39435f', { axis: [0, 0, -1] });
    k.disc([40, 5, -1.75], 1, k.pal.face, { axis: [0, 0, -1] });
    k.rod([41.5, 7.5, 0.8], [44.5, 15, 0.8], 0.08, k.pal.ink);
    if (s.known) { const a = 2.6 - ((Math.min(130, Math.max(60, tuned(v))) - 60) / 70) * 2.6; k.line([[40, 5, -1.9], [40 + 0.9 * Math.cos(a), 5 + 0.9 * Math.sin(a), -1.9]], k.pal.pen, 4); }
    if (!s.known || s.t === null) return;
    const good = Math.max(0, 1 - Math.abs(tuned(v) - v.f) / 4), roll = dice(Math.floor(s.t * 14) + 1);
    k.line(span(70, (u): V3 => [29 + 16 * u, 11.5 + good * 1.6 * Math.sin(u * 25 + s.t! * 9) + (1 - good) * (roll() - 0.5) * 2.2, -1]), good > 0.6 ? k.pal.y : k.pal.soft, 4);
  },
};

export const ELECTRICITY = [bulbs, fuse, paths, junctions, charge, radio];
