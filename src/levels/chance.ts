import { L, V, dice, fmt, puzzles, span, type Level, type V3, type Vals } from '../core';
import { Graph, add, arrow, check, measure } from '../scenes';

const TAU = Math.PI * 2;
const pc = (n: number, places = 0) => `${fmt(n * 100, places)}%`;
const WHOLE = { step: 1 };
const PART = { step: 0.05 };
/** How many of a set number of tries come off, spread evenly so the picture is fair. */
const share = (n: number, p: number) => Math.round(n * Math.min(1, Math.max(0, p)));
/** A fixed shuffle of 0 to n - 1. */
const shuffled = (n: number, seed: number) => {
  const roll = dice(seed), a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const bell = (x: number, σ: number) => Math.exp(-(x * x) / (2 * σ * σ)) / (σ * Math.sqrt(TAU));

// ---------------------------------------------------------------- spinner

const SPINS = 40;
const wins = new Graph({ x: [0, SPINS], y: [0, SPINS], xs: 'spins', ys: 'wins', w: 24, h: 16 });
const spinner: Level = {
  id: 'spinner', title: 'Fair spinner', branch: 'chance', stars: 1, after: 'dash', world: 'desk', curveColour: 'y', close: 0.5,
  free: ['w'],
  vars: { w: V('w', 'winning slices', '', 'y', 0, 20, WHOLE), n: V('n', 'slices in total', '', 'none', 2, 20, WHOLE) },
  mission: (v) => `This spinner has ${fmt(v.n)} equal slices. Colour in enough to win ${pc(v.P)} of the time.`,
  openMission: (v) => `Make a spinner that wins ${pc(v.P)} of the time.`,
  dragTip: 'Drag the end of the line up or down.',
  lines: [L('P', 'chance of winning', '', 'y', 'P = {w|n}', (v) => ({ n: v.P, tol: 0.02 }))],
  reading: `P is a number from 0 (never) to 1 (always). 0.25 is a quarter, which is the same as 25%.`,
  handle: { at: (v) => wins.at(SPINS, (SPINS * v.w) / v.n), set: (p, v) => ({ w: (wins.back(p)[1] / SPINS) * v.n }) },
  explore: { given: { n: 8, P: 0.25 }, answer: { w: 2 }, start: { w: 6 } },
  pool: puzzles([{ n: 10, P: 0.3 }, { w: 3 }], [{ n: 5, P: 0.8 }, { w: 4 }], [{ n: 6, P: 0.5 }, { w: 3 }], [{ n: 12, P: 0.75 }, { w: 9 }], [{ n: 20, P: 0.15 }, { w: 3 }], [{ n: 16, P: 0.25 }, { w: 4 }]),
  steps: ({ given: { n, P }, answer: { w } }) => [
    `A chance of ${fmt(P)} means that share of the slices should win.`,
    `So ${fmt(P)} = w ÷ ${n}. To undo a divide, multiply.`,
    `${fmt(P)} × ${n} = ${fmt(w)}, so w = ${fmt(w)}`,
  ],
  pick: {
    ask: 'Every slice is just as likely. Which formula gives the chance of winning?',
    right: { why: 'It is the winning slices as a share of all of them.' },
    wrong: [
      { math: ['P = {n|w}'], why: 'Upside down. This gives more than 1, and nothing can happen more than always.' },
      { math: ['P = {w|n - w}'], why: 'That compares winners with losers. Bookmakers call it the odds, and it isn\'t the chance.' },
    ],
  },
  why: 'Look how the wins wander around the line. Chance tells you what happens in the long run, not what happens next.',
  T: () => 4,
  curve: (v) => wins.plot((x) => (x * v.w) / v.n),
  judge: (v) => check(v.w / v.n, v.P, 0.02, {
    ok: 'Exactly the chance you wanted.',
    low: `That wins only ${pc(v.w / v.n)} of the time.`,
    high: `That wins ${pc(v.w / v.n)} of the time, which is too often.`,
  }),
  box: () => [[-3.5, 0, 2], [42, 21, -5]],
  tick: () => [27, 17, 0],
  draw(k, v, s) {
    wins.draw(k);
    const n = Math.max(1, v.n), at: V3 = [34, 9, 0], r = 6;
    const turn = s.t === null ? 0 : 14 * TAU * (1 - (1 - s.t / 4) ** 2);
    k.rod([34, 0, 0.8], [34, 9, 0.8], 0.4, k.pal.soft);
    for (let i = 0; i < n; i++) {
      const arc = span(8, (u): V3 => { const a = turn + ((i + u) / n) * TAU; return [at[0] + r * Math.sin(a), at[1] + r * Math.cos(a), 0]; });
      const on = s.known && i < v.w;
      k.strip(arc.map(() => at), arc, on ? k.pal.mark : k.pal.face, 1);
      k.line([at, ...arc], k.pal.ink, 2);
    }
    k.cone([34, at[1] + r + 0.6, -0.2], [0, -1, 0], 0.5, 1.4, k.pal.pen);
    k.ball([34, 9, -0.2], 0.5, k.pal.ink, { flat: true });
    if (!s.known || s.t === null) return;
    // The real spins: lucky and unlucky runs, wandering around the line.
    const roll = dice(v.w * 21 + v.n), upTo = Math.floor((s.t / 4) * SPINS);
    let got = 0;
    const pts: V3[] = [wins.at(0, 0)];
    for (let i = 1; i <= upTo; i++) { if (roll() < v.w / v.n) got++; pts.push(wins.at(i, got, 0.15)); }
    k.line(pts, k.pal.pen, 3);
    k.label(`${got} wins from ${upTo}`, [34, 1.2, -2], k.pal.pen, 16);
  },
};

// ---------------------------------------------------------------- balance

const PLANK = 4.2;
const place = (x: number) => x * 2;
const mean = (v: Vals) => (v.a + v.b + v.c + v.x) / 4;
/** A point on the plank once it has tipped by some angle. */
const tipped = (v: Vals, x: number, up: number, tilt: number): V3 => {
  const d = place(x) - place(v.m);
  return [place(v.m) + d * Math.cos(tilt) + up * Math.sin(tilt), PLANK - d * Math.sin(tilt) + up * Math.cos(tilt), 0];
};
const lean = (v: Vals) => Math.max(-0.16, Math.min(0.16, (mean(v) - v.m) * 0.09));
const balance: Level = {
  id: 'balance', title: 'Balance point', branch: 'chance', stars: 1, after: 'spinner', world: 'desk', curveColour: 'x', close: 0.6,
  free: ['x'],
  vars: {
    x: V('x_4', 'your box', 'm', 'x', 0, 20), a: V('x_1', 'box 1', 'm', 'none', 0, 20), b: V('x_2', 'box 2', 'm', 'none', 0, 20), c: V('x_3', 'box 3', 'm', 'none', 0, 20),
  },
  mission: (v) => `Three boxes are on the plank already. Where must the fourth go so that it balances on the point at ${fmt(v.m)}?`,
  openMission: (v) => `Move the boxes so the plank balances on the point at ${fmt(v.m)}.`,
  dragTip: 'Drag the yellow box along the plank.',
  lines: [L('m', 'mean', 'm', 'x', 'm = {x_1 + x_2 + x_3 + x_4|4}', (v) => ({ n: v.m, tol: 0.25 }))],
  reading: 'The mean is what people usually call the average: add everything up, then share it out equally.',
  handle: { at: (v) => [place(v.x), PLANK + 1, 0], set: (p) => ({ x: p[0] / 2 }) },
  explore: { given: { a: 2, b: 6, c: 10, m: 8 }, answer: { x: 14 }, start: { x: 4 } },
  pool: puzzles([{ a: 4, b: 8, c: 12, m: 9 }, { x: 12 }], [{ a: 3, b: 5, c: 16, m: 10 }, { x: 16 }], [{ a: 6, b: 10, c: 14, m: 11 }, { x: 14 }], [{ a: 1, b: 7, c: 16, m: 9 }, { x: 12 }], [{ a: 8, b: 11, c: 18, m: 12 }, { x: 11 }], [{ a: 5, b: 13, c: 15, m: 10 }, { x: 7 }]),
  steps: ({ given: { a, b, c, m }, answer: { x } }) => [
    `If the mean of 4 numbers is ${m}, they must add up to 4 × ${m} = ${4 * m}.`,
    `The three you have add up to ${a} + ${b} + ${c} = ${a + b + c}.`,
    `${4 * m} \u2212 ${a + b + c} = ${fmt(x)}, so x_4 = ${fmt(x)}`,
  ],
  pick: {
    ask: 'Where is the balance point of four equal boxes?',
    right: { why: 'Boxes on one side pull just as hard as boxes on the other. That point is the mean.' },
    wrong: [
      { math: ['m = x_1 + x_2 + x_3 + x_4'], why: 'That adds them up but forgets to share the total out. It would be far off the end of the plank.' },
      { math: ['m = {x_1 + x_4|2}'], why: 'That is the middle of just two of them. The other boxes have weight too.' },
    ],
  },
  why: 'One box far from the middle moves the mean a lot. That is why a single huge number can make an average misleading.',
  T: () => 2,
  curve: (v) => span(20, (u) => tipped(v, 20 * u, 0.25, lean(v))),
  judge: (v) => check(mean(v), v.m, 0.25, {
    ok: 'Perfectly balanced.',
    low: `The mean is ${fmt(mean(v))}, so the plank tips to the left.`,
    high: `The mean is ${fmt(mean(v))}, so the plank tips to the right.`,
  }),
  box: () => [[-2, 0, 3], [42, 11, -3]],
  tick: (v) => [place(v.m), 8, 0],
  draw(k, v, s) {
    const settle = s.t === null ? 0 : 1 - Math.exp(-3 * s.t) * Math.cos(5 * s.t);
    const tilt = s.known ? lean(v) * settle : 0;
    k.cone([place(v.m), PLANK / 2 - 0.1, 0], [0, 1, 0], 1.7, PLANK - 0.1, k.pal.pen);
    k.label(fmt(v.m), [place(v.m), 0.3, -2.4], k.pal.pen, 17);
    k.box(tipped(v, 10, 0.12, tilt), [41, 0.3, 2.4], '#efd3a7', { turn: [0, 0, -tilt] });
    for (let x = 0; x <= 20; x += 2) k.label(String(x), add(tipped(v, x, -0.8, tilt), [0, 0, -1.3]), k.pal.x, 13, { light: true });
    // Boxes in the same place pile up.
    const boxes: [number, string, string][] = [[v.a, k.pal.x, 'x_1'], [v.b, k.pal.x, 'x_2'], [v.c, k.pal.x, 'x_3']];
    if (s.known) boxes.push([v.x, k.pal.mark, 'x_4']);
    boxes.forEach(([x, colour, name], i) => {
      const under = boxes.slice(0, i).filter(([y]) => Math.abs(y - x) < 0.8).length;
      k.box(tipped(v, x, 1.05 + under * 1.6, tilt), [1.5, 1.5, 1.5], colour, { turn: [0, 0, -tilt] });
      k.label(name, tipped(v, x, 2.7 + under * 1.6, tilt), k.pal.ink, 19, { maths: true });
    });
    if (s.known && s.t === null) arrow(k, [place(mean(v)), 1.2, -2.4], [place(mean(v)), 2.9, -2.4], k.pal.y, 'm', [1.1, -0.8, 0]);
  },
};

// ---------------------------------------------------------------- two in a row

const square = new Graph({ x: [0, 1], y: [0, 1], xs: 'p', ys: 'q', w: 16, h: 16 });
const MARBLES = 50;
const tworow: Level = {
  id: 'tworow', title: 'Two in a row', branch: 'chance', stars: 2, after: 'balance', world: 'desk', curveColour: 'y', close: 0.4,
  free: ['q'],
  vars: { q: V('q', 'chance at gate 2', '', 'y', 0.05, 1, PART), p: V('p', 'chance at gate 1', '', 'x', 0.05, 1, PART) },
  mission: (v) => `Gate 1 lets through ${pc(v.p)} of the marbles. Set gate 2 so that ${pc(v.P)} get past both.`,
  openMission: (v) => `Set the gates so that ${pc(v.P)} of the marbles get past both.`,
  dragTip: 'Drag the corner of the rectangle up or down.',
  lines: [L('P', 'chance of passing both', '', 'none', 'P = p * q', (v) => ({ n: v.P, tol: 0.025 }))],
  reading: 'The gates don\'t affect each other. Of the marbles that pass gate 1, gate 2 lets its own share through.',
  handle: { at: (v) => square.at(v.p, v.q), set: (p) => ({ q: square.back(p)[1] }) },
  explore: { given: { p: 0.5, P: 0.4 }, answer: { q: 0.8 }, start: { q: 1 } },
  pool: puzzles([{ p: 0.8, P: 0.4 }, { q: 0.5 }], [{ p: 0.6, P: 0.3 }, { q: 0.5 }], [{ p: 0.5, P: 0.35 }, { q: 0.7 }], [{ p: 0.9, P: 0.54 }, { q: 0.6 }], [{ p: 0.4, P: 0.1 }, { q: 0.25 }], [{ p: 0.7, P: 0.63 }, { q: 0.9 }]),
  steps: ({ given: { p, P }, answer: { q } }) => [
    `Think of 100 marbles. After gate 1 there are ${fmt(p * 100)} left.`,
    `${fmt(P * 100)} of those ${fmt(p * 100)} have to get past gate 2. As a formula, ${fmt(P)} = ${fmt(p)} × q.`,
    `${fmt(P)} ÷ ${fmt(p)} = ${fmt(q)}, so q = ${fmt(q)}`,
  ],
  pick: {
    ask: 'A marble has to pass gate 1 and then gate 2. Which formula gives the chance of passing both?',
    right: { why: 'You take a share of a share, and that means multiplying. The answer is smaller than either chance.' },
    wrong: [
      { math: ['P = p + q'], why: 'Adding makes it more likely to pass two gates than one. Two good chances would even add up to more than 1.' },
      { math: ['P = {p + q|2}'], why: 'Halfway between the two is too much. Some marbles are already stopped before they reach gate 2.' },
    ],
  },
  why: 'Look at the rectangle: its sides are the two chances, and its area is the chance of both.',
  T: () => 5,
  curve: (v) => [...span(20, (u) => square.at(v.p * u, v.q)), ...span(20, (u) => square.at(v.p, v.q * (1 - u)))],
  judge: (v) => check(v.p * v.q, v.P, 0.025, {
    ok: `${pc(v.p * v.q)} got past both gates.`,
    low: `Only ${pc(v.p * v.q)} got past both gates.`,
    high: `${pc(v.p * v.q)} got past both gates, which is too many.`,
  }),
  box: () => [[-3.5, 0, 2], [44, 21, -6]],
  tick: () => [42, 6, 0],
  draw(k, v, s) {
    square.draw(k);
    if (s.known) k.strip([square.at(0, 0), square.at(v.p, 0)], [square.at(0, v.q), square.at(v.p, v.q)], k.pal.y, 0.3);
    if (s.known) k.label(`area ${fmt(v.p * v.q)}`, square.at(v.p / 2, v.q / 2), k.pal.ink, 15);
    const G1 = 28, G2 = 36, one = share(MARBLES, v.p), two = share(MARBLES, v.p * v.q);
    for (const [x, sym, c] of [[G1, 'p', k.pal.x], [G2, 'q', k.pal.y]] as const) {
      for (const z of [-4.5, 4.5]) k.rod([x, 0, z], [x, 5, z], 0.25, c);
      k.box([x, 5, 0], [0.5, 0.5, 9.5], c);
      k.label(sym, [x, 6.6, 0], c, 23, { maths: true });
    }
    const order = shuffled(MARBLES, 3);
    for (let i = 0; i < MARBLES; i++) {
      const rank = order[i], z = ((i % 10) - 4.5) * 0.85, row = Math.floor(i / 10);
      const from = 25.5 - row * 0.95;
      const end = !s.known ? from : rank < two ? 42.5 - row * 0.95 : rank < one ? G2 - 1 - row * 0.3 : G1 - 1 - row * 0.3;
      const x = s.t === null ? from : Math.min(end, from + Math.max(0, s.t - row * 0.25) * 6);
      k.ball([x, 0.42, z], 0.42, rank < two && x > G2 ? k.pal.y : k.pal.pen);
    }
  },
};

// ---------------------------------------------------------------- at least one

const tries = new Graph({ x: [0, 16], y: [0, 1], xs: 'n', ys: 'P', xl: 'throws', yl: 'chance of at least one hit', h: 14, side: 6 });
const some = (p: number, n: number) => 1 - (1 - p) ** n;
const atleast: Level = {
  id: 'atleast', title: 'At least one', branch: 'chance', stars: 2, after: 'tworow', world: 'desk', curveColour: 'y', close: 0.6,
  free: ['n'],
  vars: { n: V('n', 'number of throws', '', 'x', 1, 16, WHOLE), p: V('p', 'chance of each throw', '', 'none', 0.05, 0.9, PART) },
  mission: (v) => `Each throw hits ${pc(v.p)} of the time. What's the fewest throws that give you at least a ${pc(v.P)} chance of a hit?`,
  openMission: (v) => `Use as few throws as you can to get at least a ${pc(v.P)} chance of a hit.`,
  dragTip: 'Drag the end of the curve along to add more throws.',
  lines: [L('P', 'chance of at least one hit', '', 'y', 'P = 1 - (1 - p)^n', (v) => ({ n: v.P, over: true }))],
  reading: '1 \u2212 p is the chance of missing. Raise it to the power n for missing every single time, then take that away from 1.',
  handle: { at: (v) => tries.at(v.n, some(v.p, v.n)), set: (p) => ({ n: tries.back(p)[0] }) },
  explore: { given: { p: 0.5, P: 0.9 }, answer: { n: 4 }, start: { n: 1 } },
  pool: puzzles([{ p: 0.3, P: 0.9 }, { n: 7 }], [{ p: 0.2, P: 0.8 }, { n: 8 }], [{ p: 0.4, P: 0.95 }, { n: 6 }], [{ p: 0.25, P: 0.75 }, { n: 5 }], [{ p: 0.1, P: 0.5 }, { n: 7 }], [{ p: 0.35, P: 0.9 }, { n: 6 }]),
  steps: ({ given: { p, P }, answer: { n } }) => [
    `Look at missing instead. Each throw misses with chance 1 \u2212 ${fmt(p)} = ${fmt(1 - p)}.`,
    `Missing every time has to be ${fmt(1 - P)} or less. Keep multiplying by ${fmt(1 - p)}: ${Array.from({ length: Math.min(3, n - 1) }, (_, i) => fmt((1 - p) ** (i + 1), 3)).join(', ')}…`,
    `After ${n} throws it is ${fmt((1 - p) ** n, 3)}, which is low enough for the first time. n = ${fmt(n)}`,
  ],
  pick: {
    ask: 'How likely are you to hit at least once in n throws?',
    right: { why: 'The only way to fail is to miss every time. Work that out and take it away from 1.' },
    wrong: [
      { math: ['P = n * p'], why: 'Try 3 throws at 50% each: this says 150%. Chances don\'t just add up.' },
      { math: ['P = p^n'], why: 'That is the chance of hitting every single time, which is much harder.' },
    ],
  },
  why: '"At least one" questions are nearly always easier backwards. Work out the chance of none, then take it from 1.',
  T: () => 3,
  curve: (v) => tries.plot((x) => some(v.p, x), 0, v.n),
  judge(v) {
    const got = some(v.p, v.n);
    if (got < v.P) return { ok: false, text: `${fmt(v.n)} throw${v.n === 1 ? '' : 's'} only give a ${pc(got)} chance. You need more.`, gap: { from: tries.at(v.n, got), to: tries.at(v.n, v.P), label: `${pc(v.P - got)} short` } };
    if (v.n > 1 && some(v.p, v.n - 1) >= v.P) return { ok: false, text: `That's a ${pc(got)} chance, but you could do it with fewer throws.` };
    return { ok: true, text: `${fmt(v.n)} throws give a ${pc(got)} chance, and one fewer wouldn't be enough.` };
  },
  box: () => tries.box(12),
  tick: (v) => add(tries.at(v.n, v.P), [2, 1.5, 0]),
  draw(k, v, s) {
    tries.draw(k);
    tries.goalY(k, v.P, pc(v.P));
    if (!s.known) return;
    for (let i = 1; i <= v.n; i++) k.ball(tries.at(i, some(v.p, i)), 0.3, k.pal.ink, { flat: true });
    // Throws at a row of tins. A hit knocks one over.
    const roll = dice(v.p * 50 + 4), done = s.t === null ? 0 : (s.t / 3) * v.n;
    for (let i = 0; i < v.n; i++) {
      const hit = roll() < v.p, x = 2 + i * 2, fell = hit && i < done;
      if (fell) k.rod([x - 0.8, 0.5, 0.5], [x + 0.8, 0.5, 0.5], 0.5, k.pal.y);
      else k.rod([x, 0, 0], [x, 1.7, 0], 0.5, k.pal.face);
      const u = Math.min(1, Math.max(0, done - i));
      if (u > 0 && u < 1) k.ball([x, 0.8 + 3 * u * (1 - u), -4 + 4 * u + (hit ? 0 : u)], 0.35, k.pal.pen);
      else if (u === 0) k.ball([x, 0.35, -4], 0.35, k.pal.pen);
    }
  },
};

// ---------------------------------------------------------------- pegs

const choose = (n: number, k: number) => { let out = 1; for (let j = 1; j <= k; j++) out = (out * (n - k + j)) / j; return k > n ? 0 : out; };
const binom = (n: number, k: number, p: number) => choose(n, k) * p ** k * (1 - p) ** (n - k);
const BIN = 3, HIGH = 22, FLOOR = 9.5;
const binX = (k: number) => 3 + BIN * k;
const DROPS = 200;
/** Where every ball went: which way it bounced at each row of pegs. */
const drops = (n: number, p: number) => {
  const roll = dice(n * 10 + p * 7);
  return Array.from({ length: DROPS }, () => Array.from({ length: n }, () => (roll() < p ? 1 : 0)));
};
const pegs: Level = {
  id: 'pegs', title: 'Peg board', branch: 'chance', stars: 3, after: 'atleast', world: 'desk', curveColour: 'y', close: 0.5,
  free: ['k'],
  vars: { k: V('k', 'your bin', '', 'x', 0, 10, WHOLE), n: V('n', 'rows of pegs', '', 'none', 2, 10, WHOLE), p: V('p', 'chance of bouncing right', '', 'none', 0.05, 0.95, PART) },
  mission: (v) => `A ball bounces off ${fmt(v.n)} rows of pegs, going right ${pc(v.p)} of the time. Which bin should catch ${pc(v.P, 1)} of the balls?`,
  openMission: (v) => `Put the cup under a bin that should catch ${pc(v.P, 1)} of the balls.`,
  dragTip: 'Drag the cup to a different bin.',
  lines: [L('P', 'share of the balls', '', 'y', 'P = C(n, k) * p^k * (1 - p)^(n - k)', (v) => ({ n: v.P, tol: 0.012 }))],
  reading: 'n over k in tall brackets is said "n choose k". It counts the different routes to bin k. The rest is the chance of any one of those routes.',
  handle: { at: (v) => [binX(v.k), 0.8, 0], set: (p) => ({ k: (p[0] - 3) / BIN }) },
  explore: { given: { n: 5, p: 0.6, P: 0.346 }, answer: { k: 3 }, start: { k: 0 } },
  pool: puzzles([{ n: 6, p: 0.5, P: 0.313 }, { k: 3 }], [{ n: 4, p: 0.25, P: 0.422 }, { k: 1 }], [{ n: 8, p: 0.75, P: 0.311 }, { k: 6 }], [{ n: 6, p: 0.7, P: 0.324 }, { k: 4 }], [{ n: 5, p: 0.2, P: 0.205 }, { k: 2 }], [{ n: 7, p: 0.4, P: 0.261 }, { k: 2 }]),
  steps: ({ given: { n, p, P }, answer: { k } }) => {
    const best = Math.round(n * p);
    return [
      `The fullest bin is always near n × p = ${n} × ${fmt(p)} = ${fmt(n * p)}, so start looking around there.`,
      `Try k = ${best}. There are ${fmt(choose(n, best))} routes, each with chance ${fmt(p)}^${best} × ${fmt(1 - p)}^${n - best} = ${fmt(p ** best * (1 - p) ** (n - best), 4)}. That makes ${fmt(binom(n, best, p), 3)}.`,
      `${best === k ? 'That matches' : `The bin next to it gives ${fmt(P, 3)}, which matches`}, so k = ${fmt(k)}`,
    ];
  },
  pick: {
    ask: 'To land in bin k, a ball must bounce right exactly k times. Which formula gives the chance?',
    right: { why: 'k bounces right, the rest left, multiplied by the number of different orders they can come in.' },
    wrong: [
      { math: ['P = p^k * (1 - p)^(n - k)'], why: 'That is the chance of just one route, such as right-right-left. Lots of routes end in the same bin.' },
      { math: ['P = C(n, k) * p^k'], why: 'That forgets the bounces to the left. The ball has to go left n − k times as well.' },
    ],
  },
  why: 'Every bounce is random, but together they make the same hill every time. That hill is called the bell curve.',
  T: () => 7,
  curve(v) {
    // The hill, with a dip down to the cup so the chosen bin is part of the shape.
    return Array.from({ length: v.n + 1 }, (_, i): V3[] => {
      const top: V3 = [binX(i), HIGH * binom(v.n, i, v.p), -1];
      return i === v.k ? [top, [binX(i), 0, -1], top] : [top];
    }).flat();
  },
  judge(v) {
    const got = binom(v.n, v.k, v.p);
    if (Math.abs(got - v.P) <= 0.012) return { ok: true, text: `Bin ${fmt(v.k)} should catch ${pc(got, 1)}, and it's close to that already.` };
    return { ok: false, text: v.k > v.n ? `There is no bin ${fmt(v.k)}. The last one is ${fmt(v.n)}.` : `Bin ${fmt(v.k)} only catches about ${pc(got, 1)} of the balls. You're after ${pc(v.P, 1)}.`.replace('only ', got < v.P ? 'only ' : '') };
  },

  box: (v) => [[0, 0, 1], [binX(v.n) + 3, FLOOR + v.n * 1.7 + 3, -2.5]],
  view: [-0.12, 0.12, -1],
  tick: (v) => [binX(v.k), 5, -2],
  draw(k, v, s) {
    const n = v.n, wide = binX(n) + 3, mid = binX(n / 2), top = FLOOR + n * 1.7 + 1;
    k.page(0, 0, Math.ceil(wide), Math.ceil(top + 2), 0.7);
    for (let i = 0; i <= n + 1; i++) k.rod([binX(i) - BIN / 2, 0, 0], [binX(i) - BIN / 2, 8, 0], 0.09, k.pal.soft);
    for (let i = 0; i <= n; i++) k.label(String(i), [binX(i), -0.7, -1], k.pal.x, 15);
    const rowY = (j: number) => top - 1 - j * 1.7;
    for (let j = 0; j < n; j++) for (let i = 0; i <= j; i++) k.rod([mid + (i - j / 2) * BIN, rowY(j) - 0.5, 0.6], [mid + (i - j / 2) * BIN, rowY(j) - 0.5, -0.5], 0.22, k.pal.ink);
    k.cone([mid, top + 1.1, 0], [0, -1, 0], 1.3, 1.8, k.pal.mark);
    if (s.known && v.k <= n) {
      k.line([[binX(v.k) - 1.2, 1.6, -0.9], [binX(v.k) - 1, 0.05, -0.9], [binX(v.k) + 1, 0.05, -0.9], [binX(v.k) + 1.2, 1.6, -0.9]], k.pal.pen, 5);
      k.label('k', [binX(v.k), -2, -1], k.pal.pen, 21, { maths: true });
    }
    if (s.t === null || !s.known) return;
    const all = drops(n, v.p), fall = 1.3, rate = DROPS / (7 - fall);
    const count = new Array(n + 1).fill(0);
    all.forEach((way, i) => {
      const u = (s.t! - i / rate) / fall;
      if (u >= 1) { count[way.reduce((a: number, b) => a + b, 0)]++; return; }
      if (u <= 0) return;
      const at = u * (n + 2.5), j = Math.min(n, Math.floor(at));
      const right = way.slice(0, j).reduce((a: number, b) => a + b, 0), next = j < n ? right + way[j] : right;
      const f = Math.min(1, at - j), x0 = mid + (right - j / 2) * BIN, x1 = j < n ? mid + (next - (j + 1) / 2) * BIN : x0;
      const y = j < n ? rowY(j) + 0.35 * Math.sin(Math.PI * f) - f * 1.7 : rowY(n) - (at - n) * (rowY(n) / 2.5);
      k.ball([x0 + (x1 - x0) * f, Math.max(0.3, y), 0], 0.3, k.pal.pen);
    });
    count.forEach((c, i) => { if (c) k.box([binX(i), (HIGH * c) / DROPS / 2, 0], [BIN - 0.4, (HIGH * c) / DROPS, 1], i === v.k ? k.pal.mark : k.pal.water); });
  },
};

// ---------------------------------------------------------------- spread

const hill = new Graph({ x: [-10, 10], y: [0, 0.5], xs: 'bins', ys: 'P', yl: 'share of the balls', h: 16 });
const spreadOf = (v: Vals) => Math.sqrt(v.n * v.p * (1 - v.p));
const spread: Level = {
  id: 'spread', title: 'Wide or narrow', branch: 'chance', stars: 3, after: 'pegs', world: 'desk', curveColour: 'y', close: 0.45,
  free: ['n'],
  vars: { n: V('n', 'rows of pegs', '', 'none', 2, 60, WHOLE), p: V('p', 'chance of bouncing right', '', 'none', 0.05, 0.95, PART) },
  mission: (v) => `Balls bounce right ${pc(v.p)} of the time. How many rows of pegs make them spread ${fmt(v.σ)} bins either side of the middle?`,
  openMission: (v) => `Make the balls spread ${fmt(v.σ)} bins either side of the middle.`,
  dragTip: 'Drag the edge of the hill to make it wider or narrower.',
  lines: [L('σ', 'spread (standard deviation)', 'bins', 'x', 'σ = sqrt(n * p * (1 - p))', (v) => ({ n: v.σ, tol: 0.08 }))],
  reading: 'σ is a Greek s, said "sigma". About two thirds of the balls land within one σ of the middle, and nearly all of them within two.',
  handle: { at: (v) => hill.at(spreadOf(v), bell(spreadOf(v), spreadOf(v))), set: (p, v) => ({ n: hill.back(p)[0] ** 2 / (v.p * (1 - v.p)) }) },
  explore: { given: { p: 0.5, σ: 2 }, answer: { n: 16 }, start: { n: 50 } },
  pool: puzzles([{ p: 0.5, σ: 1.5 }, { n: 9 }], [{ p: 0.5, σ: 2.5 }, { n: 25 }], [{ p: 0.2, σ: 2 }, { n: 25 }], [{ p: 0.8, σ: 2.4 }, { n: 36 }], [{ p: 0.1, σ: 1.5 }, { n: 25 }], [{ p: 0.2, σ: 1.6 }, { n: 16 }]),
  steps: ({ given: { p, σ }, answer: { n } }) => [
    `Square both sides to lose the root: ${fmt(σ)}² = ${fmt(σ * σ)}.`,
    `p × (1 \u2212 p) = ${fmt(p)} × ${fmt(1 - p)} = ${fmt(p * (1 - p))}, so ${fmt(σ * σ)} = n × ${fmt(p * (1 - p))}.`,
    `${fmt(σ * σ)} ÷ ${fmt(p * (1 - p))} = ${fmt(n)}, so n = ${fmt(n)}`,
  ],
  pick: {
    ask: 'More rows of pegs spread the balls out more, but not by as much as you\'d think. Which formula gives the spread?',
    right: { why: 'The square root is there because lefts and rights partly cancel out. Four times the rows only doubles the spread.' },
    wrong: [
      { math: ['σ = n * p'], why: 'That tells you where the middle of the hill is, not how wide it is.' },
      { math: ['σ = n * p * (1 - p)'], why: 'So close. This is called the variance, and it is σ². You still need the square root.' },
    ],
  },
  why: 'Exam marks, heights and measuring mistakes all make this hill. σ is how people describe its width.',
  T: () => 3,
  curve: (v) => hill.plot((x) => bell(x, spreadOf(v)), -10, 10, 120),
  judge: (v) => check(spreadOf(v), v.σ, 0.08, {
    ok: `A spread of ${fmt(spreadOf(v))} bins.`,
    low: `The spread is only ${fmt(spreadOf(v))} bins. The hill is too narrow.`,
    high: `The spread is ${fmt(spreadOf(v))} bins. The hill is too wide.`,
  }),
  box: () => hill.box(5),
  tick: () => hill.at(6, 0.35),
  draw(k, v, s) {
    hill.draw(k);
    for (const x of [-v.σ, v.σ]) { k.line([hill.at(x, 0), hill.at(x, 0.42)], k.pal.pen, 3); k.label(fmt(x), hill.at(x, 0.45), k.pal.pen, 15); }
    if (!s.known) return;
    const σ = spreadOf(v);
    measure(k, hill.at(0, 0.02, 0.4), hill.at(σ, 0.02, 0.4), 'σ', k.pal.x, [0, 0.4, 0], [0, 1, 0]);
    if (s.t === null) return;
    // Bars that settle onto the curve as more balls land.
    const roll = dice(v.n + v.p * 9), landed = Math.floor((s.t / 3) * 400) + 1, bars = new Map<number, number>();
    for (let i = 0; i < landed; i++) {
      let r = 0;
      for (let j = 0; j < v.n; j++) if (roll() < v.p) r++;
      const at = Math.round(r - v.n * v.p);
      bars.set(at, (bars.get(at) ?? 0) + 1);
    }
    bars.forEach((c, x) => {
      if (Math.abs(x) > 9) return;
      const a = hill.at(x - 0.42, 0), b = hill.at(x + 0.42, Math.min(0.5, c / landed));
      k.box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2] - 0.6], [b[0] - a[0], b[1] - a[1], 1], k.pal.water);
    });
  },
};

// ---------------------------------------------------------------- change your mind

const belief = (v: Vals, f = v.f) => (v.p * v.h) / (v.p * v.h + (1 - v.p) * f);
const trust = new Graph({ x: [0, 0.6], y: [0, 1], xs: 'f', ys: 'P', xl: 'false alarms', yl: 'chance the beep is right', w: 20, h: 16 });
const bayes: Level = {
  id: 'bayes', title: 'Change your mind', branch: 'chance', stars: 4, after: 'spread', world: 'desk', curveColour: 'y', close: 0.5,
  free: ['f'],
  vars: {
    f: V('f', 'false alarms', '', 'x', 0, 0.6, { step: 0.01 }), p: V('p', 'boxes with treasure', '', 'none', 0.05, 0.95, PART), h: V('h', 'treasure that beeps', '', 'none', 0.1, 1, PART),
  },
  mission: (v) => `${pc(v.p)} of the boxes hold treasure, and the detector beeps at ${pc(v.h)} of those. How rarely must it beep at empty boxes, so that a beep means treasure ${pc(v.P)} of the time?`,
  openMission: (v) => `Set up the detector so that a beep means treasure ${pc(v.P)} of the time.`,
  dragTip: 'Drag the end of the curve left or right to change the false alarms.',
  lines: [L('P', 'chance of treasure after a beep', '', 'y', 'P = {p * h|p * h + (1 - p) * f}', (v) => ({ n: v.P, tol: 0.03 }))],
  reading: 'The top is the beeps that are right. The bottom is every beep, right or wrong. In books this is P(A|B) = P(B|A) × P(A) ÷ P(B), called Bayes\' rule.',
  handle: { at: (v) => trust.at(v.f, belief(v)), set: (p) => ({ f: trust.back(p)[0] }) },
  explore: { given: { p: 0.1, h: 0.9, P: 0.5 }, answer: { f: 0.1 }, start: { f: 0.5 } },
  pool: puzzles([{ p: 0.2, h: 0.8, P: 0.67 }, { f: 0.1 }], [{ p: 0.3, h: 0.7, P: 0.75 }, { f: 0.1 }], [{ p: 0.25, h: 0.9, P: 0.6 }, { f: 0.2 }], [{ p: 0.4, h: 0.9, P: 0.75 }, { f: 0.2 }], [{ p: 0.2, h: 0.9, P: 0.6 }, { f: 0.15 }], [{ p: 0.1, h: 0.8, P: 0.4 }, { f: 0.13 }]),
  steps: ({ given: { p, h, P }, answer: { f } }) => {
    const right = p * h, every = right / P;
    return [
      `Start with the beeps that are right: ${fmt(p)} × ${fmt(h)} = ${fmt(right, 3)}.`,
      `They must be ${fmt(P)} of all the beeps, so all the beeps come to ${fmt(right, 3)} ÷ ${fmt(P)} = ${fmt(every, 3)}. That leaves ${fmt(every, 3)} \u2212 ${fmt(right, 3)} = ${fmt(every - right, 3)} for false alarms.`,
      `Those come from the ${fmt(1 - p)} that are empty: ${fmt(every - right, 3)} ÷ ${fmt(1 - p)} = ${fmt(f)}, so f = ${fmt(f)}`,
    ];
  },
  pick: {
    ask: 'The detector beeps. Which formula gives the chance that there really is treasure?',
    right: { why: 'Count the beeps that are right, and divide by all the beeps there are.' },
    wrong: [
      { math: ['P = h'], why: 'That is how often treasure makes it beep. You want it the other way round: how often a beep means treasure.' },
      { math: ['P = {h|h + f}'], why: 'This forgets how rare treasure is. If most boxes are empty, even a few false alarms add up to a lot.' },
    ],
  },
  why: 'When something is rare, most alarms are false, even with a good detector. Doctors have to think about this with every test.',
  T: () => 3,
  curve: (v) => trust.plot((f) => belief(v, f), 0, Math.max(0.005, v.f)),
  judge: (v) => check(belief(v), v.P, 0.03, {
    ok: `A beep now means treasure ${pc(belief(v))} of the time.`,
    low: `A beep only means treasure ${pc(belief(v))} of the time. There are too many false alarms.`,
    high: `A beep means treasure ${pc(belief(v))} of the time. That's even better than you were asked for, and detectors that good cost more.`,
  }, (n) => trust.at(v.f, n)),
  box: () => [[-3.5, 0, 6], [46, 21, -8]],
  view: [-0.1, 0.45, -1],
  tick: (v) => add(trust.at(v.f, v.P), [2, 2, 0]),
  draw(k, v, s) {
    trust.draw(k);
    trust.goalY(k, v.P, fmt(v.P));
    const full = share(100, v.p), beepRight = share(full, v.h), beepWrong = share(100 - full, v.f);
    const order = shuffled(100, 5);
    let right = 0, wrong = 0;
    for (let i = 0; i < 100; i++) {
      const rank = order[i], gold = rank < full, col = i % 10, row = Math.floor(i / 10);
      const beep = s.known && (gold ? rank < beepRight : rank - full < beepWrong);
      const swept = s.t === null || col < (s.t / 3) * 10.5;
      const on = beep && swept;
      if (on) gold ? right++ : wrong++;
      k.box([26 + col * 1.9, on ? 1.3 : 0.55, 4 - row * 1.25], [1.5, 1.1, 0.95], on ? (gold ? k.pal.y : k.pal.pen) : gold ? k.pal.mark : k.pal.face);
    }
    if (s.known) k.label(`${right} right, ${wrong} false`, [35, 4.5, 4], k.pal.ink, 16);
    if (s.t !== null) k.line([[25 + (s.t / 3) * 20, 2.6, 5], [25 + (s.t / 3) * 20, 2.6, -8.5]], k.pal.x, 4);
  },
};

// ---------------------------------------------------------------- how sure are you

const doubt = new Graph({ x: [0, 160], y: [0, 10], xs: 'n', ys: 'E', xl: 'throws measured', yl: 'could be out by (cm)', h: 13, side: 9 });
const err = (v: Vals, n = v.n) => (1.96 * v.σ) / Math.sqrt(n);
const sure: Level = {
  id: 'sure', title: 'How sure are you?', branch: 'chance', stars: 5, after: 'bayes', world: 'desk', curveColour: 'y', close: 0.5,
  free: ['n'],
  vars: { n: V('n', 'throws measured', '', 'x', 2, 160, WHOLE), σ: V('σ', 'spread of the throws', 'cm', 'none', 1, 12) },
  mission: (v) => `Someone hides the target and throws at it. Their throws spread by ${fmt(v.σ)} cm. How many must you measure to find the target to within ${fmt(v.E)} cm?`,
  openMission: (v) => `Find the hidden target to within ${fmt(v.E)} cm.`,
  dragTip: 'Drag the end of the curve along to measure more throws.',
  lines: [L('E', 'how far out you could be', 'cm', 'y', 'E = {1.96 * σ|sqrt(n)}', (v) => ({ n: v.E, tol: v.E * 0.05 }))],
  reading: 'Your best guess is the mean of the throws. 1.96 makes you 95% sure: 19 times out of 20 the real target is within E of your guess.',
  handle: { at: (v) => doubt.at(v.n, err(v)), set: (p) => ({ n: doubt.back(p)[0] }) },
  explore: { given: { σ: 5, E: 1.96 }, answer: { n: 25 }, start: { n: 6 } },
  pool: puzzles([{ σ: 10, E: 1.96 }, { n: 100 }], [{ σ: 4, E: 0.98 }, { n: 64 }], [{ σ: 6, E: 1.96 }, { n: 36 }], [{ σ: 5, E: 0.98 }, { n: 100 }], [{ σ: 8, E: 1.96 }, { n: 64 }], [{ σ: 7, E: 1.96 }, { n: 49 }]),
  steps: ({ given: { σ, E }, answer: { n } }) => [
    `The top is 1.96 × ${fmt(σ)} = ${fmt(1.96 * σ)}.`,
    `So √n = ${fmt(1.96 * σ)} ÷ ${fmt(E)} = ${fmt((1.96 * σ) / E)}. To undo a root, square it.`,
    `${fmt((1.96 * σ) / E)}² = ${fmt(n)}, so n = ${fmt(n)}`,
  ],
  pick: {
    ask: 'The more throws you measure, the closer your guess gets. Which formula tells you how far out you could be?',
    right: { why: 'High throws and low throws cancel out, but slowly. To be twice as sure you need 4 times as many.' },
    wrong: [
      { math: ['E = {1.96 * σ|n}'], why: 'If only! This says doubling the throws halves the error. It really takes 4 times as many.' },
      { math: ['E = 1.96 * σ'], why: 'That is how far out one throw could be. Taking the mean of lots of throws does much better.' },
    ],
  },
  why: 'Opinion polls ask about 1,000 people because of this formula. That gets them to within about 3%, and asking 4,000 would only halve it.',
  T: () => 3,
  curve: (v) => doubt.plot((n) => err(v, n), Math.min(v.n - 0.5, Math.max(1, ((1.96 * v.σ) / 10.8) ** 2)), v.n),
  judge: (v) => check(err(v), v.E, v.E * 0.05, {
    ok: `Your guess is within ${fmt(err(v))} cm, 19 times out of 20.`,
    low: `That gets you within ${fmt(err(v))} cm. It works, but you measured more throws than you needed.`,
    high: `With only ${fmt(v.n)} throws you could still be ${fmt(err(v))} cm out. Measure more.`,
  }, (n) => doubt.at(v.n, n)),
  box: () => doubt.box(15),
  tick: (v) => add(doubt.at(v.n, v.E), [2, 1.5, 0]),
  draw(k, v, s) {
    doubt.draw(k);
    doubt.goalY(k, v.E, `${fmt(v.E)} cm`);
    // Throws scattered on the floor, with the band where the target could be.
    const mid = 17, to = (cm: number) => mid + Math.max(-17, Math.min(17, cm * 0.7));
    k.line([[0, 0.05, 0], [34, 0.05, 0]], k.pal.x, 2);
    k.label('?', [mid, 1.2, 3.4], k.pal.pen, 24);
    if (!s.known) return;
    const n = s.t === null ? v.n : Math.max(2, Math.round((s.t / 3) * v.n)), roll = dice(11);
    for (let i = 0; i < n; i++) {
      const z = Math.sqrt(-2 * Math.log(roll() + 1e-6)) * Math.cos(TAU * roll());
      k.disc([to(z * v.σ), 0.06, -4 + roll() * 7], 0.22, k.pal.ink);
    }
    const E = err(v, n);
    k.strip([[to(-E), 0.04, 3.4], [to(E), 0.04, 3.4]], [[to(-E), 0.04, -4.6], [to(E), 0.04, -4.6]], k.pal.y, 0.4);
    measure(k, [mid, 0.1, -5.4], [to(E), 0.1, -5.4], 'E', k.pal.y);
    doubt.drop(k, n, E);
  },
};

export const CHANCE = [spinner, balance, tworow, atleast, pegs, spread, bayes, sure];
