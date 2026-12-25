import { expect, it } from 'vitest';
import { calc } from './calc';

it('does sums the way people write them', () => {
  expect(calc('36 / 4.5')).toBe(8);
  expect(calc('2 + 3 × 4')).toBe(14);
  expect(calc('10 ÷ 4 − 1')).toBe(1.5);
  expect(calc('-3^2')).toBe(-9);
  expect(calc('2^3^2')).toBe(512);
  expect(calc('√(3² + 4²)')).toBe(5);
  expect(calc('2π')).toBeCloseTo(6.283, 3);
  expect(calc('10*sin(30)')).toBeCloseTo(5);
  expect(calc('ln(e^2)')).toBeCloseTo(2);
  expect(calc('log2(32)')).toBe(5);
  expect(calc('8^(1/3)')).toBeCloseTo(2);
  expect(calc('2(3+4)')).toBe(14);
  expect(calc('3,5+1')).toBe(4.5);
});

it('says so when a sum is not finished', () => {
  for (const s of ['', '3+', '4/0', 'cat', '3)', '2 & 3', '1..2']) expect(calc(s), s).toBeNull();
});
