// How the play screen is laid out for the space there is, including when a phone's keyboard is open.

export type Fit = {
  side: boolean; // picture and formula next to each other, for a phone on its side
  compact: boolean; // phone-sized controls
  typing: boolean; // the on-screen keyboard is taking up part of the screen
};

/**
 * `w` and `h` are what can be seen right now, without the keyboard. `screen` is the whole device, either way up.
 * `field` says whether something that can be typed in has the focus on a touch screen.
 */
export function fitFor(w: number, h: number, screen: [number, number], field: boolean): Fit {
  const short = Math.min(...screen), long = Math.max(...screen);
  const upright = w <= short * 1.15;
  const side = h < 520 && w >= 560;
  return { side, compact: side || w < 760, typing: field && h < (upright ? long : short) * 0.62 };
}
