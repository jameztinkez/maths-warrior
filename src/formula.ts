// Formulas are written once, as text, and used three ways: shown in letters,
// shown with numbers, and worked out.
//
//   d = {1|2} * a * t^2      {top|bottom} is a fraction, * is times
//   z = A * sin( 360° * {x|λ} )
//   v_y is v with a small y, and ^2 is squared

export type Node =
  | { t: 'mul' }
  | { t: 'num'; text: string; n: number }
  | { t: 'sym'; sym: string; pow: boolean }
  | { t: 'frac'; top: Node[]; bottom: Node[] }
  | { t: 'sin'; of: Node[] };

export interface Formula { left: string; right: Node[] }

const cache = new Map<string, Formula>();

export function parse(math: string): Formula {
  const hit = cache.get(math);
  if (hit) return hit;
  const [left, rest] = math.split(' = ');
  const toks = rest.match(/sin\(|[{}|)]|[^\s{}|()]+/g) ?? [];
  let i = 0;
  const seq = (stop: string): Node[] => {
    const out: Node[] = [];
    while (i < toks.length && toks[i] !== stop) {
      const k = toks[i++];
      if (k === '*') out.push({ t: 'mul' });
      else if (k === '{') out.push({ t: 'frac', top: seq('|'), bottom: seq('}') });
      else if (k === 'sin(') out.push({ t: 'sin', of: seq(')') });
      else if (/^[\d.]+°?$/.test(k)) out.push({ t: 'num', text: k, n: parseFloat(k) });
      else out.push({ t: 'sym', sym: k.replace('^2', ''), pow: k.endsWith('^2') });
    }
    if (stop && toks[i] !== stop) throw new Error(`Missing ${stop} in ${math}`);
    i++;
    return out;
  };
  const f = { left, right: seq('') };
  cache.set(math, f);
  return f;
}

export function evaluate(nodes: Node[], values: Record<string, number>): number {
  return nodes.reduce((acc, n) => {
    switch (n.t) {
      case 'mul': return acc;
      case 'num': return acc * n.n;
      case 'sym': return acc * (n.pow ? values[n.sym] ** 2 : values[n.sym]);
      case 'frac': return (acc * evaluate(n.top, values)) / evaluate(n.bottom, values);
      case 'sin': return acc * Math.sin((evaluate(n.of, values) * Math.PI) / 180);
    }
  }, 1);
}

/** One letter, slanted, with its small label if it has one. */
export function letter(sym: string): string {
  const [main, sub] = sym.split('_');
  return `<i class="let">${main}${sub ? `<sub>${sub}</sub>` : ''}</i>`;
}

/**
 * Build the right-hand side as HTML. `slot` decides what stands in for each letter;
 * with numbers in place the times signs have to be written out.
 */
export function render(nodes: Node[], slot: (sym: string) => string, times: boolean): string {
  return nodes
    .map((n) => {
      switch (n.t) {
        case 'mul': return times ? '<span class="op">×</span>' : '';
        case 'num': return `<span>${n.text}</span>`;
        case 'sym': return `<span class="q">${slot(n.sym)}${n.pow ? '<sup>2</sup>' : ''}</span>`;
        case 'frac': return `<span class="frac"><span>${render(n.top, slot, times)}</span><span>${render(n.bottom, slot, times)}</span></span>`;
        case 'sin': return `<span>sin(</span>${render(n.of, slot, times)}<span>)</span>`;
      }
    })
    .join('');
}

/** The whole formula in letters. */
export const inLetters = (math: string) => {
  const f = parse(math);
  return `${letter(f.left)}<span class="op">=</span>${render(f.right, letter, false)}`;
};
