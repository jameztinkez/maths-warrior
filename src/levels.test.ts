import { describe, expect, it } from 'vitest';
import { evaluate, parse } from './formula';
import { LEVELS, clampVar, fmt, followsLine, levelById, symbolValues, type Vals } from './levels';

describe.each(LEVELS)('$title', (level) => {
  const all = [level.explore, ...level.pool];

  it('every listed answer wins and is in range', () => {
    for (const p of all) {
      expect(level.motion.judge({ ...p.given, ...p.answer }), JSON.stringify(p)).toMatchObject({ ok: true });
      for (const k of level.free) expect(clampVar(level.vars[k], p.answer[k])).toBeCloseTo(p.answer[k]);
    }
  });

  it('asks a fair formula question', () => {
    const all = [level.pick.right, ...level.pick.wrong];
    expect(all).toHaveLength(3);
    expect(new Set(all.map((c) => c.math.join())).size).toBe(3);
    for (const c of all) expect(c.why).toBeTruthy();
    // Work every choice through with a real puzzle: the right one agrees with the level, the wrong ones don't.
    const known = new Set([...Object.values(level.vars), ...level.lines, ...(level.pick.extra ?? [])].map((x) => x.sym));
    for (const p of level.pool) {
      const truth = symbolValues(level, { ...p.given, ...p.answer });
      const run = (math: string[]) => {
        const now: Vals = { ...truth, v: 1 };
        return math.every((m) => {
          const f = parse(m);
          expect(known).toContain(f.left);
          now[f.left] = evaluate(f.right, now);
          return Math.abs(now[f.left] - truth[f.left]) < 1e-6;
        });
      };
      expect(run(level.pick.right.math)).toBe(true);
      for (const w of level.pick.wrong) expect(run(w.math), `${w.math} ${JSON.stringify(p)}`).toBe(false);
    }
  });

  it('the preferred line is the answer, and the start is not on it', () => {
    for (const p of all) {
      const ideal = { ...p.given, ...p.answer };
      expect(followsLine(level, ideal, ideal)).toBe(true);
      expect(followsLine(level, { ...p.given, ...level.explore.start }, ideal)).toBe(false);
    }
  });

  it('does not start solved', () => {
    for (const p of all) expect(level.motion.judge({ ...p.given, ...level.explore.start }).ok).toBe(false);
  });

  it('the solve puzzles never reuse the drag puzzle', () => {
    for (const p of level.pool) expect(p.given).not.toEqual(level.explore.given);
  });

  it('answers that are off by 1 lose', () => {
    if (level.id === 'wall') return; // many right answers
    for (const p of level.pool)
      for (const k of level.free)
        for (const by of [-1, 1]) {
          const v = { ...p.given, ...p.answer, [k]: p.answer[k] + by };
          if (k === 'L') continue; // small stretches drift out slowly, checked below
          expect(level.motion.judge(v).ok, `${k} ${JSON.stringify(v)}`).toBe(false);
        }
  });

  it('the handle sits on the path and dragging it to itself changes nothing', () => {
    for (const p of all) {
      const v: Vals = { ...p.given, ...p.answer };
      const h = level.handle.at(v);
      const back = level.handle.set(h, v);
      for (const k of level.free) expect(back[k]).toBeCloseTo(v[k]);
      const T = level.motion.duration(v);
      let near = Infinity;
      for (let i = 0; i <= 2000; i++) {
        const q = level.motion.position(v, (T * i) / 2000);
        near = Math.min(near, Math.hypot(q.x - h.x, q.y - h.y, q.z - h.z));
      }
      expect(near).toBeLessThan(0.05);
    }
  });

  it('the formula agrees with the motion, and the worked steps give the answer', () => {
    for (const p of all) {
      const v: Vals = { ...p.given, ...p.answer };
      const last = level.lines.at(-1)!;
      expect(symbolValues(level, v)[last.sym]).toBeCloseTo(last.goal!(v)!.n);
      const end = level.motion.position(v, level.motion.duration(v));
      if (level.motion.kind !== 'weave') expect(end.x).toBeCloseTo(v.d);
      const steps = level.steps(p);
      for (const k of level.free) expect(steps.at(-1)).toContain(fmt(p.answer[k]));
      // hints must not hand over the final sum
      expect(steps.slice(0, -1).join(' ')).not.toContain(steps.at(-1));
    }
  });
});

it('a low throw reaches the circle but hits the books', () => {
  const l = levelById('wall');
  const low = { ...l.explore.given, ...l.explore.start };
  expect(l.motion.judge({ ...low, wall: 0 }).ok).toBe(true);
  expect(l.motion.judge(low)).toMatchObject({ ok: false, crash: true });
});

it('every "over the books" puzzle has a low throw that fails', () => {
  const l = levelById('wall');
  for (const p of l.pool) {
    const vy = 5;
    const v = { ...p.given, vy, vx: p.given.d };
    expect(l.motion.judge(v)).toMatchObject({ ok: false, crash: true });
  }
});

it('a wrong wave length misses', () => {
  const l = levelById('weave');
  for (const p of l.pool)
    for (const f of [0.5, 0.75, 1.25, 2]) {
      expect(l.motion.judge({ ...p.given, ...p.answer, L: p.answer.L * f }).ok).toBe(false);
    }
});

it('the wrong formulas do what their explanations say', () => {
  // Throw: leaving out the 2 gives the time to the top.
  const v = { vx: 12, vy: 10, g: 10, d: 24 };
  const arc = levelById('throw');
  const top = arc.motion.position(v, v.vy / v.g);
  expect(top.y).toBeCloseTo((v.vy * v.vy) / (2 * v.g));
  // Books: sideways x up / gravity is how far along the top is.
  expect(top.x).toBeCloseTo((v.vx * v.vy) / v.g);
  // Moon: forgetting to halve doubles the up speed; the right steps give the answer.
  for (const { given, answer } of levelById('moon').pool) {
    const time = given.d / given.vx;
    expect((time * given.g) / 2).toBeCloseTo(answer.vy);
    expect(time * given.g).toBeCloseTo(answer.vy * 2);
  }
});

it('any numbers that draw the preferred line count, and a hit on another line does not', () => {
  const l = levelById('throw');
  const ideal = { vx: 8, vy: 20, g: 10, d: 32 };
  const sameShape = { ...ideal, vx: 8 * 1.2, vy: 24, g: 14.4 };
  const higher = { ...ideal, vx: 6.4, vy: 25 };
  for (const v of [sameShape, higher]) expect(l.motion.judge(v).ok).toBe(true);
  expect(followsLine(l, sameShape, ideal)).toBe(true);
  expect(followsLine(l, higher, ideal)).toBe(false);
});
