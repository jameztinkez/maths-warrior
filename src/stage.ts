// The 3D page the puzzles happen on. Knows how to draw a level and play a run,
// but nothing about points, modes or the panel.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { BALL, COURSE, HIT, PENCIL, WALL_HALF, fmt, followsLine, ringsFor, type Level, type P, type Vals, type Verdict } from './levels';

interface Palette {
  paper: string; minor: string; major: string; ink: string; soft: string;
  x: string; y: string; z: string; pen: string; mark: string; face: string;
}
const PALETTES: Record<Level['world'], Palette> = {
  desk: {
    paper: '#f5f8fc', minor: '#d9e6f3', major: '#a9c8e6', ink: '#17213f', soft: '#64708f',
    x: '#1c54d4', y: '#0b7a57', z: '#9a2fae', pen: '#d3302f', mark: '#ffe04a', face: '#ffffff',
  },
  moon: {
    paper: '#111a33', minor: '#1b2747', major: '#33446f', ink: '#eef2ff', soft: '#a3b0d4',
    x: '#92b6ff', y: '#74e0b4', z: '#eba6f7', pen: '#ff8a7c', mark: '#ffe04a', face: '#2a3860',
  },
};

const FOV = 30;
const world = (p: P) => new THREE.Vector3(p.x, p.y, -p.z);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Stage {
  onDrag: (p: P) => void = () => {};
  onClock: (t: number | null) => void = () => {};

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 900);
  private controls: OrbitControls;
  private sun = new THREE.DirectionalLight('#ffffff', 2.2);
  private set = new THREE.Group(); // fixed scenery for the puzzle
  private live = new THREE.Group(); // preview path, dots, ghost
  private result = new THREE.Group(); // trail and marks from the last run
  private hero = new THREE.Group();
  private handle: THREE.Group;
  private pal = PALETTES.desk;
  private level!: Level;
  private vals: Vals = {};
  private labels = new Set<THREE.Sprite>();
  private rings: THREE.Mesh[] = [];

  private goalPos = new THREE.Vector3();
  private goalTarget = new THREE.Vector3();
  private box = new THREE.Box3(); // the puzzle itself
  private shown = new THREE.Box3(); // what the camera is framing right now
  private viewDir = new THREE.Vector3(0, 0.3, 1);
  private autoCam = true;
  private run: null | {
    t: number; hold: number; verdict: Verdict; vals: Vals; rate: number;
    trail: Line2; count: number; done: () => void;
  } = null;
  private dragging = false;
  private canDrag = false; // the handle is there to grab
  private ideal: Vals | null = null; // the preferred line, when there's a bonus for it
  private preview = false; // the curve shows before the run
  private last = 0;
  active = false;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#c9d6ea', 1.7), this.sun, this.sun.target);
    this.scene.add(this.set, this.live, this.result, this.hero);

    this.handle = new THREE.Group();
    this.scene.add(this.handle);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.15;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.addEventListener('start', () => (this.autoCam = false));

    // Runs before OrbitControls sees the event, so grabbing the handle never turns the camera.
    canvas.addEventListener('pointerdown', (e) => this.grab(e), { capture: true });
    canvas.addEventListener('pointermove', (e) => this.move(e));
    const drop = () => { this.dragging = false; if (!this.run) this.controls.enabled = true; canvas.style.cursor = ''; };
    canvas.addEventListener('pointerup', drop);
    canvas.addEventListener('pointercancel', drop);

    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    requestAnimationFrame((t) => this.frame(t));
  }

  // ------------------------------------------------------------ public

  /** Draw a new puzzle. `vals` holds the given numbers and, when there's a preview, the free ones. */
  load(level: Level, vals: Vals, show: { preview: boolean; handle: boolean; ideal?: Vals }) {
    this.level = level;
    this.pal = PALETTES[level.world];
    this.run = null;
    this.onClock(null);
    this.controls.enabled = true;
    this.preview = show.preview;
    this.ideal = show.ideal ?? null;
    this.canDrag = show.handle;
    this.scene.background = new THREE.Color(this.pal.paper);
    this.scene.fog = new THREE.Fog(this.pal.paper, 100, 300);
    for (const g of [this.set, this.live, this.result, this.hero, this.handle]) this.clear(g);
    this.buildSet(vals);
    this.buildHero();
    this.buildHandle();
    this.frameLevel(vals);
    this.autoCam = true;
    this.camera.position.copy(this.goalPos);
    this.controls.target.copy(this.goalTarget);
    this.update(vals);
  }

  /** The numbers changed: redraw the preview. `refit` moves the camera back if the curve has outgrown the view. */
  update(vals: Vals, refit = false) {
    this.vals = vals;
    this.clear(this.live);
    this.handle.visible = this.canDrag;
    if (!this.preview) { this.placeHero(null); return; }
    const m = this.level.motion;
    const T = m.duration(vals);
    if (this.ideal) this.highlight(vals, this.ideal);
    this.live.add(this.path(vals, T, this.axisColour(), 3.5, true));
    this.dots(vals, T);
    this.annotate(vals, T);
    if (refit) this.fit(this.viewBox(vals, T));
    if (this.level.world === 'moon') {
      const earth = { ...vals, g: 10 };
      this.live.add(this.path(earth, m.duration(earth), this.pal.soft, 2, true));
    }
    this.handle.position.copy(this.lift(this.level.handle.at(vals)));
    this.placeHero(null);
  }

  clearResult() { this.clear(this.result); this.rings.forEach((r) => this.tint(r, this.pal.pen)); this.placeHero(null); }

  play(vals: Vals, verdict: Verdict, done: () => void) {
    this.clearResult();
    this.controls.enabled = false;
    this.autoCam = true;
    this.fit(this.viewBox(vals, verdict.stopT));
    const trail = this.path(vals, Math.max(verdict.stopT, 0.01), this.pal.ink, 4.5, false);
    const count = (trail.geometry as LineGeometry).instanceCount;
    (trail.geometry as LineGeometry).instanceCount = 0;
    this.result.add(trail);
    this.handle.visible = false;
    const rate = Math.max(1, verdict.stopT / 5);
    this.run = { t: 0, hold: 0, verdict, vals, rate, trail, count, done };
  }

  /** Where the drag handle is on screen, in CSS pixels. Used for picking. */
  handleOnScreen() {
    const r = this.canvas.getBoundingClientRect();
    const v = this.handle.position.clone().project(this.camera);
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  // ------------------------------------------------------------ input

  private nearHandle(e: PointerEvent) {
    if (!this.canDrag || this.run || !this.handle.visible) return false;
    const h = this.handleOnScreen();
    return Math.hypot(e.clientX - h.x, e.clientY - h.y) < (e.pointerType === 'touch' ? 40 : 26);
  }

  private grab(e: PointerEvent) {
    if (!this.nearHandle(e)) return;
    this.dragging = true;
    this.controls.enabled = false;
    this.canvas.setPointerCapture(e.pointerId);
    this.canvas.style.cursor = 'grabbing';
    this.clearResult();
  }

  private move(e: PointerEvent) {
    if (!this.dragging) {
      this.canvas.style.cursor = this.nearHandle(e) ? 'grab' : '';
      return;
    }
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const base = this.lift({ x: 0, y: 0, z: 0 }).y;
    const flat = this.level.motion.kind === 'weave';
    const plane = flat
      ? new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.handle.position.y)
      : new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hit = ray.ray.intersectPlane(plane, new THREE.Vector3());
    if (hit) this.onDrag({ x: hit.x, y: hit.y - base, z: -hit.z });
  }

  // ------------------------------------------------------------ frame loop

  private frame(now: number) {
    requestAnimationFrame((t) => this.frame(t));
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.active || !this.level) return;
    let chase = false;
    if (this.run) chase = this.step(dt);
    if (this.autoCam && !chase) {
      const k = 1 - Math.exp(-dt * 5);
      this.camera.position.lerp(this.goalPos, k);
      this.controls.target.lerp(this.goalTarget, k);
    }
    if (chase) this.camera.lookAt(this.controls.target);
    else {
      const on = this.controls.enabled;
      this.controls.update();
      this.controls.enabled = on;
    }
    this.renderer.render(this.scene, this.camera);
  }

  /** Advance the run. Returns true while the chase camera is in charge. */
  private step(dt: number): boolean {
    const run = this.run!;
    const { stopT } = run.verdict;
    run.t += dt * run.rate;
    const t = Math.min(run.t, stopT);
    this.placeHero(t, run.vals);
    (run.trail.geometry as LineGeometry).instanceCount = Math.floor((run.count * t) / Math.max(stopT, 0.01));
    this.onClock(t);
    if (this.level.motion.kind === 'weave') {
      ringsFor(run.vals).forEach((r, i) => {
        const at = this.level.motion.position(run.vals, 0.1).x / 0.1;
        if (t * at >= r.x && run.verdict.rings?.[i]) this.tint(this.rings[i], this.pal.y);
      });
    }
    if (run.t >= stopT) {
      if (run.hold === 0) this.mark(run.verdict, run.vals);
      run.hold += dt;
      if (run.hold > 0.45) {
        const done = run.done;
        this.run = null;
        this.controls.enabled = true;
        this.onClock(null);
        this.handle.visible = this.canDrag && !run.verdict.ok;
        done();
      }
      return false;
    }
    if (this.level.motion.kind === 'weave' && !reduced()) {
      const p = world(this.level.motion.position(run.vals, t));
      const k = 1 - Math.exp(-dt * 4);
      this.camera.position.lerp(new THREE.Vector3(p.x - 13, 7.5, p.z * 0.5), k);
      this.controls.target.lerp(new THREE.Vector3(p.x + 7, 1.5, p.z * 0.4), k);
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------ camera

  /** The puzzle's own answer, used only to make the page and the view big enough for it. */
  private solved(v: Vals): Vals {
    const p = [this.level.explore, ...this.level.pool].find((q) => Object.entries(q.given).every(([k, n]) => v[k] === n));
    return { ...v, ...p?.answer };
  }

  private frameLevel(v: Vals) {
    const kind = this.level.motion.kind;
    const best = this.solved(v);
    if (kind === 'weave') {
      this.box.set(new THREE.Vector3(-2.5, 0, -v.ringA - 1.5), new THREE.Vector3(COURSE + 2.5, 3.5, v.ringA + 2.5));
      this.viewDir.set(-0.1, 1, 0.75);
    } else {
      const top = kind === 'dash' ? 7 : Math.max((best.vy * best.vy) / (2 * best.g), v.wall ?? 0, 6) * 1.22 + 2;
      this.box.set(new THREE.Vector3(-4, -1, -2), new THREE.Vector3(v.d * 1.18 + 2, top, 3));
      this.viewDir.set(kind === 'dash' ? -0.35 : -0.14, kind === 'dash' ? 0.5 : 0.26, 1);
    }
    this.fit(this.box);
  }

  /** Move back along viewDir until the whole box is on screen, whatever the screen's shape. */
  private fit(box: THREE.Box3) {
    this.shown.copy(box);
    const cam = this.camera.clone();
    const target = box.getCenter(new THREE.Vector3());
    const dir = this.viewDir.clone().normalize();
    const corners: THREE.Vector3[] = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
    let lo = 5, hi = 500;
    for (let i = 0; i < 24; i++) {
      const d = (lo + hi) / 2;
      cam.position.copy(target).addScaledVector(dir, d);
      cam.lookAt(target);
      cam.updateMatrixWorld();
      const inside = corners.every((c) => {
        const q = c.clone().project(cam);
        return Math.abs(q.x) < 0.95 && q.y > -0.95 && q.y < 0.86 && q.z < 1;
      });
      if (inside) hi = d; else lo = d;
    }
    this.goalPos.copy(target).addScaledVector(dir, hi);
    this.goalTarget.copy(target);
    const fog = this.scene.fog as THREE.Fog;
    fog.near = hi * 1.25;
    fog.far = hi * 2.6;
    const s = this.sun;
    s.target.position.copy(target);
    s.position.copy(target).add(new THREE.Vector3(-25, 55, 30));
    const half = box.getSize(new THREE.Vector3()).length() / 2 + 4;
    Object.assign(s.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 220 });
    s.shadow.camera.updateProjectionMatrix();
  }

  /** The puzzle plus the curve, up to a limit so a wild number doesn't shrink everything to a speck. */
  private viewBox(v: Vals, T: number) {
    const b = this.box.clone();
    const far = this.box.max.x * 2.5, high = Math.max(this.box.max.y * 3, 30);
    for (let i = 0; i <= 40; i++) {
      const p = world(this.level.motion.position(v, (T * i) / 40));
      b.expandByPoint(new THREE.Vector3(Math.min(p.x + 1.5, far), Math.min(p.y + 1.5, high), p.z));
    }
    return b;
  }

  resize() {
    const el = this.canvas.parentElement!;
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.labels.forEach((s) => this.sizeLabel(s));
    if (this.level) {
      this.fit(this.shown.clone());
      if (this.autoCam && !this.run) { this.camera.position.copy(this.goalPos); this.controls.target.copy(this.goalTarget); }
    }
  }

  // ------------------------------------------------------------ building

  private clear(g: THREE.Group) {
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      if (m.material) for (const mat of [m.material].flat()) { (mat as THREE.MeshBasicMaterial).map?.dispose(); mat.dispose(); }
      if (o instanceof THREE.Sprite) this.labels.delete(o);
    });
    g.clear();
  }

  /** A solid shape with inked edges, like something cut from card. */
  private card(geo: THREE.BufferGeometry, colour: string, edges = 25) {
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: colour }));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const ink = this.level.world === 'moon' ? '#0a1024' : this.pal.ink;
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edges), new THREE.LineBasicMaterial({ color: ink })));
    return mesh;
  }

  private tint(m: THREE.Mesh, colour: string) { (m.material as THREE.MeshLambertMaterial).color.set(colour); }

  private line(points: THREE.Vector3[], colour: string, width: number, dashed = false) {
    const geo = new LineGeometry();
    geo.setPositions(points.flatMap((p) => [p.x, p.y, p.z]));
    const l = new Line2(geo, new LineMaterial({ color: colour, linewidth: width, dashed, dashSize: 0.7, gapSize: 0.45, fog: false }));
    if (dashed) l.computeLineDistances();
    return l;
  }

  private lift(p: P) {
    const v = world(p);
    v.y += this.level.motion.kind === 'arc' ? BALL : this.level.motion.kind === 'dash' ? 0.12 : 0;
    return v;
  }

  private path(v: Vals, T: number, colour: string, width: number, dashed: boolean) {
    const n = 160;
    const pts = Array.from({ length: n + 1 }, (_, i) => this.lift(this.level.motion.position(v, (T * i) / n)));
    return this.line(pts, colour, width, dashed);
  }

  private axisColour() { return this.pal[this.level.motion.kind === 'dash' ? 'x' : this.level.motion.kind === 'arc' ? 'y' : 'z']; }

  /** The preferred line, as a stroke of highlighter pen. It turns green once the curve follows it. */
  private highlight(v: Vals, ideal: Vals) {
    const m = this.level.motion;
    const colour = followsLine(this.level, v, ideal) ? '#5fd39a' : this.pal.mark;
    if (m.kind === 'dash') {
      for (let s = 1; s <= ideal.t; s++) {
        const spot = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshBasicMaterial({ color: colour, fog: false }));
        spot.rotation.x = -Math.PI / 2;
        spot.position.set(m.position(ideal, s).x, 0.03, 0);
        this.live.add(spot);
      }
      return;
    }
    const l = this.path(ideal, m.duration(ideal), colour, 13, false);
    l.material.transparent = true;
    l.material.opacity = 0.8;
    l.material.depthWrite = false;
    l.renderOrder = -1;
    this.live.add(l);
  }

  /** One dot per second, so you can see the speed in the spacing. */
  private dots(v: Vals, T: number, into = this.live) {
    if (this.level.motion.kind === 'weave') return;
    for (let s = 1; s <= Math.min(T, 40) + 1e-6; s++) {
      const p = this.lift(this.level.motion.position(v, s));
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshBasicMaterial({ color: this.pal.ink, fog: false }));
      dot.position.copy(p);
      into.add(dot);
      if (this.level.motion.kind === 'dash') {
        const l = this.label(`${s} s`, this.pal.ink, 15);
        l.position.set(p.x, 2.6, 0);
        into.add(l);
      }
    }
  }

  /** Write the formula's letters on the picture, at the thing each one measures. */
  private annotate(v: Vals, T: number) {
    const { pal, live } = this;
    const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const put = (sym: string, colour: string, p: THREE.Vector3) => {
      const l = this.label(sym, colour, 23, true, true);
      l.position.copy(p);
      live.add(l);
    };
    /** A measuring line with a short bar at each end. `tick` is the direction of the bars. */
    const measure = (from: THREE.Vector3, to: THREE.Vector3, tick: THREE.Vector3, colour: string) => {
      live.add(this.line([from, to], colour, 2.5));
      for (const e of [from, to]) live.add(this.line([e.clone().sub(tick), e.clone().add(tick)], colour, 2.5));
    };
    const kind = this.level.motion.kind;
    if (kind === 'weave') {
      const z = v.ringA + 1.3;
      measure(at(0, 0.08, z), at(v.L, 0.08, z), at(0, 0, 0.5), pal.x);
      put('λ', pal.x, at(v.L / 2, 0.08, z));
      measure(at(v.L / 4, 0.08, 0), at(v.L / 4, 0.08, -v.A), at(0.5, 0, 0), pal.z);
      put('A', pal.z, at(v.L / 4 + 1.1, 0.08, -v.A / 2));
      const p = world({ x: v.x1, y: 2, z: v.A * Math.sin((2 * Math.PI * v.x1) / v.L) });
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 12), new THREE.MeshBasicMaterial({ color: pal.ink, fog: false }));
      dot.position.copy(p);
      live.add(dot, this.line([p, at(p.x, 0.08, 0)], pal.ink, 1.5));
      return;
    }
    const end = this.level.motion.position(v, T).x;
    measure(at(0, 0.08, 2), at(end, 0.08, 2), at(0, 0, 0.4), pal.x);
    put('d', pal.x, at(end / 2, 0.08, 2));
    if (kind !== 'arc') return;
    const arrow = (dir: THREE.Vector3, speed: number, sym: string, colour: string) => {
      const tip = at(0, BALL, 0).addScaledVector(dir, speed * 0.4);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 14), new THREE.MeshBasicMaterial({ color: colour, fog: false }));
      head.position.copy(tip);
      head.quaternion.setFromUnitVectors(at(0, 1, 0), dir);
      live.add(this.line([at(0, BALL, 0), tip], colour, 4.5), head);
      put(sym, colour, tip.clone().add(dir.y ? at(-1.3, 0, 0) : at(0.6, 1.1, 0)));
    };
    arrow(at(1, 0, 0), v.vx, 'v_x', pal.x);
    arrow(at(0, 1, 0), v.vy, 'v_y', pal.y);
    if (this.level.lines.some((l) => l.sym === 'h')) {
      const top = this.level.handle.at(v);
      const y = top.y + BALL;
      live.add(this.line([at(0, y, -3.85), at(top.x, y, 0)], pal.y, 2, true));
      put('h', pal.y, at(1.4, y + 1, -3.85));
    }
  }

  private label(text: string, colour: string, px: number, bold = true, maths = false) {
    const dpr = 2;
    const size = (n: number) => (maths ? `italic 500 ${n * dpr}px "STIX Two Text", serif` : `${bold ? 700 : 400} ${n * dpr}px "Lexend", sans-serif`);
    const font = size(px);
    const [main, sub] = maths ? text.split('_') : [text];
    const c = document.createElement('canvas');
    let g = c.getContext('2d')!;
    g.font = font;
    const wide = g.measureText(main).width;
    g.font = size(px * 0.7);
    const small = sub ? g.measureText(sub).width + 2 * dpr : 0;
    c.width =Math.ceil(wide + small) + 8 * dpr;
    c.height =Math.ceil(px * 1.5 * dpr);
    g = c.getContext('2d')!;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 4 * dpr;
    g.strokeStyle = this.pal.paper;
    g.fillStyle = colour;
    const write = (t: string, f: string, x: number, y: number) => { g.font = f; g.strokeText(t, x, y); g.fillText(t, x, y); };
    write(main, font, 4 * dpr, c.height / 2);
    if (sub) write(sub, size(px * 0.7), 4 * dpr + wide + 2 * dpr, c.height / 2 + px * 0.28 * dpr);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.premultiplyAlpha = true;
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, premultipliedAlpha: true, sizeAttenuation: false, depthTest: false, fog: false, transparent: true }));
    s.renderOrder = 10;
    s.userData = { w: c.width / dpr, h: c.height / dpr };
    this.labels.add(s);
    this.sizeLabel(s);
    return s;
  }

  /** Labels keep the same size on screen however far away the camera is. */
  private sizeLabel(s: THREE.Sprite) {
    const H = this.canvas.parentElement!.clientHeight || 600;
    const k = (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / H;
    s.scale.set(s.userData.w * k, s.userData.h * k, 1);
  }

  private grid(w: number, h: number, x0: number, y0: number, opaque: boolean) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d')!;
    if (opaque) { g.fillStyle = this.pal.paper; g.fillRect(0, 0, 512, 512); }
    const u = 512 / 5;
    g.fillStyle = this.pal.minor;
    for (let i = 1; i < 5; i++) { g.fillRect(i * u - 1.5, 0, 3, 512); g.fillRect(0, i * u - 1.5, 512, 3); }
    g.fillStyle = this.pal.major;
    for (const e of [0, 509]) { g.fillRect(e, 0, 3, 512); g.fillRect(0, e, 512, 3); }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 16;
    map.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(w, h);
    const uv = geo.attributes.uv, pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + pos.getX(i) + w / 2) / 5, (y0 + pos.getY(i) + h / 2) / 5);
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: !opaque }));
  }

  private buildSet(v: Vals) {
    const { pal, set } = this;
    const kind = this.level.motion.kind;
    const moon = this.level.world === 'moon';

    const ground = this.grid(800, 800, -400, -400, true);
    ground.rotation.x = -Math.PI / 2;
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.ShadowMaterial({ opacity: moon ? 0.5 : 0.17 }));
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = 0.015;
    shade.receiveShadow = true;
    set.add(ground, shade);

    const span = kind === 'weave' ? COURSE : Math.ceil((v.d * 1.18) / 5) * 5;
    const front = kind === 'weave' ? v.ringA + 2.6 : 3;
    set.add(this.line([new THREE.Vector3(0, 0.05, 0), new THREE.Vector3(span, 0.05, 0)], pal.x, 2));
    for (let x = 0; x <= span; x += 5) {
      if (span > 45 && x % 10) continue;
      const l = this.label(String(x), pal.x, 14, false);
      l.position.set(x, 0, front);
      set.add(l);
    }

    if (kind === 'arc') {
      const best = this.solved(v);
      const peak = (best.vy * best.vy) / (2 * best.g);
      const top = Math.ceil((Math.max(peak, v.wall ?? 0, 5) * 1.25) / 5) * 5;
      const page = this.grid(span + 10, top, -5, 0, !moon);
      page.position.set(span / 2, top / 2, -4);
      set.add(page);
      set.add(this.line([new THREE.Vector3(0, 0, -3.9), new THREE.Vector3(0, top, -3.9)], pal.y, 2));
      const step = top > 25 ? 10 : 5;
      for (let y = step; y <= top; y += step) {
        const l = this.label(String(y), pal.y, 14, false);
        l.position.set(-1.6, y, -3.9);
        set.add(l);
      }
      this.cannon();
    }
    if (kind === 'weave') {
      set.add(this.line([new THREE.Vector3(0, 0.05, -v.ringA - 1.5), new THREE.Vector3(0, 0.05, v.ringA + 1.5)], pal.z, 2));
      for (const s of [1, -1]) {
        const l = this.label(`${fmt(v.ringA)} ${s > 0 ? 'left' : 'right'}`, pal.z, 14, false);
        l.position.set(-1.4, 0, -s * v.ringA);
        set.add(l);
      }
      this.course(v);
    } else this.target(v.d, kind === 'dash');
    if (v.wall) this.books(v.d / 2, v.wall);
    if (moon) this.sky(v.d);
  }

  private target(d: number, flag: boolean) {
    const { pal, set } = this;
    if (flag) {
      const pole = this.card(new THREE.CylinderGeometry(0.1, 0.1, 5, 8), pal.ink);
      pole.position.set(d, 2.5, -1.6);
      const cloth = this.card(new THREE.BoxGeometry(2.6, 1.5, 0.08), pal.pen);
      cloth.position.set(d + 1.35, 4.2, -1.6);
      set.add(pole, cloth);
      set.add(this.line([new THREE.Vector3(d, 0.06, -1.6), new THREE.Vector3(d, 0.06, 1.6)], pal.pen, 5));
      const l = this.label(`${fmt(d)} m`, pal.pen, 17);
      l.position.set(d + 1.35, 6, -1.6);
      set.add(l);
      return;
    }
    // A red-pen circle that overshoots itself slightly, the way a hand-drawn one does.
    const pts = Array.from({ length: 70 }, (_, i) => {
      const a = (i / 62) * Math.PI * 2 + 0.5;
      const r = HIT + 0.12 + 0.07 * Math.sin(a * 2) + i * 0.002;
      return new THREE.Vector3(d + Math.cos(a) * r, 0.07, Math.sin(a) * r);
    });
    const fill = new THREE.Mesh(new THREE.CircleGeometry(HIT, 40), new THREE.MeshBasicMaterial({ color: pal.pen, transparent: true, opacity: 0.25 }));
    fill.rotation.x = -Math.PI / 2;
    fill.position.set(d, 0.04, 0);
    set.add(fill, this.line(pts, pal.pen, 5));
    const l = this.label(`${fmt(d)} m`, pal.pen, 17);
    l.position.set(d, 0, 5.2);
    set.add(l);
  }

  private cannon() {
    const base = this.card(new THREE.BoxGeometry(1.6, 0.5, 1.6), this.pal.face);
    base.position.set(-0.4, 0.25, 0);
    const tube = this.card(new THREE.CylinderGeometry(0.62, 0.72, 2, 28, 1, true), this.pal.mark);
    (tube.material as THREE.Material).side = THREE.DoubleSide;
    tube.position.set(-0.4, 0.75, 0);
    tube.rotation.z = -Math.PI / 4;
    this.set.add(base, tube);
  }

  private books(x: number, height: number) {
    const colours = ['#3f6fd9', '#f2f0ea', '#d9605a', '#f0c93c', '#4e9b7f'];
    const n = Math.max(4, Math.round(height / 1.8));
    const h = height / n;
    for (let i = 0; i < n; i++) {
      const b = this.card(new THREE.BoxGeometry(WALL_HALF * 2, h, 5.4 + ((i * 7) % 5) * 0.2), colours[(i * 3) % 5]);
      b.position.set(x, h * (i + 0.5), 0);
      this.set.add(b);
    }
    const l = this.label(`${fmt(height)} m high`, this.pal.ink, 16);
    l.center.set(0, 0.5);
    l.position.set(x + WALL_HALF + 0.3, height * 0.72, 2.9);
    this.set.add(l);
  }

  private course(v: Vals) {
    this.rings = [];
    for (const r of ringsFor(v)) {
      const pencil = new THREE.Group();
      const body = this.card(new THREE.CylinderGeometry(PENCIL, PENCIL, 4.6, 6), '#f0c02c');
      body.position.y = 2.3;
      const wood = this.card(new THREE.ConeGeometry(PENCIL, 1.3, 6), '#efd3a7');
      wood.position.y = 5.25;
      const lead = this.card(new THREE.ConeGeometry(PENCIL * 0.32, 0.42, 6), this.pal.ink);
      lead.position.y = 5.7;
      pencil.add(body, wood, lead);
      pencil.position.set(r.x, 0, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.16, 10, 36), new THREE.MeshLambertMaterial({ color: this.pal.pen }));
      ring.castShadow = true;
      ring.rotation.y = Math.PI / 2;
      ring.position.copy(world({ x: r.x, y: 2, z: r.z }));
      const stand = this.card(new THREE.CylinderGeometry(0.07, 0.07, 0.75, 6), this.pal.ink);
      stand.position.set(r.x, 0.37, -r.z);
      this.rings.push(ring);
      const l = this.label(`${fmt(r.x)} m`, this.pal.pen, 15);
      l.position.set(r.x, 4.3, -r.z);
      this.set.add(pencil, ring, stand, l);
    }
  }

  private sky(d: number) {
    const pts: number[] = [];
    for (let i = 0; i < 500; i++) {
      const a = Math.random() * Math.PI * 2, u = 0.05 + Math.random() * 0.9;
      pts.push(d / 2 + Math.cos(a) * 380, u * 260, Math.sin(a) * 380);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.set.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe7ff', size: 2, sizeAttenuation: false, fog: false })));
    for (const [x, z, r] of [[-7, 6, 2.4], [d * 0.3, -9, 3.4], [d * 0.62, 7, 1.7], [d + 6, -7, 2.6], [d * 0.8, -14, 4]]) {
      const rim = this.card(new THREE.TorusGeometry(r, 0.35, 6, 22), this.pal.major, 60);
      rim.rotation.x = -Math.PI / 2;
      rim.position.set(x, 0, z);
      this.set.add(rim);
    }
  }

  private buildHero() {
    const { hero, pal } = this;
    const kind = this.level.motion.kind;
    if (kind === 'dash') {
      // Built so the nose of the car is at x = 0, which is the point we measure.
      const body = this.card(new THREE.BoxGeometry(3.4, 0.8, 1.5), pal.mark);
      body.position.set(-1.7, 0.85, 0);
      const cab = this.card(new THREE.BoxGeometry(1.5, 0.75, 1.3), pal.face);
      cab.position.set(-2, 1.6, 0);
      hero.add(body, cab);
      for (const x of [-0.7, -2.7]) for (const z of [-0.8, 0.8]) {
        const w = this.card(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 14), '#39435f');
        w.rotation.x = Math.PI / 2;
        w.position.set(x, 0.45, z);
        hero.add(w);
      }
    } else if (kind === 'arc') {
      const geo = new THREE.IcosahedronGeometry(BALL * 1.15, 1);
      const p = geo.attributes.position;
      const seen = new Map<string, number>();
      for (let i = 0; i < p.count; i++) {
        const key = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => n.toFixed(3)).join();
        if (!seen.has(key)) seen.set(key, 0.82 + Math.random() * 0.3);
        const k = seen.get(key)!;
        p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
      }
      geo.computeVertexNormals();
      hero.add(this.card(geo, '#ffffff', 12));
    } else {
      const geo = new THREE.BufferGeometry();
      const nose = [1.3, 0, 0], tailL = [-1, 0.22, -0.95], tailR = [-1, 0.22, 0.95], keel = [-1, -0.42, 0], midL = [-1, 0.16, -0.14], midR = [-1, 0.16, 0.14];
      geo.setAttribute('position', new THREE.Float32BufferAttribute([nose, midL, tailL, nose, tailR, midR, nose, keel, midL, nose, midR, keel].flat(), 3));
      geo.computeVertexNormals();
      const plane = this.card(geo, '#ffffff', 1);
      (plane.material as THREE.Material).side = THREE.DoubleSide;
      hero.add(plane);
    }
  }

  private buildHandle() {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 18), new THREE.MeshBasicMaterial({ color: this.pal.mark, fog: false, depthTest: false }));
    ball.renderOrder = 8;
    const rim = new THREE.Mesh(new THREE.SphereGeometry(0.86, 24, 18), new THREE.MeshBasicMaterial({ color: '#17213f', fog: false, depthTest: false }));
    rim.renderOrder = 7;
    this.handle.add(rim, ball);
  }

  /** t = null parks it at the start. */
  private placeHero(t: number | null, v: Vals = this.vals) {
    const kind = this.level.motion.kind;
    const at = (s: number) => {
      const p = world(this.level.motion.position(v, s));
      if (kind === 'arc') p.y += BALL;
      return p;
    };
    this.hero.rotation.set(0, 0, 0);
    if (t === null) {
      this.hero.position.set(0, kind === 'arc' ? 1.1 : kind === 'weave' ? 2 : 0, 0);
      return;
    }
    const p = at(t);
    this.hero.position.copy(p);
    if (kind === 'arc') this.hero.rotation.set(0, 0, -t * 4);
    if (kind === 'weave') {
      const q = at(t + 0.02);
      const turn = Math.atan2(-(q.z - p.z), q.x - p.x);
      this.hero.rotation.set(turn * -0.6, turn, 0, 'YXZ');
    }
  }

  /** The teacher's pen: a tick for a hit, a measured gap for a miss. */
  private mark(verdict: Verdict, v: Vals) {
    if (!this.preview) this.dots(v, verdict.stopT, this.result);
    if (verdict.ok) {
      const x = this.level.motion.kind === 'weave' ? COURSE : v.d;
      const y = this.level.motion.kind === 'weave' ? 5 : 1;
      const right = this.level.motion.kind === 'dash' ? 5.5 : this.level.motion.kind === 'arc' ? 4.5 : 0;
      const s = this.box.getSize(new THREE.Vector3()).x / 55;
      const pts = [[-1.6, 1.2], [-0.4, 0], [2.4, 4]].map(([a, b]) => new THREE.Vector3(x + right + a * s, y + b * s, 0));
      this.result.add(this.line(pts, this.pal.pen, 9));
    } else if (verdict.gap) {
      const { from, to, label } = verdict.gap;
      const z = 1.7;
      this.result.add(
        this.line([new THREE.Vector3(from, 0.1, z), new THREE.Vector3(to, 0.1, z)], this.pal.pen, 4),
        ...[from, to].map((x) => this.line([new THREE.Vector3(x, 0.1, z - 0.6), new THREE.Vector3(x, 0.1, z + 0.6)], this.pal.pen, 4)),
      );
      const l = this.label(label, this.pal.pen, 17);
      l.position.set((from + to) / 2, this.level.motion.kind === 'dash' ? 4.2 : 2.6, z);
      this.result.add(l);
    }
  }
}
