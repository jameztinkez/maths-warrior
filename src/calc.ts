// The little calculator in Solve. Understands sums typed the way people write them.

const FN: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt, '√': Math.sqrt, cbrt: Math.cbrt, ln: Math.log, log2: Math.log2, log: Math.log10,
  sin: (x) => Math.sin((x * Math.PI) / 180), cos: (x) => Math.cos((x * Math.PI) / 180), tan: (x) => Math.tan((x * Math.PI) / 180),
  asin: (x) => (Math.asin(x) * 180) / Math.PI, acos: (x) => (Math.acos(x) * 180) / Math.PI, atan: (x) => (Math.atan(x) * 180) / Math.PI,
};

/** The answer, or null if it isn't a finished sum. */
export function calc(text: string): number | null {
  const src = text.toLowerCase().replace(/\s+/g, '').replace(/,/g, '.').replace(/[×x·]/g, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-')
    .replace(/²/g, '^2').replace(/³/g, '^3').replace(/°/g, '');
  const toks = src.match(/\d*\.?\d+|log2|[a-zπ√]+|[-+*/^()]|./g) ?? [];
  let i = 0;
  const sum = (): number => {
    let n = product();
    while (toks[i] === '+' || toks[i] === '-') n = toks[i++] === '+' ? n + product() : n - product();
    return n;
  };
  const product = (): number => {
    let n = signed();
    for (;;) {
      if (toks[i] === '*') { i++; n *= signed(); }
      else if (toks[i] === '/') { i++; n /= signed(); }
      else if (toks[i] && /^[\d.(a-zπ√]/.test(toks[i])) n *= power(); // 2(3+4) and 2π
      else return n;
    }
  };
  const signed = (): number => {
    if (toks[i] === '-') { i++; return -signed(); }
    return power();
  };
  const power = (): number => {
    const base = atom();
    if (toks[i] !== '^') return base;
    i++;
    return base ** signed();
  };
  const atom = (): number => {
    const k = toks[i++];
    if (k === '(') {
      const n = sum();
      if (toks[i] === ')') i++;
      else if (i < toks.length) return NaN;
      return n;
    }
    if (k === 'π' || k === 'pi') return Math.PI;
    if (k === 'e') return Math.E;
    if (k && FN[k]) return FN[k](atom());
    return k && /^[\d.]/.test(k) ? Number(k) : NaN;
  };
  if (!toks.length) return null;
  const n = sum();
  return i === toks.length && Number.isFinite(n) ? n : null;
}
