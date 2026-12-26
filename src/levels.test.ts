import { describe, expect, it } from 'vitest';
import { clampVar, dice, fmt, follows, meets, rightMath, symbolValues, type Kit, type Level, type Vals } from './core';
import { letters, parse, solveFor } from './formula';
import { PALETTES } from './kit';
import { BRANCHES, LEVELS, levelById } from './levels';

/** Stands in for the 3D tools: writes down what was drawn and refuses bad numbers. */
function recorder(world: Level['world']) {
  const log: string[] = [];
  const call = (name: string) => (...args: unknown[]) => {
    const text = JSON.stringify(args, (_, x) => {
      if (typeof x === 'number' && !Number.isFinite(x)) throw new Error(`${name} was given ${x}`);
      if (x === undefined) return '-';
      return typeof x === 'number' ? Number(x.toFixed(6)) : x;
    });
    if (/NaN|undefined|Infinity|"[^"]*–/.test(text)) throw new Error(`${name} was given ${text.slice(0, 200)}`);
    log.push(name + text);
  };
  const kit = { pal: PALETTES[world], line: call('line'), ball: call('ball'), box: call('box'), rod: call('rod'), cone: call('cone'), ring: call('ring'), disc: call('disc'), strip: call('strip'), label: call('label'), page: call('page') } as Kit;
  return { kit, log };
}
const good = (s: string) => { expect(s).toBeTruthy(); expect(s).not.toMatch(/NaN|undefined|Infinity|–/); };

it('the tree hangs together', () => {
  expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
  for (const l of LEVELS) {
    expect(BRANCHES.map((b) => b.id)).toContain(l.branch);
    for (const a of [l.after, ...(l.also ?? [])]) if (a) expect(LEVELS.findIndex((x) => x.id === a), `${l.id} after ${a}`).toBeGreaterThanOrEqual(0);
    // Follow the chain back to the start.
    let at: Level | undefined = l, hops = 0;
    while (at?.after && hops++ < 50) at = levelById(at.after);
    expect(at?.after, l.id).toBeNull();
  }
});

describe.each(LEVELS)('$id: $title', (level) => {
  const every = [level.explore, ...level.pool];
  const full = (p: { given: Vals; answer: Vals }): Vals => ({ ...p.given, ...p.answer });
  const range = (k: string) => level.vars[k].max - level.vars[k].min;
  const roll = dice(level.id.length * 31 + level.id.charCodeAt(0));
  /** The puzzle with its free numbers moved anywhere they can go. */
  const anywhere = (given: Vals, keys = level.free): Vals => ({ ...given, ...Object.fromEntries(keys.map((k) => [k, clampVar(level.vars[k], level.vars[k].min + roll() * range(k))])) });

  it('every listed answer wins, can be typed, and meets every goal', () => {
    expect(level.pool.length).toBeGreaterThanOrEqual(5);
    for (const p of every) {
      const v = full(p);
      expect(level.judge(v), JSON.stringify(v)).toMatchObject({ ok: true });
      expect(Object.keys(p.answer).sort()).toEqual([...level.free].sort());
      for (const [k, info] of Object.entries(level.vars)) {
        expect(v[k], `${k} in ${JSON.stringify(v)}`).toBeDefined();
        expect(clampVar(info, v[k]), `${k} in ${JSON.stringify(v)}`).toBeCloseTo(v[k], 4);
      }
      const now = symbolValues(level, v);
      for (const l of level.lines) {
        const goal = l.goal?.(v);
        if (goal) expect(meets(goal, now[l.sym]), `${l.sym} = ${now[l.sym]}, goal ${JSON.stringify(goal)} in ${JSON.stringify(v)}`).toBe(true);
        expect(now[l.sym], l.sym).not.toBeNaN();
      }
    }
    expect(level.lines.some((l) => l.goal)).toBe(true);
  });

  it('does not start solved, or on the preferred line', () => {
    for (const p of every) {
      const start = { ...p.given, ...level.explore.start };
      expect(level.judge(start).ok, JSON.stringify(start)).toBe(false);
      expect(follows(level, start, full(p)), JSON.stringify(start)).toBe(false);
      expect(follows(level, full(p), full(p))).toBe(true);
    }
  });

  it('gives solving its own puzzles', () => {
    const seen = every.map((p) => JSON.stringify(p.given));
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('a clearly wrong answer loses', () => {
    if (level.many) return;
    for (const p of level.pool) for (const k of level.free) for (const by of [-0.15, 0.15]) {
      const n = clampVar(level.vars[k], p.answer[k] + by * range(k));
      if (Math.abs(n - p.answer[k]) < 0.1 * range(k)) continue;
      expect(level.judge({ ...full(p), [k]: n }).ok, `${k} = ${n} in ${JSON.stringify(p)}`).toBe(false);
    }
  });

  it('the ticks beside the formula agree with the result', () => {
    for (let i = 0; i < 300; i++) {
      const v = anywhere(every[i % every.length].given);
      const now = symbolValues(level, v);
      const goals = level.lines.flatMap((l) => { const g = l.goal?.(v); return g ? [{ g, n: now[l.sym] }] : []; });
      if (level.judge(v).ok) for (const { g, n } of goals) expect(meets({ ...g, tol: (g.tol ?? 1) * 1.3 }, n) || g.over || g.under, JSON.stringify(v)).toBe(true);
    }
  });

  it('asks a fair formula question', () => {
    const { wrong, extra = [], right, ask } = level.pick;
    const all = [rightMath(level), ...wrong.map((w) => w.math)];
    good(ask); good(right.why);
    wrong.forEach((w) => good(w.why));
    expect(all).toHaveLength(3);
    expect(new Set(all.map((m) => m.join())).size).toBe(3);
    const known = new Set([...Object.values(level.vars), ...level.lines, ...extra].map((x) => x.sym));
    for (const m of all.flat()) for (const s of [parse(m).left, ...letters(parse(m).right)]) if (s !== 'e' && s !== 'π') expect([...known], `${s} in ${m}`).toContain(s);
    for (const p of level.pool) {
      const truth = { ...symbolValues(level, full(p)) };
      for (const l of level.lines) { const g = l.goal?.(full(p)); if (g && !g.over && !g.under && !(l.sym in p.answer)) truth[l.sym] ??= g.n; }
      const agrees = (math: string[], tol: number) => {
        const now = { ...truth };
        return math.every((m) => {
          const f = parse(m);
          now[f.left] = solveFor(m, now);
          return Math.abs(now[f.left] - truth[f.left]) <= tol * Math.max(1, Math.abs(truth[f.left]));
        });
      };
      expect(agrees(rightMath(level), 0.06), `right choice, ${JSON.stringify(p)}`).toBe(true);
      for (const w of wrong) expect(agrees(w.math, 0.02), `${w.math} also works for ${JSON.stringify(p)}`).toBe(false);
    }
  });

  it('the handle stays put when dragged to where it already is', () => {
    for (const p of every) {
      const v = full(p);
      const back = level.handle.set(level.handle.at(v), v);
      for (const k in back) if (level.free.includes(k)) expect(Math.abs(clampVar(level.vars[k], back[k]) - v[k]), `${k} from ${JSON.stringify(v)}`).toBeLessThanOrEqual((level.vars[k].step ?? 0.1) * 1.01);
      for (const far of [[-50, -50, -50], [90, 60, 40], [0, 0, 0]] as [number, number, number][]) {
        const next = level.handle.set(far, v);
        for (const k of level.free) if (k in next) expect(clampVar(level.vars[k], next[k]), `${k} dragged to ${far}`).not.toBeNaN();
      }
    }
  });

  it('the words make sense', () => {
    good(level.dragTip); good(level.reading); good(level.why);
    for (const p of every) {
      good(level.mission(p.given));
      if (level.openMission) good(level.openMission(p.given));
      const steps = level.steps(p);
      steps.forEach(good);
      expect(steps.length).toBeGreaterThanOrEqual(3);
      for (const k of level.free) expect(steps.at(-1), `${k} in the last step`).toContain(fmt(p.answer[k]));
      good(level.judge(full(p)).text);
      good(level.judge({ ...p.given, ...level.explore.start }).text);
    }
  });

  it('draws anything it could be asked to, without bad numbers', () => {
    const editable = Object.keys(level.vars).filter((k) => !level.vars[k].fixed);
    for (let i = 0; i < 40; i++) {
      const p = every[i % every.length];
      const v = i < every.length ? full(p) : i % 2 ? anywhere(p.given) : anywhere(p.given, editable);
      const T = level.T(v);
      expect(T, JSON.stringify(v)).toBeGreaterThan(0);
      expect(level.curve(v).flat().every(Number.isFinite), `curve for ${JSON.stringify(v)}`).toBe(true);
      const verdict = level.judge(v);
      good(verdict.text);
      if (verdict.gap) expect([...verdict.gap.from, ...verdict.gap.to].every(Number.isFinite)).toBe(true);
      for (const t of [null, 0, T * 0.37, T]) {
        const { kit, log } = recorder(level.world);
        try { level.draw(kit, v, { t, known: true }); } catch (e) { throw new Error(`${(e as Error).message}, with ${JSON.stringify(v)} at ${t}`); }
        expect(log.length).toBeGreaterThan(3);
        expect(log.length, 'things drawn at once').toBeLessThan(700);
      }
      if (level.chase) expect([...level.chase(v, T / 2).eye, ...level.chase(v, T / 2).look].every(Number.isFinite)).toBe(true);
    }
  });

  it('gives nothing away while solving', () => {
    for (const p of level.pool) {
      const shot = (v: Vals) => {
        const { kit, log } = recorder(level.world);
        level.draw(kit, v, { t: null, known: false });
        return log.join('\n');
      };
      const a = shot(anywhere(p.given)), b = shot(anywhere(p.given));
      expect(a === b, `the picture changes with the answer, ${JSON.stringify(p.given)}`).toBe(true);
      for (const l of level.lines) expect(l.goal?.(anywhere(p.given))).toEqual(l.goal?.(anywhere(p.given)));
    }
  });
});

it('a ring or bucket is no bigger than the miss it allows', () => {
  // How far off a shot may be, in the units of the picture.
  const allowed: Record<string, number> = { lines: 0.4 * (17 / 16), turn: 0.6 * (25 / 24), rule: 0.5 * (17 / 24), fountain: 0.8 };
  for (const [id, off] of Object.entries(allowed)) {
    const l = levelById(id);
    const { kit, log } = recorder(l.world);
    l.draw(kit, { ...l.explore.given, ...l.explore.answer }, { t: null, known: false });
    const rings = log.filter((s) => s.startsWith('ring')).map((s) => JSON.parse(s.slice(4)) as [unknown, unknown, number, number]);
    expect(rings.length, id).toBeGreaterThan(0);
    for (const [, , r, tube] of rings) {
      expect(r - tube, id).toBeGreaterThanOrEqual(off * 0.99);
      expect(r - tube, id).toBeLessThan(off * 1.25);
    }
  }
});

it('a beam with the right slope and the wrong start says so', () => {
  const l = levelById('lines'), v = { x1: 3, y1: 2.6, x2: 8, y2: 8.6, m: 1.2 };
  expect(l.judge({ ...v, c: -1.6 })).toMatchObject({ ok: false, text: expect.stringContaining('your slope is right') });
  expect(l.judge({ ...v, c: -1 }).ok).toBe(true);
});

it('every "over the books" puzzle has a low throw that reaches the circle but hits the books', () => {
  const l = levelById('wall');
  for (const p of [l.explore, ...l.pool]) {
    const low = { ...p.given, vy: 5, vx: p.given.d };
    expect(l.judge({ ...low, wall: 0 }).ok).toBe(true);
    expect(l.judge(low).ok).toBe(false);
  }
});

it('any numbers that draw the preferred line count, and a hit on another line does not', () => {
  const l = levelById('throw');
  const ideal = { vx: 8, vy: 20, g: 10, d: 32 };
  const sameShape = { ...ideal, vx: 8 * 1.2, vy: 24, g: 14.4 };
  const higher = { ...ideal, vx: 6.4, vy: 25 };
  for (const v of [sameShape, higher]) expect(l.judge(v).ok).toBe(true);
  expect(follows(l, sameShape, ideal)).toBe(true);
  expect(follows(l, higher, ideal)).toBe(false);
});

it('the marble really makes it round the loop, and weak or wild shots fail for the right reason', () => {
  const l = levelById('coaster');
  for (const p of [l.explore, ...l.pool]) {
    const v = { ...p.given, ...p.answer }, path = l.curve(v), end = path.at(-1)!;
    expect(Math.max(...path.filter((q) => q[0] < 8).map((q) => q[1])), 'over the top of the loop').toBeGreaterThan(6);
    expect(end[1], 'resting on the shelf').toBeCloseTo(1 + p.given.h + 0.45, 1);
    expect(l.judge({ ...v, F: p.answer.F * 1.4 }).text).toContain('far end');
    // Just enough for the bottom of the shelf's climb, but not for the top.
    expect(l.judge({ ...v, F: (p.given.m * p.given.g * p.given.h * 0.5 + p.given.f * 40) / p.given.p }).text).toMatch(/rolled back|loop/);
    // Every step of the ride is short, so the ball never jumps.
    for (let i = 1; i < path.length; i++) expect(Math.hypot(...path[i].map((n, j) => n - path[i - 1][j]))).toBeLessThan(2.5);
  }
});

it('an overloaded boat sinks, and a top-heavy one rolls over', () => {
  const boat = levelById('cargo'), tall = levelById('stack');
  expect(boat.judge({ ...boat.explore.given, m: 1200 }).text).toContain('sank');
  expect(tall.judge({ ...tall.explore.given, h: 8 }).text).toContain('over she goes');
});
