import '@fontsource/lexend/latin-400.css';
import '@fontsource/lexend/latin-700.css';
import '@fontsource/stix-two-text/latin-500.css';
import '@fontsource/stix-two-text/latin-500-italic.css';
import '@fontsource/stix-two-text/greek-500-italic.css';
import './style.css';
import { calc } from './calc';
import { clampVar, fmt, follows, meets, rightMath, symbolValues, type Choice, type Level, type Puzzle, type Vals, type Verdict } from './core';
import { fitFor } from './fit';
import { inLetters, leftSide, letter, letters, parse, render, speak } from './formula';
import { LEVELS, levelById } from './levels';
import { drawLinks, drawMap, stars } from './map';
import { FULL_UNTIL, HALF_UNTIL, LINE_BONUS, POINTS, award, bestFor, isOpen, pointsFor, share, total, type Mode } from './progress';
import { Stage } from './stage';

const MODES: [Mode, string][] = [['drag', 'Drag'], ['tweak', 'Tweak'], ['solve', 'Solve']];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const app = $('app');
const panel = $('panel');
const tree = $('tree');
const all = <T extends HTMLElement>(q: string) => [...panel.querySelectorAll<T>(q)];

let stage: Stage;
let level: Level = LEVELS[0];
let mode: Mode = 'solve';
let puzzle: Puzzle = level.explore;
let vals: Vals = {};
let attempts = 0; // shots taken at this puzzle so far
let hints = 0;
let fired = false; // solve mode: the results of the last shot are showing
let busy = false;
let picked = false; // the formula question has been answered on this visit
let lastPuzzle: Puzzle | null = null;
const dragAttempts: Record<string, number> = {};

/** Safe HTML for our own sentences, with letters like v_x written properly. */
const prose = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/(?<![\wΑ-ω])[A-Za-zΑ-ω]+_\w+/g, (m) => letter(m));

// ---------------------------------------------------------------- screens

function showMap() {
  app.dataset.screen = 'map';
  app.dataset.world = 'desk';
  stage.active = false;
  drawMap(tree, (id) => openLevel(id));
  tree.querySelector<HTMLElement>(`[data-id="${level.id}"]`)?.scrollIntoView({ block: 'center' });
}

function openLevel(id: string) {
  level = levelById(id);
  picked = false;
  app.dataset.screen = 'play';
  app.dataset.world = level.world;
  $('title').innerHTML = `${level.title} ${stars(level.stars)}`;
  stage.active = true;
  fitScreen();
  stage.resize();
  start('solve');
}

const touch = () => matchMedia('(pointer: coarse)').matches;
const typedIn = () => {
  const el = document.activeElement;
  return el instanceof HTMLInputElement && el.type !== 'range' && panel.contains(el) ? el : null;
};

/** Fit the play screen to what can actually be seen. A phone's keyboard covers the page without changing its size. */
function fitScreen() {
  const seen = window.visualViewport;
  if (seen && seen.scale > 1.01) return; // zoomed in with two fingers: leave it alone
  const w = seen?.width ?? innerWidth, h = seen?.height ?? innerHeight;
  app.style.setProperty('--h', `${h}px`);
  app.style.setProperty('--top', `${seen?.offsetTop ?? 0}px`);
  const field = typedIn();
  const { side, compact, typing } = fitFor(w, h, [screen.width, screen.height], !!field && touch());
  app.toggleAttribute('data-side', side);
  app.toggleAttribute('data-compact', compact);
  app.toggleAttribute('data-typing', typing);
  if (field && typing) reveal(field);
}

/** Scroll the panel just far enough to show something in it, clear of the buttons along the bottom. */
function reveal(el: HTMLElement) {
  if (!el.isConnected) return;
  const box = panel.getBoundingClientRect(), r = el.getBoundingClientRect();
  const foot = $('actions');
  const bottom = box.bottom - (getComputedStyle(foot).position === 'sticky' ? foot.offsetHeight + 14 : 0) - 6; // 14 for the fade above them
  if (r.bottom > bottom) panel.scrollTop += Math.min(r.bottom - bottom, r.top - box.top - 6);
  else if (r.top < box.top) panel.scrollTop += r.top - box.top - 6;
}

/** Each way of playing gets its own numbers, so an answer found by dragging can't just be typed in. */
function start(as: Mode) {
  mode = as;
  // Dragging always uses the same puzzle, so leaving and coming back doesn't wipe the count.
  attempts = mode === 'drag' ? dragAttempts[level.id] ?? 0 : 0;
  hints = 0;
  fired = false;
  busy = false;
  panel.dataset.way = mode;
  if (mode === 'drag') puzzle = level.explore;
  else {
    const choices = level.pool.filter((p) => p !== lastPuzzle);
    puzzle = lastPuzzle = choices[Math.floor(Math.random() * choices.length)];
  }
  vals = mode === 'solve' ? { ...puzzle.given } : opening();
  const mission = mode === 'tweak' && level.openMission ? level.openMission(vals) : level.mission(vals);
  $('mission').innerHTML = prose(mission.replace(/(\d) m\b/g, '$1\u00a0m'));
  stage.load(level, vals, ideal(), { preview: mode !== 'solve', handle: mode === 'drag', bonus: mode === 'tweak' });
  drawPanel();
}

// ---------------------------------------------------------------- panel

const bySym = (sym: string) => Object.keys(level.vars).find((k) => level.vars[k].sym === sym);
const axisOf = (sym: string) => {
  const k = bySym(sym);
  return k ? level.vars[k].axis : level.lines.find((l) => l.sym === sym)?.axis ?? 'none';
};
const canEdit = (k: string) => (mode === 'tweak' && !level.vars[k].fixed) || (mode === 'solve' && level.free.includes(k));

/** The preferred line: the puzzle's own numbers with its own answer. */
const ideal = (): Vals => ({ ...puzzle.given, ...puzzle.answer });
const opening = (): Vals => ({ ...puzzle.given, ...level.explore.start });
const moved = () => Object.entries(opening()).some(([k, n]) => vals[k] !== n);

/** What a way of playing still has to offer on this level. */
function worth(m: Mode): string {
  const best = bestFor(level.id);
  const top = POINTS[m] + (m === 'tweak' ? LINE_BONUS : 0);
  if (best >= top) return 'done';
  if (m === 'tweak') return `${POINTS.tweak} + ${LINE_BONUS}`;
  return String(POINTS[m]);
}

function modesHtml(): string {
  return `<div class="modes" role="group" aria-label="How to play">${MODES.map(([m, name]) =>
    `<button data-mode="${m}" aria-pressed="${mode === m}">${name} <span>${worth(m)}</span></button>`).join('')}</div>`;
}

function bindModes() {
  all<HTMLButtonElement>('[data-mode]').forEach((b) => {
    b.onclick = () => { if (b.dataset.mode !== mode) start(b.dataset.mode as Mode); };
  });
}

/** What each letter stands for. */
function keyHtml(items: { sym: string; label: string; unit?: string }[]): string {
  return `<ul class="key">${items.map((i) => `<li class="${axisOf(i.sym)}">${letter(i.sym)} ${i.label}${i.unit ? ` <small>${i.unit}</small>` : ''}</li>`).join('')}</ul>`;
}

function symbols() {
  const seen = new Set<string>();
  return [...level.lines, ...Object.values(level.vars)].filter((i) => !seen.has(i.sym) && seen.add(i.sym));
}

/** Solving starts with choosing the formula. A wrong pick explains itself and costs nothing. */
function drawPick() {
  const { ask, right, wrong, extra = [] } = level.pick;
  const best: Choice = { math: rightMath(level), why: right.why };
  const choices = [best, ...wrong];
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  const used = new Set(choices.flatMap((c) => c.math.flatMap((m) => [parse(m).left, ...letters(parse(m).right)])));
  panel.innerHTML = `
    <div class="formula pick" role="group" aria-labelledby="ask"><h3 id="ask">${ask}</h3>
      ${choices.map((c, i) => `<button data-pick="${i}">${c.math.map((m) => `<span class="maths">${inLetters(m)}</span>`).join('')}</button>`).join('')}
    </div>
    ${modesHtml()}
    <div class="sliders">${keyHtml([...symbols(), ...extra].filter((s) => used.has(s.sym)))}</div>
    <div class="note" id="note" role="status"></div>
    <div class="actions" id="actions"></div>`;
  bindModes();
  panel.scrollTop = 0;
  note('Pick the formula first. Then you put the numbers in.');
  all<HTMLButtonElement>('[data-pick]').forEach((b) => {
    b.onclick = () => {
      const choice = choices[Number(b.dataset.pick)];
      if (choice === best) {
        picked = true;
        drawPanel();
        note(`That's the one. ${right.why} Now work out the ${level.free.length > 1 ? 'yellow boxes' : 'yellow box'} and press Go.`);
        return;
      }
      b.classList.add('no');
      b.setAttribute('aria-disabled', 'true');
      note(`Not this one. ${choice.why}`, 'miss');
    };
  });
}

const nameOf = (sym: string) => symbols().find((s) => s.sym === sym)?.label ?? sym;

function drawPanel() {
  if (mode === 'solve' && !picked) return drawPick();
  const asked = new Set<string>();
  const slot = (sym: string): string => {
    const k = bySym(sym);
    if (!k) return `<b data-res="${sym}"></b>`;
    const { label, axis } = level.vars[k];
    const again = mode === 'solve' && asked.has(k);
    asked.add(k);
    if (!canEdit(k) || again) return `<b class="${level.free.includes(k) ? `free ${axis}` : ''}" data-var="${k}"></b>`;
    // The number pad on an iPhone has no minus sign, so boxes that can go below zero get the full keyboard.
    return `<input class="${level.vars[k].probe ? '' : 'free'} ${axis}" data-in="${k}" aria-label="${label}" inputmode="${level.vars[k].min < 0 ? 'text' : 'decimal'}" enterkeyhint="go" autocomplete="off" />`;
  };
  const lines = level.lines
    .map((l) => {
      const f = parse(l.math);
      return `<div class="line"><div class="maths letters ${l.axis}" role="math" aria-label="${speak(l.math, nameOf)}">${inLetters(l.math)}</div>
        <div class="maths numbers"><span class="out ${l.axis}">${leftSide(f, `<b data-out="${l.sym}"></b>`)}</span><span class="op">=</span>${render(f.right, slot, true)}</div></div>`;
    })
    .join('');
  const tweak = mode === 'tweak';
  const order = [...level.free, ...Object.keys(level.vars).filter((k) => !level.free.includes(k) && !level.vars[k].fixed)];
  const sliders = tweak
    ? `<div class="sliders${order.length > 4 ? ' many' : ''}">${order.map((k) => {
        const i = level.vars[k];
        return `<label class="${i.axis} ${i.probe ? '' : 'main'}"><span>${letter(i.sym)} ${i.label} <small>${i.unit}</small></span><input type="range" data-slide="${k}" min="${i.min}" max="${i.max}" step="${i.step ?? 0.1}" /></label>`;
      }).join('')}</div>`
    : mode === 'solve' ? `<div class="sliders"><label class="calc"><span>Calculator</span><input id="calc" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="try 36 / 4.5" /><output id="calc-out"></output></label></div>` : '';
  panel.innerHTML = `
    ${modesHtml()}
    <div class="formula">
      <div class="lines">${lines}</div>
      ${keyHtml(tweak ? symbols().filter((s) => !bySym(s.sym) || level.vars[bySym(s.sym)!].fixed) : symbols())}
      <p class="reading">${prose(level.reading)}</p>
    </div>
    ${sliders}
    <div class="note" id="note" role="status"></div>
    <div class="actions" id="actions"></div>`;
  bindModes();
  all<HTMLInputElement>('[data-slide]').forEach((s) => {
    s.oninput = () => setVals({ [s.dataset.slide!]: Number(s.value) });
  });
  all<HTMLInputElement>('[data-in]').forEach(bindNumber);
  const sum = panel.querySelector<HTMLInputElement>('#calc');
  if (sum) sum.oninput = () => {
    const n = calc(sum.value);
    $('calc-out').textContent = n === null ? '' : `= ${fmt(n, 3)}`;
  };
  panel.scrollTop = 0;
  readyActions();
  refresh();
  tip();
  if (mode === 'solve' && matchMedia('(pointer: fine)').matches) panel.querySelector<HTMLInputElement>('[data-in]')?.focus();
}

function tip() {
  if (mode === 'drag') note(level.dragTip);
  else if (mode === 'tweak') note(`Change any number: type it, slide it, or drag it sideways. Hit the target your own way, or ${level.spots ? 'match the yellow spots, one for each second,' : 'follow the yellow line'} for bonus points.`);
  else note(`Work out the ${level.free.length > 1 ? 'yellow boxes' : 'yellow box'}, then press Go. Take as many attempts as you like.`);
}

const rangeText = (k: string) => {
  const { label, min, max } = level.vars[k];
  return `${label[0].toUpperCase()}${label.slice(1)} can go from ${fmt(min)} to ${fmt(max)}.`;
};

/** A number inside the formula. While tweaking it can be typed, nudged with the arrow keys, or dragged sideways. */
function bindNumber(f: HTMLInputElement) {
  const k = f.dataset.in!;
  if (mode === 'solve') {
    f.oninput = () => {
      f.removeAttribute('aria-invalid');
      fired = false;
      readInputs();
      refresh();
      stage.update({ ...puzzle.given });
    };
    f.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    return;
  }
  const info = level.vars[k];
  const step = info.step ?? 0.1;
  const inRange = (n: number) => Number.isFinite(n) && n >= info.min && n <= info.max;
  f.oninput = () => {
    const n = Number(f.value.trim().replace(',', '.'));
    const good = f.value.trim() !== '' && inRange(n);
    f.toggleAttribute('aria-invalid', !good);
    if (good) setVals({ [k]: n });
    else note(rangeText(k));
  };
  f.onblur = () => { f.removeAttribute('aria-invalid'); refresh(); };
  f.onkeydown = (e) => {
    if (e.key === 'Enter') return go();
    const dir = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    setVals({ [k]: vals[k] + dir * step * (e.shiftKey ? 10 : 1) });
    f.value = fmt(vals[k]);
  };
  f.onpointerdown = (down) => {
    if (busy) return;
    const from = vals[k];
    let moving = false;
    const move = (e: PointerEvent) => {
      const dx = e.clientX - down.clientX;
      if (!moving && Math.abs(dx) < 5) return;
      if (!moving) { moving = true; f.blur(); document.body.classList.add('scrubbing'); }
      setVals({ [k]: from + (dx * (info.max - info.min)) / 320 });
    };
    const up = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      document.body.classList.remove('scrubbing');
      if (!moving) f.select();
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  };
}

/** Put the current numbers into the formula without rebuilding it. */
function refresh() {
  const known = mode !== 'solve' || fired;
  const now = symbolValues(level, vals);
  /** Small numbers get more places, so 0.04 doesn't show as 0. */
  const show = (n: number) => fmt(n, Math.abs(n) < 1 ? 3 : Math.abs(n) < 10 ? 2 : 1);
  all('[data-var]').forEach((el) => {
    const n = vals[el.dataset.var!];
    el.textContent = n === undefined ? '?' : fmt(n);
  });
  all('[data-res]').forEach((el) => (el.textContent = known ? show(now[el.dataset.res!]) : '?'));
  if (mode === 'tweak') {
    all<HTMLInputElement>('[data-in]').forEach((f) => {
      const k = f.dataset.in!;
      if (f !== document.activeElement) f.value = fmt(vals[k]);
      f.style.width = `${Math.max(2, f.value.length) + 1.2}ch`;
    });
    all<HTMLInputElement>('[data-slide]').forEach((s) => (s.value = String(vals[s.dataset.slide!])));
  }
  for (const l of level.lines) {
    const goal = l.goal?.(vals);
    const want = goal && `${goal.over ? 'at least ' : goal.under ? 'at most ' : ''}${fmt(goal.n, 3)}`;
    const out = panel.querySelector<HTMLElement>(`[data-out="${l.sym}"]`)!;
    const row = out.closest('.numbers')!;
    row.querySelector('em')?.remove();
    // While solving, the target stands on the left. After a shot it's what the numbers really give, so the line is always true.
    if (!known) { out.textContent = want ?? '?'; continue; }
    out.textContent = show(now[l.sym]);
    if (!goal) continue;
    const met = meets(goal, now[l.sym]);
    const em = document.createElement('em');
    em.className = met ? 'met' : '';
    em.textContent = met ? '\u2713' : `need ${want}`;
    row.append(em);
  }
}

/** Any number changed, from the picture, a slider or the formula itself. */
function setVals(next: Vals) {
  if (busy || mode === 'solve') return;
  for (const k in next) {
    if (!level.vars[k] || (mode === 'drag' && !level.free.includes(k))) continue;
    vals[k] = clampVar(level.vars[k], next[k]);
  }
  stage.update(vals, mode === 'tweak');
  refresh();
  if (mode !== 'tweak') return;
  tip();
  readyActions();
}

function readInputs(): HTMLInputElement[] {
  const bad: HTMLInputElement[] = [];
  all<HTMLInputElement>('[data-in]').forEach((f) => {
    const k = f.dataset.in!, info = level.vars[k];
    const n = calc(f.value);
    if (n !== null && n >= info.min - 1e-9 && n <= info.max + 1e-9) vals[k] = n;
    else { delete vals[f.dataset.in!]; bad.push(f); }
  });
  return bad;
}

type Action = [label: string, run: () => void, primary?: boolean];
function actions(list: Action[]) {
  const buttons = list.map(([label, run, primary]) => {
    const b = document.createElement('button');
    b.className = primary ? 'btn primary' : 'btn';
    b.textContent = label;
    b.onclick = run;
    return b;
  });
  $('actions').replaceChildren(...buttons);
}

/** Next to Go: which attempt this is and what it can earn. */
function stake() {
  const n = attempts + 1;
  const p = document.createElement('p');
  p.className = 'stake';
  const until = n <= FULL_UNTIL ? FULL_UNTIL : n <= HALF_UNTIL ? HALF_UNTIL : 0;
  p.innerHTML = `Attempt ${n}${until ? ` of ${until}` : ''} for <b>${pointsFor(mode, n)}</b>${mode === 'tweak' ? ` + ${LINE_BONUS * share(n)}` : ''} points`;
  $('actions').append(p);
}

function note(text: string, kind = '', steps: string[] = []) {
  const el = $('note');
  el.className = `note ${kind}`;
  el.innerHTML = prose(text) + (steps.length ? `<ol>${steps.map((s) => `<li>${prose(s)}</li>`).join('')}</ol>` : '');
  if (kind || steps.length) requestAnimationFrame(() => reveal(el));
}

function readyActions() {
  const list: Action[] = [['Go', go, true]];
  // The last step is the answer, so it only opens up once the points can't drop any further.
  const steps = level.steps(puzzle).length - (attempts >= HALF_UNTIL ? 0 : 1);
  if (mode === 'solve' && hints < steps) list.push([hints ? (hints === level.steps(puzzle).length - 1 ? 'Show the answer' : 'Next hint') : 'Hint', hint]);
  if (mode === 'tweak' && moved()) list.push(['Reset', () => setVals(opening())]);
  actions(list);
  stake();
}

function hint() {
  hints++;
  note('', '', level.steps(puzzle).slice(0, hints));
  readyActions();
}

// ---------------------------------------------------------------- playing

function lock(on: boolean) {
  busy = on;
  if (on) typedIn()?.blur(); // puts a phone's keyboard away, so the run can be seen
  all<HTMLInputElement | HTMLButtonElement>('input, button').forEach((el) => (el.disabled = on));
}

function go() {
  if (busy) return;
  if (mode === 'solve') {
    const bad = readInputs();
    if (bad.length) {
      bad.forEach((f) => f.setAttribute('aria-invalid', 'true'));
      bad[0].focus();
      note(`Each yellow box needs a number, or a sum like 36 / 4.5. ${bad.map((f) => rangeText(f.dataset.in!)).join(' ')}`, 'miss');
      return;
    }
  }
  fired = true;
  attempts++;
  if (mode === 'drag') dragAttempts[level.id] = attempts;
  lock(true);
  note('');
  const verdict = level.judge(vals);
  stage.play({ ...vals }, verdict, () => finish(verdict));
}

function finish(verdict: Verdict) {
  lock(false);
  refresh();
  if (verdict.ok) return win(verdict);
  const drop = attempts === FULL_UNTIL ? ' From here on a hit earns half points.' : attempts === HALF_UNTIL ? ' From here on a hit earns the minimum, for as many attempts as you need.' : '';
  note(verdict.text + drop, 'miss', mode === 'solve' ? level.steps(puzzle).slice(0, hints) : []);
  readyActions();
  if (mode === 'solve' && !touch()) panel.querySelector<HTMLInputElement>('[data-in]')?.select();
}

/** Same puzzle again, keeping the numbers, to go for the bonus. */
function tryLine() {
  setVals({ ...vals });
}

function win(verdict: Verdict) {
  const line = mode === 'tweak' && follows(level, vals, ideal());
  const points = pointsFor(mode, attempts, line);
  const gain = award(level.id, points);
  const lineText = mode !== 'tweak' ? '' : line ? 'Right along the yellow line too. ' : '';
  $('score').textContent = String(total());
  if (mode === 'solve') all<HTMLInputElement>('[data-in]').forEach((f) => (f.disabled = true));
  note(`${verdict.text} ${lineText}${gain ? `That's worth ${points} points. ` : ''}${level.why}`, 'hit');

  const next = LEVELS.filter((l) => (l.after === level.id || l.also?.includes(level.id)) && isOpen(l));
  const onward: Action[] =
    next.length === 1 ? [[`Next: ${next[0].title}`, () => openLevel(next[0].id)]]
    : next.length ? [['Choose your path', showMap]]
    : [['Back to the map', showMap]];
  if (mode === 'drag') actions([[`Use the formula for ${POINTS.tweak} + ${LINE_BONUS}`, () => start('tweak'), true], ...onward]);
  else if (mode === 'tweak') actions([[`Solve it for ${POINTS.solve}`, () => start('solve'), true], ...onward, ...(line ? [] : [['Try the yellow line', tryLine] as Action])]);
  else {
    onward[0][2] = true;
    actions([...onward, ['Another one', () => start('solve')]]);
  }
  all('[data-mode] span').forEach((s, i) => {
    s.textContent = worth(MODES[i][0]);
  });
}

// ---------------------------------------------------------------- start

async function boot() {
  // The 3D labels are drawn to canvas, so the fonts have to be ready first.
  await Promise.all([
    document.fonts.load('700 20px "Lexend"'),
    document.fonts.load('400 20px "Lexend"'),
    document.fonts.load('italic 500 20px "STIX Two Text"', 'vxλ'),
  ]).catch(() => {});
  try {
    stage = new Stage($<HTMLCanvasElement>('canvas'));
  } catch {
    app.innerHTML = '<p class="fatal">This game needs 3D graphics (WebGL), and this browser has it turned off or missing. Try another browser, or turn on hardware acceleration in its settings.</p>';
    return;
  }
  stage.onDrag = (p) => setVals(level.handle.set(p, vals));
  stage.onClock = (t) => {
    const el = $('clock');
    el.hidden = t === null;
    if (t !== null) el.textContent = `${t.toFixed(1)} s`;
  };
  $('score').textContent = String(total());
  $('to-map').onclick = showMap;
  addEventListener('resize', fitScreen);
  visualViewport?.addEventListener('resize', fitScreen);
  visualViewport?.addEventListener('scroll', fitScreen);
  panel.addEventListener('focusin', fitScreen);
  // Wait a moment, or the button being tapped would move from under the finger.
  panel.addEventListener('focusout', () => setTimeout(fitScreen, 300));
  fitScreen();
  new ResizeObserver(() => drawLinks(tree)).observe(tree);
  if (import.meta.env.DEV) Object.assign(window, { stage, LEVELS, setVals, game: () => ({ level: level.id, mode, puzzle, vals, busy }) });
  showMap();
}
boot();
