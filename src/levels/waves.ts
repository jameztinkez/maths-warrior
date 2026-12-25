import { L, V, fmt, metres, puzzles, span, type Kit, type Level, type Show, type V3, type Vals, type Verdict } from '../core';
import { add, check, floorScale, measure, plane } from '../scenes';

const RAD = Math.PI / 180;
const sin = (deg: number) => Math.sin(deg * RAD);
const cos = (deg: number) => Math.cos(deg * RAD);
const COURSE = 40;
const AIR = 2; // how high the plane flies
const PENCIL = 0.6;

const AMP = V('A', 'swing (amplitude)', 'm', 'z', 1, 9);
const LAM = V('λ', 'wavelength (lambda)', 'm', 'x', 8, 40);
const PROBE = V('x', 'how far along', 'm', 'x', 0, 40, { probe: true });

interface Ring { x: number; z: number }

/** Everything the flying levels share. `side` is where the plane is, `rings` is where it should be. */
function slalom(side: (v: Vals, x: number) => number, rings: (v: Vals) => Ring[], tol: number, pencils = true) {
  const far = COURSE + 4;
  const judge = (v: Vals): Verdict => {
    const list = rings(v);
    for (const r of list) {
      const z = side(v, r.x);
      if (pencils && Math.abs(z) < PENCIL + 0.35 && Math.abs(r.z) > PENCIL + 0.5) {
        return { ok: false, stopT: (r.x - 0.6) / 10, text: `Hit the pencil at ${metres(r.x)}. You were only ${metres(Math.abs(z))} to the side, and the ring is at ${metres(Math.abs(r.z))}.` };
      }
    }
    const miss = list.find((r) => Math.abs(side(v, r.x) - r.z) > tol);
    if (!miss) return { ok: true, text: `Through all ${list.length} rings.` };
    const z = side(v, miss.x);
    return {
      ok: false,
      text: z * miss.z < 0
        ? `Missed the ring at ${metres(miss.x)}. You were on the wrong side of the pencil.`
        : `Missed the ring at ${metres(miss.x)}. You swung ${metres(Math.abs(z))}, and the ring is at ${metres(Math.abs(miss.z))}.`,
    };
  };
  return {
    world: 'desk' as const, clock: true, curveColour: 'z' as const, close: 0.6,
    T: () => far / 10,
    curve: (v: Vals): V3[] => span(160, (s) => [far * s, AIR, side(v, far * s)]),
    judge,
    box: (v: Vals): [V3, V3] => { const w = Math.max(...rings(v).map((r) => Math.abs(r.z)), 4); return [[-2.5, 0, w + 1.5], [COURSE + 2.5, 3.5, -w - 2.5]]; },
    view: [-0.1, 1, -0.75] as V3,
    tick: (): V3 => [COURSE, 5, 0],
    chase: (v: Vals, t: number) => { const x = 10 * t, z = side(v, x); return { eye: [x - 13, 7.5, z * 0.5] as V3, look: [x + 7, 1.5, z * 0.4] as V3 }; },
    draw(k: Kit, v: Vals, s: Show) {
      const list = rings(v), w = Math.max(...list.map((r) => Math.abs(r.z)), 4);
      floorScale(k, COURSE, -w - 2.6);
      k.line([[0, 0.05, -w - 1.5], [0, 0.05, w + 1.5]], k.pal.z, 2);
      for (const [z, name] of [[w, 'left'], [-w, 'right']] as const) k.label(`${fmt(w)} ${name}`, [-1.4, 0, z], k.pal.z, 14, { light: true });
      const done = s.t === null ? -1 : 10 * s.t;
      for (const r of list) {
        if (pencils) {
          k.rod([r.x, 0, 0], [r.x, 4.6, 0], PENCIL, '#f0c02c');
          k.cone([r.x, 5.2, 0], [0, 1, 0], PENCIL, 1.2, '#efd3a7');
          k.cone([r.x, 5.62, 0], [0, 1, 0], PENCIL * 0.32, 0.42, '#17213f');
        }
        const hit = done >= r.x && Math.abs(side(v, r.x) - r.z) <= tol;
        k.ring([r.x, AIR, r.z], [1, 0, 0], Math.max(0.8, tol * 1.3), 0.16, hit ? k.pal.y : k.pal.pen);
        k.rod([r.x, 0, r.z], [r.x, AIR - Math.max(0.8, tol * 1.3), r.z], 0.07, k.pal.ink);
        k.label(`${fmt(r.x)} m`, [r.x, 4.3, r.z], k.pal.pen, 15);
      }
      const x = done < 0 ? 0 : done;
      plane(k, [x, AIR, s.known ? side(v, x) : 0], s.known ? [1, 0, (side(v, x + 0.2) - side(v, x)) / 0.2] : [1, 0, 0]);
      if (!s.known || v.x === undefined) return;
      const z = side(v, v.x);
      k.ball([v.x, AIR, z], 0.42, k.pal.ink, { flat: true });
      k.line([[v.x, AIR, z], [v.x, 0.08, 0]], k.pal.ink, 1.5);
    },
  };
}
/** The top and bottom of every wave, starting from the first top. */
const turns = (first: number, len: number, to = COURSE) => {
  const out: number[] = [];
  for (let x = first; x <= to + 1e-9; x += len / 2) if (x > 0.4) out.push(x);
  return out;
};
const list = (xs: number[]) => `${xs.slice(0, -1).map((x) => fmt(x)).join(', ')} and ${fmt(xs.at(-1)!)}`;
const ringGoal = (rings: (v: Vals) => Ring[], tol = 1) => (v: Vals) => {
  const r = rings(v).find((q) => Math.abs(q.x - v.x) < 0.05);
  return r && { n: r.z, tol };
};

// ---------------------------------------------------------------- weave

const weaveRings = (v: Vals): Ring[] => turns(v.ringL / 4, v.ringL).map((x, i) => ({ x, z: i % 2 ? -v.ringA : v.ringA }));
const weaveBase = slalom((v, x) => v.A * sin((360 * x) / v.L), weaveRings, 0.95);
const weave: Level = {
  ...weaveBase,
  id: 'weave', title: 'Wave weave', branch: 'waves', stars: 2, after: 'wall',
  free: ['A', 'L'],
  vars: { A: AMP, L: LAM, x: PROBE },
  mission: (v) => `Weave through every ring. They're ${list(weaveRings(v).map((r) => r.x))} m along, each ${fmt(v.ringA)} m to the side, left then right.`,
  dragTip: 'Drag the first bend of the path.',
  lines: [L('z', 'to the side', 'm', 'z', 'z = A * sin(360° * {x|λ})', ringGoal(weaveRings))],
  reading: 'λ is a Greek letter, said "lambda". The dot on the path shows z at the x in the formula.',
  handle: { floor: true, at: (v) => [v.L / 4, AIR, v.A], set: (p) => ({ L: p[0] * 4, A: p[2] }) },
  explore: { given: { ringA: 5, ringL: 20, x: 5 }, answer: { A: 5, L: 20 }, start: { A: 2, L: 32 } },
  pool: puzzles([{ ringA: 6, ringL: 16, x: 4 }, { A: 6, L: 16 }], [{ ringA: 4, ringL: 24, x: 6 }, { A: 4, L: 24 }], [{ ringA: 7, ringL: 28, x: 7 }, { A: 7, L: 28 }], [{ ringA: 3, ringL: 12, x: 3 }, { A: 3, L: 12 }], [{ ringA: 5, ringL: 18, x: 4.5 }, { A: 5, L: 18 }]),
  steps: ({ given: { ringA, ringL } }) => [
    `A is how far the wave goes to the side. How far to the side are the rings?`,
    `λ is one full wave: left, right and back to left. Measure from the ring at ${fmt(ringL / 4)} m to the next one on the same side.`,
    `A is ${ringA}. λ is ${fmt(ringL * 1.25)} \u2212 ${fmt(ringL / 4)} = ${ringL}`,
  ],
  pick: {
    ask: 'Which formula swings from side to side, over and over?',
    right: { why: 'Each time you go one wavelength along, sin does one full swing.' },
    wrong: [
      { math: ['z = A * {x|λ}'], why: 'With no sin there is no swing. That is a straight line, drifting further and further to one side.' },
      { math: ['z = A * sin(360° * {λ|x})'], why: 'The division is upside down. The bends would bunch up at the start and then stretch out, so they would never line up with the rings.' },
    ],
  },
  why: 'Sine goes up to 1, down to \u22121 and back, over and over. A makes it wider and λ stretches it out.',
  draw(k, v, s) {
    weaveBase.draw(k, v, s);
    if (!s.known) return;
    const z = -v.ringA - 1.3;
    measure(k, [0, 0.08, z], [v.L, 0.08, z], 'λ', k.pal.x);
    measure(k, [v.L / 4, 0.08, 0], [v.L / 4, 0.08, v.A], 'A', k.pal.z, [0.5, 0, 0], [1.1, 0, 0]);
  },
};

// ---------------------------------------------------------------- tide

const TIDE_X = 40;
const swell = (x: number, len: number, shift = 0) => 1.6 + 1.1 * cos((360 * (x - shift)) / len);
const tideCurve = (v: Vals) => span(150, (s): V3 => [TIDE_X * s, swell(TIDE_X * s, v.L), 0]);
/** The top of the sea, from a slice of heights. */
function sea(k: Kit, top: (x: number) => number, to: number, wide = 5, from = 0) {
  const front = span(70, (s): V3 => { const x = from + (to - from) * s; return [x, top(x), -wide]; });
  const back = front.map((p): V3 => [p[0], p[1], wide]);
  k.strip(front, back, k.pal.water, 0.55);
  k.strip(front, front.map((p): V3 => [p[0], 0, p[2]]), k.pal.water, 0.35);
  for (const w of [-wide, -wide / 3, wide / 3, wide]) k.line(front.map((p): V3 => [p[0], p[1] + 0.02, w]), '#ffffff', 1.5);
}
const tide: Level = {
  id: 'tide', title: 'Beat the tide', branch: 'waves', stars: 2, after: 'weave', world: 'desk', clock: true, curveColour: 'x',
  free: ['L'],
  vars: { L: V('λ', 'wavelength (lambda)', 'm', 'x', 4, 40), f: V('f', 'frequency', 'per second', 'none', 0.1, 2, { step: 0.05 }) },
  mission: (v) => `The surfer goes at ${fmt(v.v)} m/s, and ${fmt(v.f)} waves arrive each second. Set the gap between waves so one carries the surfer all the way.`,
  openMission: (v) => `The surfer goes at ${fmt(v.v)} m/s. Make waves that move at exactly the same speed.`,
  dragTip: 'Drag the top of the second wave.',
  lines: [L('v', 'speed of the waves', 'm/s', 'x', 'v = f * λ', (v) => ({ n: v.v, tol: 0.4 }))],
  reading: 'f is how many waves pass each second. λ is how long each one is. Multiply them and you get metres per second.',
  handle: { at: (v) => [v.L, swell(0, 1), 0], set: (p) => ({ L: p[0] }) },
  explore: { given: { v: 6, f: 0.5 }, answer: { L: 12 }, start: { L: 24 } },
  pool: puzzles([{ v: 8, f: 0.5 }, { L: 16 }], [{ v: 5, f: 0.25 }, { L: 20 }], [{ v: 6, f: 0.4 }, { L: 15 }], [{ v: 7, f: 0.2 }, { L: 35 }], [{ v: 9.6, f: 0.8 }, { L: 12 }], [{ v: 7.2, f: 0.6 }, { L: 12 }]),
  steps: ({ given: { v, f }, answer: { L } }) => [
    `In one second, ${fmt(f)} waves go by, and together they are ${fmt(v)} m long.`,
    `So ${fmt(v)} = ${fmt(f)} × λ. To undo a times, divide.`,
    `${fmt(v)} ÷ ${fmt(f)} = ${fmt(L)}, so λ = ${fmt(L)}`,
  ],
  pick: {
    ask: 'You count how many waves pass each second, and you know how long each one is. How fast are they moving?',
    right: { why: 'Three waves a second, each 2 metres long, means 6 metres of wave every second.' },
    wrong: [
      { math: ['v = {f|λ}'], why: 'That would make longer waves slower, even with just as many passing.' },
      { math: ['v = {λ|f}'], why: 'That would make the waves slower when more of them pass each second.' },
    ],
  },
  why: 'Sound, light and radio obey the same rule. It is how a radio station\'s frequency tells you its wavelength.',
  T: (v) => 32 / v.v,
  curve: tideCurve, close: 0.7,
  judge: (v) => check(v.f * v.L, v.v, 0.4, {
    ok: 'Riding the wave the whole way.',
    low: `The waves only do ${fmt(v.f * v.L, 1)} m/s, so the surfer slid off the front.`,
    high: `The waves do ${fmt(v.f * v.L, 1)} m/s, so the wave left the surfer behind.`,
  }),
  box: () => [[-3, 0, 6], [TIDE_X + 3, 8, -6]],
  view: [-0.25, 0.4, -1],
  tick: () => [36, 5, 0],
  draw(k, v, s) {
    const t = s.t ?? 0, len = s.known ? v.L : 1e6;
    const top = s.known ? (x: number) => swell(x, len, v.f * v.L * t) : () => 1.6;
    sea(k, top, TIDE_X);
    floorScale(k, TIDE_X, -7);
    k.box([TIDE_X + 1.5, 0.8, 0], [3, 1.6, 11], '#efd9a0');
    const x = 2 + v.v * t, y = top(x);
    const slope = (top(x + 0.3) - top(x - 0.3)) / 0.6;
    k.box([x, y + 0.2, 0], [2.6, 0.16, 0.9], k.pal.pen, { turn: [0, 0, Math.atan(slope)] });
    k.rod([x, y + 0.3, 0], [x, y + 1.6, 0], 0.28, k.pal.mark);
    k.ball([x, y + 2, 0], 0.4, '#f0c9a4');
    k.label(`${fmt(v.v)} m/s`, [x, y + 3.6, 0], k.pal.pen, 16);
    if (s.known && s.t === null) measure(k, [0, 3.4, -5], [v.L, 3.4, -5], 'λ', k.pal.x, [0, 0.4, 0], [0, 0.9, 0]);
  },
};

// ---------------------------------------------------------------- head start

const shiftRings = (v: Vals): Ring[] => turns(((90 - v.first) / 360) * v.L, v.L).map((x) => ({ x, z: v.A * sin((360 * x) / v.L + v.first) }));
const headBase = slalom((v, x) => v.A * sin((360 * x) / v.L + v.φ), shiftRings, 0.9);
const headstart: Level = {
  ...headBase,
  id: 'headstart', title: 'Head start', branch: 'waves', stars: 3, after: 'tide',
  free: ['φ'],
  vars: { φ: V('φ', 'head start (phi)', '°', 'none', -90, 180, { step: 1 }), A: AMP, L: LAM, x: PROBE },
  mission: (v) => `Same kind of wave, but the rings have moved. They're ${list(shiftRings(v).map((r) => r.x))} m along. Slide the wave until it fits.`,
  dragTip: 'Drag the first bend forwards or backwards.',
  lines: [L('z', 'to the side', 'm', 'z', 'z = A * sin(360° * {x|λ} + φ)', ringGoal(shiftRings))],
  reading: 'φ is said "fie" and it is an angle. The wave starts as if it had already turned that far, so a bigger φ slides it backwards.',
  handle: { floor: true, at: (v) => [((90 - v.φ) / 360) * v.L, AIR, v.A], set: (p, v) => ({ φ: 90 - (360 * p[0]) / v.L }) },
  explore: { given: { A: 5, L: 24, first: 60, x: 2 }, answer: { φ: 60 }, start: { φ: 120 } },
  pool: puzzles(
    [{ A: 6, L: 20, first: 45, x: 2.5 }, { φ: 45 }], [{ A: 5, L: 24, first: -30, x: 8 }, { φ: -30 }], [{ A: 7, L: 18, first: 50, x: 2 }, { φ: 50 }],
    [{ A: 6, L: 36, first: 30, x: 6 }, { φ: 30 }], [{ A: 5, L: 20, first: -54, x: 8 }, { φ: -54 }], [{ A: 6, L: 30, first: 78, x: 1 }, { φ: 78 }],
  ),
  steps: ({ given: { L, first }, answer: { φ } }) => {
    const x = ((90 - first) / 360) * L;
    return [
      `sin is at its biggest, 1, when the angle inside is 90°. That has to happen at the first ring, ${fmt(x)} m along.`,
      `By then the first part has turned 360° × ${fmt(x)} ÷ ${L} = ${fmt((360 * x) / L)}°.`,
      `φ has to make up the rest: 90 \u2212 ${fmt((360 * x) / L)} = ${fmt(φ)}`,
    ];
  },
  pick: {
    ask: 'The wave is the right shape but starts in the wrong place. Which formula slides it along?',
    right: { why: 'Adding an angle inside the sin starts the wave part of the way through its swing.' },
    wrong: [
      { math: ['z = A * sin(360° * {x|λ}) + φ'], why: 'Adding outside the sin pushes the whole path to one side. The bends stay where they were.' },
      { math: ['z = (A + φ) * sin(360° * {x|λ})'], why: 'That makes the swing wider. The bends stay where they were.' },
    ],
  },
  why: 'φ is called the phase. Two waves with the same shape but different phases can help each other or fight each other, which comes next.',
  draw(k, v, s) {
    headBase.draw(k, v, s);
    if (!s.known) return;
    const x = (-v.φ / 360) * v.L, z = -v.A - 1.5;
    if (Math.abs(x) > 0.5) measure(k, [0, 0.08, z], [x, 0.08, z], 'φ', k.pal.pen);
  },
};

// ---------------------------------------------------------------- corkscrew

const MID = 9;
const corkRings = (v: Vals): V3[] => {
  const out: V3[] = [];
  for (let i = 1; (v.ringL * i) / 6 <= COURSE; i++) { const x = (v.ringL * i) / 6; out.push([x, MID + v.ringA * cos(60 * i), v.ringA * sin(60 * i)]); }
  return out;
};
const corkAt = (v: Vals, x: number): V3 => [x, MID + v.A * cos((360 * x) / v.L), v.A * sin((360 * x) / v.L)];
const corkscrew: Level = {
  id: 'corkscrew', title: 'Corkscrew', branch: 'waves', stars: 3, after: 'headstart', world: 'desk', clock: true, curveColour: 'z', close: 0.8,
  free: ['A', 'L'],
  vars: { A: V('A', 'size of the circle', 'm', 'z', 1, 8), L: V('λ', 'length of one turn', 'm', 'x', 10, 48), x: PROBE },
  mission: (v) => `Fly a corkscrew through the rings. They sit ${fmt(v.ringA)} m from the middle line, and one full turn takes ${fmt(v.ringL)} m.`,
  openMission: () => 'Fly a corkscrew through every ring.',
  dragTip: 'Drag the plane\'s path where it passes furthest to the left.',
  lines: [
    L('θ', 'angle turned', '°', 'none', 'θ = 360° * {x|λ}', (v) => ({ n: (360 * v.x) / v.ringL, tol: 6 })),
    L('y', 'height above the middle', 'm', 'y', 'y = A * cos(θ)', (v) => ({ n: v.ringA * cos((360 * v.x) / v.ringL) })),
    L('z', 'to the left', 'm', 'z', 'z = A * sin(θ)', (v) => ({ n: v.ringA * sin((360 * v.x) / v.ringL) })),
  ],
  reading: 'cos is the same wave as sin, but it starts at the top. Up-and-down and side-to-side together make a circle.',
  handle: { floor: true, at: (v) => [v.L / 4, MID, v.A], set: (p) => ({ L: p[0] * 4, A: p[2] }) },
  explore: { given: { ringA: 5, ringL: 24, x: 8 }, answer: { A: 5, L: 24 }, start: { A: 3, L: 40 } },
  pool: puzzles([{ ringA: 6, ringL: 30, x: 10 }, { A: 6, L: 30 }], [{ ringA: 4, ringL: 18, x: 3 }, { A: 4, L: 18 }], [{ ringA: 5, ringL: 36, x: 6 }, { A: 5, L: 36 }], [{ ringA: 7, ringL: 24, x: 4 }, { A: 7, L: 24 }], [{ ringA: 6, ringL: 20, x: 10 }, { A: 6, L: 20 }]),
  steps: ({ given: { ringA, ringL, x } }) => [
    `A is how far the path stays from the middle line. λ is how far along you go in one full turn.`,
    `Check with the ring ${fmt(x)} m along: it has turned 360° × ${fmt(x)} ÷ ${ringL} = ${fmt((360 * x) / ringL)}°.`,
    `So A = ${ringA} and λ = ${ringL}. Then y = ${ringA} × cos(${fmt((360 * x) / ringL)}°) = ${fmt(ringA * cos((360 * x) / ringL))} and z = ${fmt(ringA * sin((360 * x) / ringL))}.`,
  ],
  pick: {
    ask: 'The plane should go round in a circle while it flies forwards. Which pair does that?',
    right: { math: ['y = A * cos(θ)', 'z = A * sin(θ)'], why: 'When one is at its biggest, the other is zero. That is exactly how a point goes round a circle.' },
    wrong: [
      { math: ['y = A * sin(θ)', 'z = A * sin(θ)'], why: 'Both swing together, so the plane would slide back and forth along a slanted line.' },
      { math: ['y = A * θ', 'z = A * θ'], why: 'Nothing here turns back, so the plane would shoot off into the corner of the sky.' },
    ],
  },
  why: 'A circle is two waves at right angles, a quarter of a turn apart. Springs, screws and DNA all have this shape.',
  T: () => 4.4,
  curve: (v) => span(180, (s) => corkAt(v, 44 * s)),
  judge(v) {
    const rings = corkRings(v);
    const off = (r: V3) => { const p = corkAt(v, r[0]); return Math.hypot(p[1] - r[1], p[2] - r[2]); };
    const miss = rings.find((r) => off(r) > 1);
    return miss ? { ok: false, text: `Missed the ring at ${metres(miss[0])} by ${metres(off(miss))}.` } : { ok: true, text: `Through all ${rings.length} rings.` };
  },
  box: () => [[-3, 0, 9], [COURSE + 3, 18, -9]],
  view: [-0.5, 0.35, -1],
  tick: () => [COURSE, 12, 0],
  chase: (v, t) => { const p = corkAt(v, 10 * t); return { eye: [p[0] - 16, MID + 3 + (p[1] - MID) * 0.3, p[2] * 0.3], look: [p[0] + 6, MID, 0] }; },
  draw(k, v, s) {
    floorScale(k, COURSE, -3);
    k.line([[0, MID, 0], [COURSE, MID, 0]], k.pal.x, 1.5, { dash: true });
    const done = s.t === null ? -1 : 10 * s.t;
    for (const r of corkRings(v)) {
      const p = corkAt(v, r[0]);
      const hit = done >= r[0] && Math.hypot(p[1] - r[1], p[2] - r[2]) <= 1;
      k.ring(r, [1, 0, 0], 1.3, 0.16, hit ? k.pal.y : k.pal.pen);
      k.rod([r[0], 0, r[2]], [r[0], r[1] - 1.3, r[2]], 0.05, k.pal.soft);
      k.label(`${fmt(r[0])}`, add(r, [0, 2, 0]), k.pal.pen, 14);
    }
    if (!s.known) { plane(k, [0, MID, 0]); return; }
    const x = Math.max(0, done);
    plane(k, corkAt(v, x), add(corkAt(v, x + 0.2), corkAt(v, x), -1));
    k.line(span(40, (u): V3 => [0, MID + v.A * cos(360 * u), v.A * sin(360 * u)]), k.pal.soft, 1.5);
    if (s.t !== null) return;
    measure(k, [0, MID, 0], [0, MID + v.A, 0], 'A', k.pal.z, [0, 0, 0.45], [-1.2, 0, 0]);
    const p = corkAt(v, v.x);
    k.ball(p, 0.4, k.pal.ink, { flat: true });
    k.line([[v.x, MID, 0], [v.x, p[1], 0]], k.pal.y, 3.5);
    k.line([[v.x, p[1], 0], p], k.pal.z, 3.5);
  },
};

// ---------------------------------------------------------------- cancel it out

const CALM = 7, one = (A: number, φ: number, x: number, L: number) => A * sin((360 * x) / L + φ);
const both = (v: Vals, x: number) => one(v.A1, v.φ1, x, v.L) + one(v.A2, v.φ2, x, v.L);
const rough = (v: Vals) => Math.hypot(v.A1 * cos(v.φ1) + v.A2 * cos(v.φ2), v.A1 * sin(v.φ1) + v.A2 * sin(v.φ2));
const cancel: Level = {
  id: 'cancel', title: 'Cancel it out', branch: 'waves', stars: 3, after: 'corkscrew', world: 'desk', curveColour: 'y', close: 0.6,
  free: ['A2', 'φ2'],
  vars: {
    A2: V('A_2', 'height of your wave', 'm', 'y', 0, 5), φ2: V('φ_2', 'head start of your wave', '°', 'none', 0, 360, { step: 1 }),
    A1: V('A_1', 'height of the storm wave', 'm', 'y', 0.5, 4), φ1: V('φ_1', 'head start of the storm wave', '°', 'none', 0, 180, { step: 1 }),
    L: LAM, x: PROBE,
  },
  mission: (v) => `The storm wave is ${fmt(v.A1)} m high with a head start of ${fmt(v.φ1)}°. Send a second wave that flattens it, so the boat sits still.`,
  openMission: () => 'Add a second wave that flattens the storm, so the boat sits still.',
  dragTip: 'Drag a top of your green wave. Put it where the storm wave dips.',
  lines: [
    L('θ', 'angle along the wave', '°', 'none', 'θ = 360° * {x|λ}'),
    L('y', 'height of the water', 'm', 'y', 'y = A_1 * sin(θ + φ_1) + A_2 * sin(θ + φ_2)', () => ({ n: 0, tol: 0.4 })),
  ],
  reading: 'Where two waves meet, their heights just add. A dip of \u22123 and a peak of 3 make 0.',
  handle: {
    at: (v) => { const x = (((90 - v.φ2 + 720) % 360) / 360) * v.L; return [x, CALM + v.A2, 0]; },
    set: (p, v) => ({ A2: p[1] - CALM, φ2: (((90 - (360 * p[0]) / v.L) % 360) + 360) % 360 }),
  },
  explore: { given: { A1: 3, φ1: 0, L: 20, x: 5 }, answer: { A2: 3, φ2: 180 }, start: { A2: 1, φ2: 60 } },
  pool: puzzles(
    [{ A1: 2, φ1: 40, L: 20, x: 4 }, { A2: 2, φ2: 220 }], [{ A1: 3, φ1: 90, L: 24, x: 11 }, { A2: 3, φ2: 270 }], [{ A1: 2.5, φ1: 120, L: 16, x: 9 }, { A2: 2.5, φ2: 300 }],
    [{ A1: 3.5, φ1: 65, L: 30, x: 4 }, { A2: 3.5, φ2: 245 }], [{ A1: 1.5, φ1: 150, L: 20, x: 8 }, { A2: 1.5, φ2: 330 }], [{ A1: 4, φ1: 25, L: 28, x: 6 }, { A2: 4, φ2: 205 }],
  ),
  steps: ({ given: { φ1 }, answer: { A2, φ2 } }) => [
    `Your wave has to be down wherever the storm is up, and by exactly the same amount.`,
    `The same amount means the same height. Upside down means half a turn different, and half a turn is 180°.`,
    `So A_2 = ${fmt(A2)}, and φ_2 = ${fmt(φ1)} + 180 = ${fmt(φ2)}`,
  ],
  pick: {
    ask: 'Two waves cross the same bit of sea. Which formula gives the height of the water?',
    right: { why: 'The water is pushed by both waves at once, so you add them, each with its own height and head start.' },
    wrong: [
      { math: ['θ = 360° * {x|λ}', 'y = (A_1 + A_2) * sin(θ + φ_1)'], why: 'This only works if both waves are in step. It says your wave can never do anything but make the storm worse.' },
      { math: ['θ = 360° * {x|λ}', 'y = A_1 * sin(θ + φ_1) * A_2 * sin(θ + φ_2) + 1'], why: 'Waves don\'t multiply each other. If one were flat, this would wipe out the other as well.' },
    ],
  },
  why: 'Noise-cancelling headphones do this. They listen to the noise, flip it over and play it back to you.',
  T: () => 4,
  curve: (v) => span(160, (s) => [COURSE * s, CALM + both(v, COURSE * s), 0]),
  judge(v) {
    const left = rough(v);
    return left <= 0.4 ? { ok: true, text: 'Flat calm. The boat isn\'t moving at all.' }
      : { ok: false, text: `The water still goes up and down by ${metres(left)}. ${Math.abs(v.A2 - v.A1) > 0.35 ? 'Check the height of your wave.' : 'Check the head start of your wave.'}` };
  },
  box: () => [[-3, 0, 5], [COURSE + 2, 14, -5]],
  view: [-0.2, 0.25, -1],
  tick: () => [COURSE - 4, 9, 0],
  draw(k, v, s) {
    const t = s.t ?? 0, drift = t * 90;
    const at = (x: number) => CALM + one(v.A1, v.φ1 - drift, x, v.L) + (s.known ? one(v.A2, v.φ2 - drift, x, v.L) : 0);
    k.page(-1, 0, COURSE + 1, 15, 4);
    sea(k, at, COURSE, 3);
    const wave = (A: number, φ: number, c: string) => k.line(span(120, (u): V3 => [COURSE * u, CALM + one(A, φ - drift, COURSE * u, v.L), 3.6]), c, 3);
    wave(v.A1, v.φ1, k.pal.pen);
    k.label('storm', [COURSE + 1, CALM + one(v.A1, v.φ1 - drift, COURSE, v.L), 3.6], k.pal.pen, 14, { left: true });
    if (s.known) wave(v.A2, v.φ2, k.pal.y);
    const x = 20, slope = Math.atan((at(x + 0.4) - at(x - 0.4)) / 0.8), y = at(x);
    k.box([x, y + 0.4, 0], [3.4, 0.9, 1.7], k.pal.mark, { turn: [0, 0, slope] });
    k.box([x - 0.4 - 1.1 * Math.sin(slope), y + 1.4, 0], [1.3, 1, 1.2], '#ffffff', { turn: [0, 0, slope] });
    for (let i = 0; i <= 40; i += 10) k.label(String(i), [i, 0.4, -3.6], k.pal.x, 14, { light: true });
    if (s.known && s.t === null) k.ball([v.x, at(v.x), 0], 0.35, k.pal.ink, { flat: true });
  },
};

// ---------------------------------------------------------------- fading swing

const fadeRings = (v: Vals): Ring[] => turns(v.L / 4, v.L).map((x) => ({ x, z: v.A * Math.exp(-v.ringK * x) * sin((360 * x) / v.L) }));
const fadeBase = slalom((v, x) => v.A * Math.exp(-v.k * x) * sin((360 * x) / v.L), fadeRings, 0.5, false);
const fading: Level = {
  ...fadeBase,
  id: 'fading', title: 'Fading swing', branch: 'waves', stars: 4, after: 'cancel', close: 0.4,
  free: ['k'],
  vars: { k: V('k', 'how fast it fades', 'per m', 'none', 0, 0.3, { step: 0.01 }), A: V('A', 'swing at the start', 'm', 'z', 1, 9), L: LAM, x: PROBE },
  mission: (v) => `The swings die away. The ring at ${fmt(v.x)} m is ${fmt(Math.abs(fadeRings(v).find((r) => Math.abs(r.x - v.x) < 0.05)!.z))} m to the ${fadeRings(v).find((r) => Math.abs(r.x - v.x) < 0.05)!.z > 0 ? 'left' : 'right'}. Fade at just the right rate to pass through them all.`,
  openMission: () => 'The swings die away. Fade at just the right rate to pass through every ring.',
  dragTip: 'Drag the marked bend in or out.',
  lines: [L('z', 'to the side', 'm', 'z', 'z = A * e^(-k * x) * sin(360° * {x|λ})', ringGoal(fadeRings, 0.5))],
  reading: 'Three parts multiplied: the first swing A, the fading part e to the minus kx, and the wave. At a bend, the sin part is exactly 1 or \u22121.',
  handle: { floor: true, at: (v) => [v.x, AIR, v.A * Math.exp(-v.k * v.x) * sin((360 * v.x) / v.L)], set: (p, v) => ({ k: -Math.log(Math.max(0.02, Math.abs(p[2]) / v.A)) / v.x }) },
  explore: { given: { A: 8, L: 16, ringK: 0.05, x: 12 }, answer: { k: 0.05 }, start: { k: 0.01 } },
  pool: puzzles(
    [{ A: 8, L: 20, ringK: 0.08, x: 15 }, { k: 0.08 }], [{ A: 9, L: 16, ringK: 0.04, x: 20 }, { k: 0.04 }], [{ A: 7, L: 24, ringK: 0.06, x: 18 }, { k: 0.06 }],
    [{ A: 9, L: 12, ringK: 0.07, x: 9 }, { k: 0.07 }], [{ A: 8, L: 24, ringK: 0.04, x: 18 }, { k: 0.04 }], [{ A: 9, L: 20, ringK: 0.1, x: 5 }, { k: 0.1 }],
  ),
  steps: ({ given, answer: { k } }) => {
    const { A, x } = given, z = Math.abs(fadeRings(given).find((r) => Math.abs(r.x - x) < 0.05)!.z);
    return [
      `The ring at ${fmt(x)} m sits at a bend, where the sin part is 1 or \u22121. So only the fading matters there: ${fmt(z)} = ${A} × e^(\u2212k × ${fmt(x)}).`,
      `Divide: ${fmt(z)} ÷ ${A} = ${fmt(z / A, 3)}. That share is left after ${fmt(x)} m. ln undoes e, and ln(${fmt(z / A, 3)}) = ${fmt(Math.log(z / A), 3)}.`,
      `So k × ${fmt(x)} = ${fmt(-Math.log(z / A), 3)}, and k = ${fmt(-Math.log(z / A), 3)} ÷ ${fmt(x)} = ${fmt(k)}`,
    ];
  },
  pick: {
    ask: 'Each swing is smaller than the last by the same share. Which formula fades like that?',
    right: { why: 'The wave keeps its rhythm, and the e part shrinks it by the same share every metre.' },
    wrong: [
      { math: ['z = A * sin(360° * {x|λ}) - k * x'], why: 'Taking k × x away bends the whole path off to one side. The swings stay just as big.' },
      { math: ['z = A * e^(k * x) * sin(360° * {x|λ})'], why: 'Without the minus the swings get bigger and bigger.' },
    ],
  },
  why: 'A plucked guitar string, a swing left alone and a car\'s springs after a bump all move like this.',
  draw(k, v, s) {
    fadeBase.draw(k, v, s);
    if (!s.known) return;
    for (const side of [1, -1]) k.line(span(60, (u): V3 => [44 * u, AIR, side * v.A * Math.exp(-v.k * 44 * u)]), k.pal.soft, 1.6, { dash: true });
  },
};

// ---------------------------------------------------------------- any shape

const SHAPES: Record<number, { name: string; b: number; c: number; rule: string }> = {
  1: { name: 'square', b: 1 / 3, c: 1 / 5, rule: 'Wave number n has a height of A ÷ n.' },
  2: { name: 'zigzag', b: -1 / 9, c: 1 / 25, rule: 'Wave number n has a height of A ÷ n², and every other one is upside down.' },
};
const stack = (v: Vals, x: number) => v.A * sin(9 * x) + v.b * sin(27 * x) + v.c * sin(45 * x);
const wanted = (v: Vals, x: number) => stack({ A: v.want, b: v.want * SHAPES[v.shape].b, c: v.want * SHAPES[v.shape].c }, x);
const WALL = 0.8;
const shapes: Level = {
  id: 'shapes', title: 'Build any shape', branch: 'waves', stars: 5, after: 'fading', world: 'desk', clock: true, curveColour: 'z', close: 0.45,
  free: ['b', 'c'],
  vars: {
    b: V('b', 'height of wave 3', 'm', 'z', -4, 4), c: V('c', 'height of wave 5', 'm', 'z', -3, 3),
    A: V('A', 'height of wave 1', 'm', 'z', 1, 10), x: PROBE,
  },
  mission: (v) => `Stack three waves to drive the ${SHAPES[v.shape].name} track without touching the sides. Wave 1 is ${fmt(v.A)} m high. ${SHAPES[v.shape].rule}`,
  openMission: (v) => `Stack three waves to drive the ${SHAPES[v.shape].name} track without touching the sides.`,
  dragTip: 'Drag the round handle, near the first bend, to push that part of the path around.',
  lines: [
    L('θ', 'angle along the track', '°', 'none', 'θ = 9 * x'),
    L('z', 'to the side', 'm', 'z', 'z = A * sin(θ) + b * sin(3 * θ) + c * sin(5 * θ)', (v) => ({ n: wanted(v, v.x), tol: 0.8 })),
  ],
  reading: 'sin(3θ) wiggles 3 times as fast as sin(θ), and sin(5θ) wiggles 5 times as fast. Stack enough of them and you can draw anything.',
  handle: {
    floor: true,
    at: (v) => [10, AIR, stack(v, 10)],
    // At 10 m the three waves are at 1, -1 and 1, so moving the middle changes b most and c a little.
    set: (p, v) => { const gap = p[2] - stack(v, 10); return Math.abs(gap) < 0.02 ? { b: v.b, c: v.c } : { b: v.b - gap * 0.7, c: v.c + gap * 0.3 }; },
  },
  explore: { given: { shape: 1, want: 7.5, A: 7.5, x: 5 }, answer: { b: 2.5, c: 1.5 }, start: { b: 0, c: 0 } },
  pool: puzzles(
    [{ shape: 1, want: 6, A: 6, x: 5 }, { b: 2, c: 1.2 }], [{ shape: 1, want: 9, A: 9, x: 5 }, { b: 3, c: 1.8 }], [{ shape: 1, want: 4.5, A: 4.5, x: 3 }, { b: 1.5, c: 0.9 }],
    [{ shape: 1, want: 5.4, A: 5.4, x: 6 }, { b: 1.8, c: 1.1 }], [{ shape: 1, want: 8.4, A: 8.4, x: 5 }, { b: 2.8, c: 1.7 }],
  ),
  steps: ({ given: { A }, answer: { b, c } }) => [
    `The three waves are numbers 1, 3 and 5. For a square, each one's height is A divided by its number.`,
    `So b is ${fmt(A)} ÷ 3, and c is ${fmt(A)} ÷ 5.`,
    `b = ${fmt(b)} and c = ${fmt(c)}`,
  ],
  pick: {
    ask: 'You want a path with flat sides and sharp corners, but you only have waves. Which stack squares it off?',
    right: { math: ['z = A * sin(θ) + b * sin(3 * θ) + c * sin(5 * θ)'], why: 'The faster waves fill in the corners and flatten the tops. More waves make it squarer.' },
    wrong: [
      { math: ['z = (A + b + c) * sin(θ)'], why: 'Three waves with the same rhythm just make one bigger wave. The shape doesn\'t change.' },
      { math: ['z = A * sin(θ) * b * sin(3 * θ)'], why: 'Waves passing through each other add up. Multiplying gives a different wiggle, with no flat parts.' },
    ],
  },
  why: 'Joseph Fourier found that any shape at all can be built from sine waves. Music files, phone calls and photos are stored this way.',
  T: () => 4,
  curve: (v) => span(180, (s) => [COURSE * s, AIR, stack(v, COURSE * s)]),
  judge(v) {
    for (let i = 0; i <= 400; i++) {
      const x = (COURSE * i) / 400, off = stack(v, x) - wanted(v, x);
      if (Math.abs(off) > WALL) return { ok: false, stopT: x / 10, text: `Hit the side of the track ${metres(x)} along. You were ${metres(Math.abs(off))} off the middle.` };
    }
    return { ok: true, text: 'All the way round without touching the sides.' };
  },
  box: (v) => [[-2.5, 0, v.A + 2], [COURSE + 2.5, 3.5, -v.A - 2.5]],
  view: [-0.1, 1, -0.75],
  tick: () => [COURSE, 5, 0],
  draw(k, v, s) {
    floorScale(k, COURSE, -v.want - 3);
    // Side walls that follow the shape of the track.
    const mid = span(160, (u): V3 => [COURSE * u, 0, wanted(v, COURSE * u)]);
    for (const side of [1, -1]) {
      const edge = mid.map((p, i): V3 => {
        const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)];
        const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz);
        return [p[0] - (side * dz * 1.25) / len, 0, p[2] + (side * dx * 1.25) / len];
      });
      const top = edge.map((p): V3 => [p[0], 1.6, p[2]]);
      k.strip(edge, top, k.pal.pen, 0.35);
      k.line(top, k.pal.pen, 3);
    }
    const x = s.t === null ? 0 : 10 * s.t;
    plane(k, [x, AIR, s.known ? stack(v, x) : 0], s.known ? [0.3, 0, stack(v, x + 0.3) - stack(v, x)] : [1, 0, 0], 0.55);
    if (!s.known) return;
    // The three separate waves, faint underneath.
    for (const [h, n, c] of [[v.A, 1, k.pal.x], [v.b, 3, k.pal.y], [v.c, 5, k.pal.z]] as const) k.line(span(120, (u): V3 => [COURSE * u, 0.1, h * sin(9 * n * COURSE * u)]), c, 1.8);
    if (s.t === null) k.ball([v.x, AIR, stack(v, v.x)], 0.35, k.pal.ink, { flat: true });
  },
};

export const WAVES = [weave, tide, headstart, corkscrew, cancel, fading, shapes];
export { sea };
