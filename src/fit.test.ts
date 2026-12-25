import { expect, test } from 'vitest';
import { fitFor } from './fit';

const PHONE: [number, number] = [390, 844];

test('a computer keeps its layout', () => {
  expect(fitFor(1440, 800, [1440, 900], false)).toEqual({ side: false, compact: false, typing: false });
});

test('a phone stacks upright and goes side by side when turned, whichever way the device reports its size', () => {
  for (const s of [PHONE, [844, 390] as [number, number]]) {
    expect(fitFor(390, 664, s, false)).toEqual({ side: false, compact: true, typing: false });
    expect(fitFor(750, 340, s, false)).toEqual({ side: true, compact: true, typing: false });
  }
});

test('the keyboard is noticed either way up, and does not make an upright phone go side by side', () => {
  expect(fitFor(390, 330, PHONE, true)).toEqual({ side: false, compact: true, typing: true });
  expect(fitFor(750, 150, PHONE, true)).toEqual({ side: true, compact: true, typing: true });
});

test('a box with the focus but no keyboard changes nothing', () => {
  expect(fitFor(390, 664, PHONE, true).typing).toBe(false);
  expect(fitFor(750, 300, PHONE, true).typing).toBe(false);
});
