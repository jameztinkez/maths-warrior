import { expect, it } from 'vitest';
import { inLetters, letters, parse, solveFor, speak } from './formula';

it('works out powers, roots, fractions, signs and brackets', () => {
  expect(solveFor('d = {1|2} * a * t^2', { a: 4, t: 5 })).toBe(50);
  expect(solveFor('v^2 = u^2 + 2 * a * d', { u: 3, a: 2, d: 4 })).toBe(5);
  expect(solveFor('T = 2 * π * sqrt({r^3|G * M})', { r: 10, G: 1, M: 1000 })).toBeCloseTo(2 * Math.PI);
  expect(solveFor('V = V_0 * (1 - e^(-{t|R * C}))', { V_0: 10, t: 2, R: 1, C: 2 })).toBeCloseTo(6.321, 3);
  expect(solveFor('P = C(n, k) * p^k * (1 - p)^(n - k)', { n: 6, k: 2, p: 0.5 })).toBeCloseTo(15 / 64);
  expect(solveFor('y = -a * x + 3', { a: 2, x: 4 })).toBe(-5);
  expect(solveFor('z = A * sin(360° * {x|λ})', { A: 5, x: 5, λ: 20 })).toBeCloseTo(5);
  expect(solveFor('t = log2({N|a})', { N: 48, a: 3 })).toBeCloseTo(4);
});

it('knows its letters, reads itself aloud and rejects nonsense', () => {
  expect([...letters(parse('d = {v_x * t|2}').right)]).toEqual(['v_x', 't']);
  expect(speak('d = v * t^2', (s) => ({ d: 'distance', v: 'speed', t: 'time' })[s]!)).toBe('distance equals speed times time squared');
  expect(inLetters('v_y = g * t')).toContain('<sub>y</sub>');
  expect(() => parse('d = (a + b')).toThrow();
  expect(() => parse('d = a b')).toThrow();
});
