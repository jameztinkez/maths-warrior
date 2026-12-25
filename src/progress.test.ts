import { expect, it, vi } from 'vitest';

vi.stubGlobal('location', { search: '' });
const { LINE_BONUS, POINTS, pointsFor } = await import('./progress');

it('pays full points to the 3rd attempt, half to the 10th, then the minimum for ever', () => {
  expect([1, 3, 4, 10, 11, 500].map((n) => pointsFor('solve', n))).toEqual([200, 200, 100, 100, 50, 50]);
});

it('dragging is always half of solving, and tweaking is always in between', () => {
  for (const n of [1, 3, 4, 10, 11, 99]) {
    const solve = pointsFor('solve', n);
    expect(pointsFor('drag', n)).toBe(solve / 2);
    expect(pointsFor('tweak', n)).toBeGreaterThan(solve / 2);
    expect(pointsFor('tweak', n, true)).toBeLessThan(solve);
    expect(Number.isInteger(pointsFor('tweak', n, true))).toBe(true);
  }
  expect(POINTS.tweak + LINE_BONUS).toBeLessThan(POINTS.solve);
});
