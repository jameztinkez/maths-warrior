// Formulas are written once, as text, and used four ways: shown in letters,
// shown with numbers, read aloud, and worked out.
//
//   d = {1|2} * a * t^2          {top|bottom} is a fraction, * is times
//   z = A * sin(360° * {x|λ})    sin and cos work in degrees
//   V = V_0 * (1 - e^(-{t|R * C}))
//   v_y is v with a small y; ^ is a power; sqrt( ) is a root; C(n, k) counts choices

export type Node =
  | { t: 'num'; text: string; n: number }
  | { t: 'sym'; sym: string }
  | { t: 'mul'; of: Node[] }
  | { t: 'sum'; of: { neg: boolean; node: Node }[] }
  | { t: 'frac'; top: Node; bottom: Node }
  | { t: 'pow'; base: Node; to: Node }
  | { t: 'group'; of: Node }
  | { t: 'fn'; name: 'sin' | 'cos' | 'sqrt' | 'log'; of: Node }
  | { t: 'choose'; n: Node; k: Node };

/** `power` is there when the left side is squared, as in v^2 = u^2 + 2ad. */
export interface Formula { left: string; power: number; right: Node }

const cache = new Map<string, Formula>();
const FN: Record<string, 'sin' | 'cos' | 'sqrt' | 'log'> = { sin: 'sin', cos: 'cos', sqrt: 'sqrt', log2: 'log' };

export function parse(math: string): Formula {
  const hit = cache.get(math);
  if (hit) return hit;
  const cut = math.indexOf(' = ');
  const [left, power] = math.slice(0, cut).split('^');
  const toks = math.slice(cut + 3).match(/\d*\.?\d+°?|[A-Za-zα-ωΑ-Ω]\w*'?|[-+*^(){}|,]/g) ?? [];
  let i = 0;
  const fail = (what: string): never => { throw new Error(`${what} in "${math}" at ${toks.slice(i).join(' ')}`); };
  const eat = (k: string) => { if (toks[i++] !== k) fail(`Missing ${k}`); };

  const sum = (): Node => {
    const of: { neg: boolean; node: Node }[] = [];
    let neg = false;
    if (toks[i] === '-') { neg = true; i++; }
    of.push({ neg, node: product() });
    while (toks[i] === '+' || toks[i] === '-') of.push({ neg: toks[i++] === '-', node: product() });
    return of.length === 1 && !neg ? of[0].node : { t: 'sum', of };
  };
  const product = (): Node => {
    const of = [power_()];
    while (toks[i] === '*') { i++; of.push(power_()); }
    return of.length === 1 ? of[0] : { t: 'mul', of };
  };
  const power_ = (): Node => {
    const base = atom();
    if (toks[i] !== '^') return base;
    i++;
    if (toks[i] !== '(') return { t: 'pow', base, to: atom() };
    i++;
    const to = sum();
    eat(')');
    return { t: 'pow', base, to };
  };
  const atom = (): Node => {
    const k = toks[i++];
    if (k === undefined) return fail('Unexpected end');
    if (k === '(') { const of = sum(); eat(')'); return { t: 'group', of }; }
    if (k === '{') { const top = sum(); eat('|'); const bottom = sum(); eat('}'); return { t: 'frac', top, bottom }; }
    if (/^[\d.]/.test(k)) return { t: 'num', text: k, n: parseFloat(k) };
    if (toks[i] === '(' && FN[k]) { i++; const of = sum(); eat(')'); return { t: 'fn', name: FN[k], of }; }
    if (toks[i] === '(' && k === 'C') { i++; const n = sum(); eat(','); const c = sum(); eat(')'); return { t: 'choose', n, k: c }; }
    if (!/^[A-Za-zα-ωΑ-Ω]/.test(k)) return fail(`Unexpected ${k}`);
    return { t: 'sym', sym: k };
  };

  const f = { left, power: power ? Number(power) : 1, right: sum() };
  if (i < toks.length) fail('Left over text');
  cache.set(math, f);
  return f;
}

export type Values = Record<string, number>;

export function evaluate(n: Node, v: Values): number {
  switch (n.t) {
    case 'num': return n.n;
    case 'sym':
      if (n.sym in v) return v[n.sym];
      return n.sym === 'π' ? Math.PI : n.sym === 'e' ? Math.E : NaN;
    case 'mul': return n.of.reduce((a, m) => a * evaluate(m, v), 1);
    case 'sum': return n.of.reduce((a, m) => a + (m.neg ? -1 : 1) * evaluate(m.node, v), 0);
    case 'frac': return evaluate(n.top, v) / evaluate(n.bottom, v);
    case 'pow': return evaluate(n.base, v) ** evaluate(n.to, v);
    case 'group': return evaluate(n.of, v);
    case 'choose': {
      const a = evaluate(n.n, v), k = evaluate(n.k, v);
      let out = 1;
      for (let j = 1; j <= k; j++) out = (out * (a - k + j)) / j;
      return out;
    }
    case 'fn': {
      const x = evaluate(n.of, v);
      if (n.name === 'sqrt') return Math.sqrt(x);
      if (n.name === 'log') return Math.log2(x);
      return Math[n.name]((x * Math.PI) / 180);
    }
  }
}

/** Work out the letter on the left. */
export const solveFor = (math: string, v: Values) => {
  const f = parse(math);
  return evaluate(f.right, v) ** (1 / f.power);
};

/** Every letter the right-hand side uses. */
export function letters(n: Node, out = new Set<string>()): Set<string> {
  if (n.t === 'sym') out.add(n.sym);
  else if (n.t === 'mul') n.of.forEach((m) => letters(m, out));
  else if (n.t === 'sum') n.of.forEach((m) => letters(m.node, out));
  else if (n.t === 'frac') { letters(n.top, out); letters(n.bottom, out); }
  else if (n.t === 'pow') { letters(n.base, out); letters(n.to, out); }
  else if (n.t === 'choose') { letters(n.n, out); letters(n.k, out); }
  else if (n.t === 'group' || n.t === 'fn') letters(n.of, out);
  return out;
}

// ---------------------------------------------------------------- showing it

/** One letter, slanted, with its small label if it has one. */
export function letter(sym: string): string {
  const [main, sub] = sym.split('_');
  const upright = main === 'π' ? ' up' : '';
  return `<i class="let${upright}">${main.replace('Δ', '<span class="let up">Δ</span>')}${sub ? `<sub>${sub}</sub>` : ''}</i>`;
}

const op = (s: string) => `<span class="op">${s}</span>`;
const isNum = (n: Node): boolean => n.t === 'num' || (n.t === 'pow' && isNum(n.base));

/**
 * Build one side as HTML. `slot` decides what stands in for each letter;
 * with numbers in place the times signs have to be written out.
 */
export function render(n: Node, slot: (sym: string) => string, times: boolean): string {
  const go = (m: Node) => render(m, slot, times);
  switch (n.t) {
    case 'num': return `<span>${n.text}</span>`;
    case 'sym': return `<span class="q">${n.sym === 'π' || n.sym === 'e' ? letter(n.sym) : slot(n.sym)}</span>`;
    case 'mul':
      return n.of.map((m, i) => (i && (times || (isNum(m) && isNum(n.of[i - 1]))) ? op('×') : '') + go(m)).join('');
    case 'sum':
      return n.of.map((m, i) => (i ? op(m.neg ? '−' : '+') : m.neg ? '<span>−</span>' : '') + go(m.node)).join('');
    case 'frac': return `<span class="frac"><span>${go(n.top)}</span><span>${go(n.bottom)}</span></span>`;
    case 'pow': return `<span class="q">${go(n.base)}<sup>${go(n.to)}</sup></span>`;
    case 'group': return `<span class="q"><span>(</span>${go(n.of)}<span>)</span></span>`;
    case 'choose': return `<span class="q"><span class="big">(</span><span class="stack"><span>${go(n.n)}</span><span>${go(n.k)}</span></span><span class="big">)</span></span>`;
    case 'fn':
      if (n.name === 'sqrt') return `<span class="root"><span class="tick">√</span><span class="under">${go(n.of)}</span></span>`;
      return `<span class="q"><span>${n.name === 'log' ? 'log<sub>2</sub>' : n.name}</span><span>(</span>${go(n.of)}<span>)</span></span>`;
  }
}

export const leftSide = (f: Formula, inner: string) => (f.power > 1 ? `<span class="q">${inner}<sup>${f.power}</sup></span>` : inner);

/** The whole formula in letters. */
export const inLetters = (math: string) => {
  const f = parse(math);
  return `${leftSide(f, letter(f.left))}${op('=')}${render(f.right, letter, false)}`;
};

/** The formula read aloud, for screen readers. `name` turns a letter into words. */
export function speak(math: string, name: (sym: string) => string): string {
  const say = (n: Node): string => {
    switch (n.t) {
      case 'num': return n.text;
      case 'sym': return n.sym === 'π' ? 'pi' : n.sym === 'e' ? 'e' : name(n.sym);
      case 'mul': return n.of.map(say).join(' times ');
      case 'sum': return n.of.map((m, i) => (m.neg ? 'minus ' : i ? 'plus ' : '') + say(m.node)).join(' ');
      case 'frac': return `${say(n.top)} divided by ${say(n.bottom)}`;
      case 'pow': return n.to.t === 'num' && n.to.n === 2 ? `${say(n.base)} squared` : `${say(n.base)} to the power ${say(n.to)}`;
      case 'group': return `open bracket ${say(n.of)} close bracket`;
      case 'choose': return `${say(n.n)} choose ${say(n.k)}`;
      case 'fn': return n.name === 'sqrt' ? `the square root of ${say(n.of)}` : n.name === 'log' ? `log base 2 of ${say(n.of)}` : `${n.name === 'sin' ? 'sine' : 'cosine'} of ${say(n.of)}`;
    }
  };
  const f = parse(math);
  return `${name(f.left)}${f.power > 1 ? ' squared' : ''} equals ${say(f.right)}`;
}
