// Every level is data plus a little maths. The scene and the panel read from here,
// so a new level is mostly a new entry in LEVELS.
//
// Positions are in metres: x is along, y is up, z is to the side (away from the viewer).

import { evaluate, parse } from './formula';

export type Vals = Record<string, number>;
export interface P { x: number; y: number; z: number }
export type Axis = 'x' | 'y' | 'z' | 'none';

export interface VarInfo {
  /** The letter used in formulas, such as v_y. */
  sym: string;
  /** Only looks at the curve, so changing it never changes the puzzle. */
  probe?: boolean;
  label: string;
  unit: string;
  axis: Axis;
  min: number;
  max: number;
}

export interface Line {
  sym: string;
  label: string;
  unit: string;
  axis: Axis;
  /** The formula, written the way formula.ts describes. */
  math: string;
  /** The same formula read aloud. */
  words: string;
  /** What this line has to come to. */
  goal?(v: Vals): { n: number; over?: boolean } | undefined;
}

export interface Verdict {
  ok: boolean;
  /** When the run ends, in game seconds. */
  stopT: number;
  text: string;
  gap?: { from: number; to: number; label: string };
  crash?: boolean;
  /** Weave only: which rings were flown through. */
  rings?: boolean[];
}

export interface Motion {
  kind: 'dash' | 'arc' | 'weave';
  position(v: Vals, t: number): P;
  duration(v: Vals): number;
  judge(v: Vals): Verdict;
}

export interface Puzzle {
  /** Numbers the player is told. */
  given: Vals;
  /** One right answer. Some puzzles have many. */
  answer: Vals;
}

/** One choice in the "which formula?" question. */
export interface Choice {
  /** The formula, one line per step. */
  math: string[];
  /** What this formula really gives you. Shown when it's picked. */
  why: string;
}

export interface Level {
  id: string;
  title: string;
  world: 'desk' | 'moon';
  after: string | null;
  motion: Motion;
  free: string[];
  vars: Record<string, VarInfo>;
  mission(v: Vals): string;
  /** The mission when every number can change, if it needs different words. */
  openMission?(v: Vals): string;
  dragTip: string;
  lines: Line[];
  /** One or two sentences on how to read the notation. */
  reading: string;
  handle: { at(v: Vals): P; set(p: P, v: Vals): Vals };
  explore: Puzzle & { start: Vals };
  pool: Puzzle[];
  /** Worked solution. All but the last step double as hints. */
  steps(p: Puzzle): string[];
  /** Asked before the numbers go in. Wrong choices are mistakes people really make. */
  pick: { ask: string; right: Choice; wrong: Choice[]; extra?: { sym: string; label: string }[] };
  why: string;
}

export function fmt(n: number, places = 2): string {
  const r = Number(n.toFixed(places));
  return (r === 0 ? '0' : String(r)).replace('-', '\u2212');
}

const metres = (n: number) => `${fmt(n, 1)} m`;

// ---------------------------------------------------------------- motions

export const HIT = 1; // radius of the target circle, metres
export const BALL = 0.5;
export const WALL_HALF = 0.75;
export const RING_HIT = 0.95;
export const PENCIL = 0.6;
export const COURSE = 40;
const PLANE_SPEED = 10;

const dash: Motion = {
  kind: 'dash',
  position: (v, t) => ({ x: 0.5 * v.a * t * t, y: 0, z: 0 }),
  duration: (v) => v.t,
  judge(v) {
    const x = 0.5 * v.a * v.t * v.t;
    const diff = x - v.d;
    const ok = Math.abs(diff) <= HIT;
    const label = `${metres(Math.abs(diff))} ${diff < 0 ? 'short' : 'too far'}`;
    return {
      ok,
      stopT: v.t,
      text: ok
        ? `At the flag, right on ${fmt(v.t)} seconds.`
        : `After ${fmt(v.t)} seconds the car had gone ${metres(x)}. That's ${label}.`,
      gap: ok ? undefined : { from: x, to: v.d, label },
    };
  },
};

const airTime = (v: Vals) => (2 * v.vy) / v.g;

const arc: Motion = {
  kind: 'arc',
  position: (v, t) => ({ x: v.vx * t, y: Math.max(0, v.vy * t - 0.5 * v.g * t * t), z: 0 }),
  duration: airTime,
  judge(v) {
    const T = airTime(v);
    if (v.wall) {
      const steps = 800;
      for (let i = 0; i <= steps; i++) {
        const t = (T * i) / steps;
        const p = arc.position(v, t);
        const inside = Math.abs(p.x - v.d / 2) < WALL_HALF + BALL;
        if (inside && p.y - BALL * 0.5 < v.wall) {
          return {
            ok: false,
            crash: true,
            stopT: t,
            text: `Hit the books ${metres(p.y)} up. The stack is ${metres(v.wall)} high.`,
          };
        }
      }
    }
    const land = v.vx * T;
    const diff = land - v.d;
    const ok = Math.abs(diff) <= HIT;
    const label = `${metres(Math.abs(diff))} ${diff < 0 ? 'short' : 'too far'}`;
    return {
      ok,
      stopT: T,
      text: ok ? 'In the circle.' : `Landed ${metres(land)} away. That's ${label}.`,
      gap: ok ? undefined : { from: land, to: v.d, label },
    };
  },
};

/** Where the rings and pencils stand: the top and bottom of every wave. */
export function ringsFor(v: Vals): { x: number; z: number }[] {
  const out = [];
  for (let k = 0; ; k++) {
    const x = v.ringL * (0.25 + k * 0.5);
    if (x > COURSE) return out;
    out.push({ x, z: k % 2 ? -v.ringA : v.ringA });
  }
}

const side = (v: Vals, x: number) => v.A * Math.sin((2 * Math.PI * x) / v.L);

const weave: Motion = {
  kind: 'weave',
  position: (v, t) => {
    const x = PLANE_SPEED * t;
    return { x, y: 2, z: side(v, x) };
  },
  duration: () => (COURSE + 4) / PLANE_SPEED,
  judge(v) {
    const rings: boolean[] = [];
    const list = ringsFor(v);
    for (const r of list) {
      const z = side(v, r.x);
      if (Math.abs(z) < PENCIL + 0.35) {
        return {
          ok: false,
          crash: true,
          stopT: (r.x - 0.6) / PLANE_SPEED,
          rings,
          text: `Hit the pencil at ${metres(r.x)}. You were ${metres(Math.abs(z))} to the side, and the ring is at ${metres(v.ringA)}.`,
        };
      }
      rings.push(Math.abs(z - r.z) <= RING_HIT);
    }
    const missed = rings.indexOf(false);
    const ok = missed < 0;
    let text = `Through all ${list.length} rings.`;
    if (!ok) {
      const r = list[missed];
      const z = side(v, r.x);
      text =
        Math.sign(z) !== Math.sign(r.z)
          ? `Missed the ring at ${metres(r.x)}. You were on the wrong side of the pencil.`
          : `Missed the ring at ${metres(r.x)}. You swung ${metres(Math.abs(z))}, and the ring is at ${metres(v.ringA)}.`;
    }
    return { ok, stopT: weave.duration(v), rings, text };
  },
};

// ---------------------------------------------------------------- shared pieces

const VX: VarInfo = { sym: 'v_x', label: 'sideways speed', unit: 'm/s', axis: 'x', min: 1, max: 30 };
const VY: VarInfo = { sym: 'v_y', label: 'up speed', unit: 'm/s', axis: 'y', min: 1, max: 25 };
const G: VarInfo = { sym: 'g', label: 'gravity', unit: 'm/s²', axis: 'none', min: 1, max: 25 };

const airLine: Line = {
  sym: 't',
  label: 'time in the air',
  unit: 's',
  axis: 'none',
  math: 't = {2 * v_y|g}',
  words: 'time in the air equals 2 times up speed, divided by gravity',
};
const distanceLine: Line = {
  sym: 'd',
  label: 'distance',
  unit: 'm',
  axis: 'x',
  math: 'd = v_x * t',
  words: 'distance equals sideways speed times time in the air',
  goal: (v) => ({ n: v.d }),
};

const landingHandle: Level['handle'] = {
  at: (v) => ({ x: v.vx * airTime(v), y: 0, z: 0 }),
  set: (p, v) => ({ vx: p.x / airTime(v) }),
};
const topHandle: Level['handle'] = {
  at: (v) => ({ x: (v.vx * v.vy) / v.g, y: (v.vy * v.vy) / (2 * v.g), z: 0 }),
  set: (p, v) => {
    const vy = Math.sqrt(2 * v.g * Math.max(0.05, p.y));
    return { vy, vx: (p.x * v.g) / vy };
  },
};

// ---------------------------------------------------------------- levels

export const LEVELS: Level[] = [
  {
    id: 'dash',
    title: 'Speed up',
    world: 'desk',
    after: null,
    motion: dash,
    free: ['a'],
    vars: {
      a: { sym: 'a', label: 'acceleration', unit: 'm/s²', axis: 'x', min: 0.5, max: 12 },
      t: { sym: 't', label: 'time', unit: 's', axis: 'none', min: 0.5, max: 6 },
    },
    mission: (v) => `The car starts from a stop. Get it to the ${fmt(v.d)} m flag in exactly ${fmt(v.t)} seconds.`,
    openMission: (v) => `The car starts from a stop. Get it to the ${fmt(v.d)} m flag.`,
    dragTip: 'Drag the round handle along the road.',
    lines: [
      {
        sym: 'd',
        label: 'distance',
        unit: 'm',
        axis: 'x',
        math: 'd = {1|2} * a * t^2',
        words: 'distance equals one half times acceleration times time squared',
        goal: (v) => ({ n: v.d }),
      },
    ],
    reading: 'Letters side by side are multiplied. The small 2 means times itself, so t² is t × t.',
    handle: {
      at: (v) => ({ x: 0.5 * v.a * v.t * v.t, y: 0, z: 0 }),
      set: (p, v) => ({ a: (2 * p.x) / (v.t * v.t) }),
    },
    explore: { given: { t: 3, d: 36 }, answer: { a: 8 }, start: { a: 2 } },
    pool: [
      { given: { t: 3, d: 45 }, answer: { a: 10 } },
      { given: { t: 4, d: 40 }, answer: { a: 5 } },
      { given: { t: 4, d: 24 }, answer: { a: 3 } },
      { given: { t: 5, d: 50 }, answer: { a: 4 } },
      { given: { t: 3, d: 27 }, answer: { a: 6 } },
      { given: { t: 4, d: 56 }, answer: { a: 7 } },
    ],
    steps: ({ given: { t, d }, answer: { a } }) => [
      `Do the part you know first: ${t}² is ${t * t}, and half of that is ${fmt((t * t) / 2)}.`,
      `So ${d} = ${fmt((t * t) / 2)} × a. To undo a times, divide.`,
      `${d} ÷ ${fmt((t * t) / 2)} = ${fmt(a)}, so a = ${fmt(a)}`,
    ],
    pick: {
      ask: 'The car keeps getting faster. Which formula gives how far it goes?',
      right: {
        math: ['d = {1|2} * a * t^2'],
        why: 't is squared because more time means more speed, and longer to use it.',
      },
      wrong: [
        { math: ['d = a * t'], why: 'That gives how fast the car is going at the end, not how far it went.' },
        { math: ['d = v * t'], why: 'That only works when the speed stays the same. This car starts from a stop and keeps getting faster.' },
      ],
      extra: [{ sym: 'v', label: 'speed' }],
    },
    why: 'Look at the dots, one for each second. They spread out because the car gets faster all the time.',
  },
  {
    id: 'throw',
    title: 'First throw',
    world: 'desk',
    after: 'dash',
    motion: arc,
    free: ['vx'],
    vars: { vx: VX, vy: VY, g: G },
    mission: (v) => `Land the paper ball in the circle, ${fmt(v.d)} m away.`,
    dragTip: 'Drag the round handle where the ball lands.',
    lines: [airLine, distanceLine],
    reading: 'A line with one number over another means divide. The small letter is a label: v_x is speed sideways, and v_y is speed upwards.',
    handle: landingHandle,
    explore: { given: { vy: 10, g: 10, d: 24 }, answer: { vx: 12 }, start: { vx: 5 } },
    pool: [
      { given: { vy: 10, g: 10, d: 30 }, answer: { vx: 15 } },
      { given: { vy: 15, g: 10, d: 36 }, answer: { vx: 12 } },
      { given: { vy: 20, g: 10, d: 32 }, answer: { vx: 8 } },
      { given: { vy: 15, g: 10, d: 27 }, answer: { vx: 9 } },
      { given: { vy: 25, g: 10, d: 35 }, answer: { vx: 7 } },
    ],
    steps: ({ given: { vy, g, d }, answer: { vx } }) => [
      `Find t first: 2 × ${vy} ÷ ${g} = ${fmt((2 * vy) / g)} seconds.`,
      `So ${d} = v_x × ${fmt((2 * vy) / g)}. To undo a times, divide.`,
      `${d} ÷ ${fmt((2 * vy) / g)} = ${fmt(vx)}`,
    ],
    pick: {
      ask: 'Which steps tell you where the ball lands?',
      right: {
        math: ['t = {2 * v_y|g}', 'd = v_x * t'],
        why: 'Up speed sets how long it flies. Sideways speed sets how far it gets in that time.',
      },
      wrong: [
        {
          math: ['t = {v_y|g}', 'd = v_x * t'],
          why: 'That time only gets the ball to the top. It takes just as long to come back down, so you need the 2.',
        },
        {
          math: ['t = {2 * v_y|g}', 'd = v_y * t'],
          why: 'The time is right, but up speed only lifts the ball. Sideways speed is what carries it along.',
        },
      ],
    },
    why: 'Going up and going sideways are separate. Gravity only changes the up part, so the sideways speed never changes.',
  },
  {
    id: 'wall',
    title: 'Over the books',
    world: 'desk',
    after: 'throw',
    motion: arc,
    free: ['vy', 'vx'],
    vars: { vx: VX, vy: VY, g: G },
    mission: (v) => `Clear the ${fmt(v.wall)} m stack of books and land in the circle, ${fmt(v.d)} m away.`,
    dragTip: 'Drag the top of the throw. Lots of throws reach the circle, but which ones clear the books?',
    lines: [
      {
        sym: 'h',
        label: 'top height',
        unit: 'm',
        axis: 'y',
        math: 'h = {v_y^2|2 * g}',
        words: 'top height equals up speed squared, divided by 2 times gravity',
        goal: (v) => ({ n: v.wall, over: true }),
      },
      airLine,
      distanceLine,
    ],
    reading: 'The formulas work as a chain. The up speed you choose sets h and t, and then t goes into the last line.',
    handle: topHandle,
    explore: { given: { g: 10, d: 30, wall: 12 }, answer: { vy: 20, vx: 7.5 }, start: { vy: 10, vx: 15 } },
    pool: [
      { given: { g: 10, d: 36, wall: 16 }, answer: { vy: 20, vx: 9 } },
      { given: { g: 10, d: 24, wall: 9 }, answer: { vy: 15, vx: 8 } },
      { given: { g: 10, d: 32, wall: 17 }, answer: { vy: 20, vx: 8 } },
      { given: { g: 10, d: 45, wall: 8 }, answer: { vy: 15, vx: 15 } },
      { given: { g: 10, d: 50, wall: 26 }, answer: { vy: 25, vx: 10 } },
    ],
    steps: ({ given: { g, d, wall }, answer: { vy, vx } }) => [
      `Pick an up speed that gets over ${wall} m. Try a few: 10 gives 5 m, 15 gives 11.25 m, 20 gives 20 m.`,
      `Now find the time in the air from the up speed you picked, then divide ${d} by it.`,
      `One answer: up speed ${vy} reaches ${fmt((vy * vy) / (2 * g))} m and stays up ${fmt((2 * vy) / g)} s. Then ${d} ÷ ${fmt((2 * vy) / g)} = ${fmt(vx)} sideways.`,
    ],
    pick: {
      ask: 'You need to clear the books first. Which formula gives the top height?',
      right: {
        math: ['h = {v_y^2|2 * g}'],
        why: 'Up speed is squared, so throwing up twice as fast goes four times as high.',
      },
      wrong: [
        { math: ['h = v_y * t'], why: 'That would be right if gravity never slowed the ball down. It would just keep climbing.' },
        { math: ['h = {v_x * v_y|g}'], why: 'That gives how far along the top is, not how high. Sideways speed never changes the height.' },
      ],
    },
    why: 'There are lots of right answers. A higher throw stays up longer, so it needs less sideways speed.',
  },
  {
    id: 'moon',
    title: 'Moon throw',
    world: 'moon',
    after: 'wall',
    motion: arc,
    free: ['vy'],
    vars: { vx: VX, vy: { ...VY, min: 0.5, max: 10 }, g: G },
    mission: (v) => `Same throw, but on the Moon, where gravity is only 1.6. Land in the circle, ${fmt(v.d)} m away.`,
    dragTip: 'Drag the top of the throw up. The faint line is the same throw on Earth.',
    lines: [airLine, distanceLine],
    reading: 'Same formulas as on Earth. Only g has changed, from 10 to 1.6.',
    handle: { at: topHandle.at, set: (p, v) => ({ vy: Math.sqrt(2 * v.g * Math.max(0.05, p.y)) }) },
    explore: { given: { vx: 6, g: 1.6, d: 30 }, answer: { vy: 4 }, start: { vy: 2 } },
    pool: [
      { given: { vx: 5, g: 1.6, d: 40 }, answer: { vy: 6.4 } },
      { given: { vx: 4, g: 1.6, d: 24 }, answer: { vy: 4.8 } },
      { given: { vx: 3, g: 1.6, d: 30 }, answer: { vy: 8 } },
      { given: { vx: 7, g: 1.6, d: 28 }, answer: { vy: 3.2 } },
      { given: { vx: 9, g: 1.6, d: 45 }, answer: { vy: 4 } },
    ],
    steps: ({ given: { vx, g, d }, answer: { vy } }) => [
      `Work backwards. How long must it stay up? ${d} ÷ ${vx} = ${fmt(d / vx)} seconds.`,
      `So ${fmt(d / vx)} = 2 × up speed ÷ ${g}. Undo the ÷ ${g} by multiplying, then undo the 2 × by halving.`,
      `${fmt(d / vx)} × ${g} = ${fmt((d / vx) * g)}, and half of that is ${fmt(vy)}`,
    ],
    pick: {
      ask: 'This time up speed is missing. Which steps work backwards to find it?',
      right: {
        math: ['t = {d|v_x}', 'v_y = {g * t|2}'],
        why: 'You undo each step of the throw, starting from the end.',
      },
      wrong: [
        {
          math: ['t = d * v_x', 'v_y = {g * t|2}'],
          why: 'Test it with easy numbers: going 10 m at 5 m/s takes 2 seconds, not 50. So you need to divide.',
        },
        {
          math: ['t = {d|v_x}', 'v_y = g * t'],
          why: 'The time is right, but the ball only climbs for half of it. This would throw it up twice as fast as it needs.',
        },
      ],
    },
    why: 'Gravity is on the bottom of the time formula. Make it about 6 times smaller and the ball stays up about 6 times longer.',
  },
  {
    id: 'weave',
    title: 'Wave weave',
    world: 'desk',
    after: 'wall',
    motion: weave,
    free: ['A', 'L'],
    vars: {
      A: { sym: 'A', label: 'swing (amplitude)', unit: 'm', axis: 'z', min: 1, max: 9 },
      L: { sym: 'λ', label: 'wavelength (lambda)', unit: 'm', axis: 'x', min: 8, max: 40 },
      x1: { sym: 'x', probe: true, label: 'how far along', unit: 'm', axis: 'x', min: 0, max: 40 },
    },
    mission: (v) => {
      const xs = ringsFor(v).map((r) => fmt(r.x));
      return `Weave through every ring. They're ${xs.slice(0, -1).join(', ')} and ${xs.at(-1)} m along, each ${fmt(v.ringA)} m to the side, left then right.`;
    },
    dragTip: 'Drag the first bend of the path.',
    lines: [
      {
        sym: 'z',
        label: 'to the side',
        unit: 'm',
        axis: 'z',
        math: 'z = A * sin( 360° * {x|λ} )',
        words: 'distance to the side equals swing times the sine of 360 degrees times how far along, divided by wavelength',
        goal: (v) => {
          const ring = ringsFor(v).find((r) => Math.abs(r.x - v.x1) < 0.05);
          return ring && { n: ring.z };
        },
      },
    ],
    reading: 'λ is a Greek letter, said "lambda". The dot on the path shows z at the x in the formula.',
    handle: {
      at: (v) => ({ x: v.L / 4, y: 2, z: v.A }),
      set: (p) => ({ L: p.x * 4, A: p.z }),
    },
    explore: { given: { ringA: 5, ringL: 20, x1: 5 }, answer: { A: 5, L: 20 }, start: { A: 2, L: 32 } },
    pool: [
      { given: { ringA: 6, ringL: 16, x1: 4 }, answer: { A: 6, L: 16 } },
      { given: { ringA: 4, ringL: 24, x1: 6 }, answer: { A: 4, L: 24 } },
      { given: { ringA: 7, ringL: 28, x1: 7 }, answer: { A: 7, L: 28 } },
      { given: { ringA: 3, ringL: 12, x1: 3 }, answer: { A: 3, L: 12 } },
    ],
    steps: ({ given: { ringA, ringL } }) => [
      `A is how far the wave goes to the side. How far to the side are the rings?`,
      `λ is one full wave: left, right and back to left. Measure from the ring at ${fmt(ringL / 4)} m to the next one on the same side.`,
      `A is ${ringA}. λ is ${fmt(ringL * 1.25)} \u2212 ${fmt(ringL / 4)} = ${ringL}`,
    ],
    pick: {
      ask: 'Which formula swings from side to side, over and over?',
      right: {
        math: ['z = A * sin( 360° * {x|λ} )'],
        why: 'Each time you go one wavelength along, sin does one full swing.',
      },
      wrong: [
        { math: ['z = A * {x|λ}'], why: 'With no sin there is no swing. That is a straight line, drifting further and further to one side.' },
        { math: ['z = A * sin( 360° * {λ|x} )'], why: 'The division is upside down. The bends would bunch up at the start and then stretch out, so they would never line up with the rings.' },
      ],
    },
    why: 'Sine goes up to 1, down to \u22121 and back, over and over. A makes it wider and λ stretches it out.',
  },
];

/** Branches we plan to add. Shown faintly on the map. */
export const PLANNED: { id: string; title: string; after: string }[] = [
  { id: 'orbits', title: 'Orbits', after: 'moon' },
  { id: 'corkscrew', title: 'Corkscrew', after: 'weave' },
  { id: 'chance', title: 'Chance', after: 'wall' },
  { id: 'flow', title: 'Flow', after: 'wall' },
  { id: 'electricity', title: 'Electricity', after: 'flow' },
];

export const levelById = (id: string) => LEVELS.find((l) => l.id === id)!;

export function clampVar(info: VarInfo, n: number): number {
  return Math.round(Math.min(info.max, Math.max(info.min, n)) * 10) / 10;
}

/** Does this curve follow the preferred one? It's the shape that counts, not which numbers made it. */
export function followsLine(level: Level, v: Vals, ideal: Vals): boolean {
  const { kind, position, duration } = level.motion;
  if (kind === 'dash') {
    if (Math.abs(v.t - ideal.t) > 0.25) return false;
    for (let s = 1; s <= ideal.t; s++) if (Math.abs(position(v, s).x - position(ideal, s).x) > 1) return false;
    return true;
  }
  const points = (w: Vals, n: number) => Array.from({ length: n + 1 }, (_, i) => position(w, (duration(w) * i) / n));
  const near = (from: P[], to: P[], limit: number) =>
    from.every((p) => to.some((q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) <= limit));
  const limit = kind === 'weave' ? 0.6 : 1;
  return near(points(ideal, 40), points(v, 300), limit) && near(points(v, 40), points(ideal, 300), limit);
}

/** Every letter in a level's formulas with its current number. Later lines can use earlier ones. */
export function symbolValues(level: Level, v: Vals): Vals {
  const out: Vals = {};
  for (const [k, info] of Object.entries(level.vars)) out[info.sym] = v[k];
  for (const l of level.lines) out[l.sym] = evaluate(parse(l.math).right, out);
  return out;
}
