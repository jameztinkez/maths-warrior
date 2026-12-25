// The 3D page the puzzles happen on: camera, dragging and playing a run.
// What's in the picture comes from the level's own draw function.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { follows, type Level, type V3, type Vals, type Verdict } from './core';
import { FOV, PALETTES, ThreeKit, squares, world } from './kit';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Stage {
  onDrag: (p: V3) => void = () => {};
  onClock: (t: number | null) => void = () => {};
  active = false;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 900);
  private controls: OrbitControls;
  private sun = new THREE.DirectionalLight('#ffffff', 2.2);
  private ground = new THREE.Group();
  private handle = new THREE.Group();
  private kit: ThreeKit;
  private level!: Level;
  private vals: Vals = {};
  private ideal: Vals | null = null; // the preferred line, when there's a bonus for it
  private preview = false; // the curve shows before the run
  private canDrag = false;
  private dragging = false;
  private run: null | { t: number; hold: number; rate: number; verdict: Verdict; stop: number; vals: Vals; done?: () => void } = null;

  private goalPos = new THREE.Vector3();
  private goalTarget = new THREE.Vector3();
  private box = new THREE.Box3(); // the puzzle itself
  private shown = new THREE.Box3(); // what the camera is framing right now
  private viewDir = new THREE.Vector3(0, 0.3, 1);
  private autoCam = true;
  private last = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.kit = new ThreeKit(() => (canvas.parentElement!.clientHeight || 600) / this.tall);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#c9d6ea', 1.7), this.sun, this.sun.target, this.ground, this.kit.root, this.handle);

    for (const [r, colour, order] of [[0.86, '#17213f', 7], [0.7, '#ffe04a', 8]] as const) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), new THREE.MeshBasicMaterial({ color: colour, fog: false, depthTest: false }));
      m.renderOrder = order;
      this.handle.add(m);
    }

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.addEventListener('start', () => (this.autoCam = false));

    // Runs before OrbitControls sees the event, so grabbing the handle never turns the camera.
    canvas.addEventListener('pointerdown', (e) => this.grab(e), { capture: true });
    canvas.addEventListener('pointermove', (e) => this.move(e));
    const drop = () => { this.dragging = false; if (!this.playing) this.controls.enabled = true; canvas.style.cursor = ''; };
    canvas.addEventListener('pointerup', drop);
    canvas.addEventListener('pointercancel', drop);

    const watch = new ResizeObserver(() => this.resize());
    watch.observe(canvas.parentElement!);
    const words = canvas.parentElement!.querySelector('.mission');
    if (words) watch.observe(words);
    requestAnimationFrame((t) => this.frame(t));
  }

  private get playing() { return !!this.run?.done; }

  // ------------------------------------------------------------ public

  /** Draw a new puzzle. `best` is its answer, used only to make the view big enough. */
  load(level: Level, vals: Vals, best: Vals, show: { preview: boolean; handle: boolean; bonus: boolean }) {
    this.level = level;
    const pal = PALETTES[level.world];
    this.kit.reset(pal);
    this.run = null;
    this.onClock(null);
    this.controls.enabled = true;
    this.preview = show.preview;
    this.ideal = show.bonus ? best : null;
    this.canDrag = show.handle;
    this.scene.background = new THREE.Color(pal.paper);
    this.scene.fog = new THREE.Fog(pal.paper, 100, 300);
    this.buildGround();
    this.vals = vals;
    const [a, b] = level.box(best);
    this.box.setFromPoints([world(a), world(b)]);
    this.viewDir.copy(world(level.view ?? [-0.14, 0.26, -1]));
    this.fit(this.box);
    this.autoCam = true;
    this.camera.position.copy(this.goalPos);
    this.controls.target.copy(this.goalTarget);
    this.redraw();
  }

  /** The numbers changed. `refit` moves the camera back if the curve has outgrown the view. */
  update(vals: Vals, refit = false) {
    this.vals = vals;
    this.run = null;
    if (refit && this.preview) this.fit(this.viewBox(vals));
    this.redraw();
  }

  play(vals: Vals, verdict: Verdict, done: () => void) {
    const T = this.level.T(vals);
    const stop = Math.max(0.01, Math.min(verdict.stopT ?? T, T));
    this.controls.enabled = false;
    this.autoCam = true;
    this.fit(this.viewBox(vals));
    this.run = { t: 0, hold: 0, rate: Math.max(1, stop / 5), verdict, stop, vals, done };
  }

  /** Where the drag handle is on screen, in CSS pixels. */
  handleOnScreen() {
    const r = this.canvas.getBoundingClientRect();
    const v = this.handle.position.clone().project(this.camera);
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  // ------------------------------------------------------------ the picture

  private redraw() {
    const { kit, level, run } = this;
    const { pal } = kit;
    const known = this.preview || !!run;
    // Numbers still to be worked out get a stand-in, so a level can always do its sums.
    const vals = { ...level.explore.start, ...(run?.vals ?? this.vals) };
    kit.begin();
    if (known && this.ideal) {
      const colour = follows(level, vals, this.ideal) ? '#5fd39a' : pal.mark;
      if (level.spots) for (const p of level.spots(this.ideal)) kit.disc([p[0], p[1] + 0.03, p[2]], 1.1, colour);
      else kit.line(level.curve(this.ideal), colour, 13, { opacity: 0.8 });
    }
    if (known && !level.plain) {
      const pts = level.curve(vals);
      const colour = pal[(level.curveColour ?? 'x') as 'x'] ?? pal.ink;
      if (this.preview) kit.line(pts, colour, 3.5, { dash: true });
      if (run) kit.line(this.upTo(pts, run.t / level.T(run.vals)), pal.ink, 4.5);
    }
    level.draw(kit, vals, { t: run ? Math.min(run.t, run.stop) : null, known });
    if (run && run.t >= run.stop) this.mark(run.verdict, vals);
    kit.end();
    this.handle.visible = this.canDrag && !this.playing && !run?.verdict.ok;
    if (this.canDrag) this.handle.position.copy(world(level.handle.at(vals)));
  }

  private upTo(pts: V3[], share: number): V3[] {
    const at = Math.min(1, Math.max(0, share)) * (pts.length - 1);
    const i = Math.floor(at), k = at - i;
    const out = pts.slice(0, i + 1);
    if (k > 1e-6 && pts[i + 1]) out.push([0, 1, 2].map((j) => pts[i][j] + (pts[i + 1][j] - pts[i][j]) * k) as V3);
    return out;
  }

  /** The teacher's pen: a tick for a hit, a measured gap for a miss. */
  private mark(verdict: Verdict, v: Vals) {
    const { kit, level } = this;
    const pen = kit.pal.pen;
    if (verdict.ok) {
      const [x, y, z] = level.tick?.(v) ?? level.curve(v).at(-1)!;
      const s = this.box.getSize(new THREE.Vector3()).length() / 60;
      kit.line([[x - 1.6 * s, y + 1.2 * s, z], [x - 0.4 * s, y, z], [x + 2.4 * s, y + 4 * s, z]], pen, 9);
    } else if (verdict.gap) {
      const { from, to, label } = verdict.gap;
      kit.line([from, to], pen, 4);
      const upright = Math.abs(to[1] - from[1]) > Math.abs(to[0] - from[0]) + Math.abs(to[2] - from[2]);
      for (const p of [from, to]) kit.line(upright ? [[p[0] - 0.6, p[1], p[2]], [p[0] + 0.6, p[1], p[2]]] : [[p[0], p[1], p[2] - 0.6], [p[0], p[1], p[2] + 0.6]], pen, 4);
      kit.label(label, [(from[0] + to[0]) / 2 + (upright ? 0.9 : 0), (from[1] + to[1]) / 2 + (upright ? 0 : 1.6), from[2]], pen, 17, { left: upright });
    }
  }

  private buildGround() {
    this.ground.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      if (m.material) { (m.material as THREE.MeshBasicMaterial).map?.dispose(); (m.material as THREE.Material).dispose(); }
    });
    this.ground.clear();
    const space = this.level.world === 'space';
    const paper = squares(this.kit.pal, 800, 800, -400, -400, true);
    paper.rotation.x = -Math.PI / 2;
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.ShadowMaterial({ opacity: space ? 0.5 : 0.17 }));
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = 0.015;
    shade.receiveShadow = true;
    this.ground.add(paper, shade);
    if (!space) return;
    const pts: number[] = [];
    for (let i = 0; i < 500; i++) {
      const a = Math.random() * Math.PI * 2;
      pts.push(20 + Math.cos(a) * 380, (0.05 + Math.random() * 0.9) * 260, Math.sin(a) * 380);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.ground.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe7ff', size: 2, sizeAttenuation: false, fog: false })));
  }

  // ------------------------------------------------------------ input

  private nearHandle(e: PointerEvent) {
    if (!this.canDrag || this.playing || !this.handle.visible) return false;
    const h = this.handleOnScreen();
    return Math.hypot(e.clientX - h.x, e.clientY - h.y) < (e.pointerType === 'touch' ? 40 : 26);
  }

  private grab(e: PointerEvent) {
    if (!this.nearHandle(e)) return;
    this.dragging = true;
    this.controls.enabled = false;
    this.canvas.setPointerCapture(e.pointerId);
    this.canvas.style.cursor = 'grabbing';
  }

  private move(e: PointerEvent) {
    if (!this.dragging) {
      this.canvas.style.cursor = this.nearHandle(e) ? 'grab' : '';
      return;
    }
    const r = this.canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    const n = this.level.handle.floor ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
    const hit = ray.ray.intersectPlane(new THREE.Plane(n, -n.dot(this.handle.position)), new THREE.Vector3());
    if (hit) this.onDrag([hit.x, hit.y, -hit.z]);
  }

  // ------------------------------------------------------------ frame loop

  private frame(now: number) {
    requestAnimationFrame((t) => this.frame(t));
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.tick(dt);
  }

  /** Move everything on by dt seconds and draw it. */
  tick(dt: number) {
    if (!this.active || !this.level) return;
    const chase = this.playing && this.step(dt);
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
    this.render();
  }

  private render() {
    const el = this.canvas.parentElement!;
    this.camera.updateMatrixWorld();
    this.kit.thin(this.camera, el.clientWidth, el.clientHeight);
    this.renderer.render(this.scene, this.camera);
  }

  /** Advance the run. Returns true while the chase camera is in charge. */
  private step(dt: number): boolean {
    const run = this.run!;
    run.t += dt * run.rate;
    if (this.level.clock) this.onClock(Math.min(run.t, run.stop));
    if (run.t >= run.stop) {
      run.hold += dt;
      if (run.hold > 0.45) {
        const done = run.done!;
        run.done = undefined;
        this.controls.enabled = true;
        this.onClock(null);
        done();
      }
      this.redraw();
      return false;
    }
    this.redraw();
    if (!this.level.chase || reduced()) return false;
    const { eye, look } = this.level.chase(run.vals, run.t);
    const k = 1 - Math.exp(-dt * 4);
    this.camera.position.lerp(world(eye), k);
    this.controls.target.lerp(world(look), k);
    return true;
  }

  // ------------------------------------------------------------ camera

  /** Move back along viewDir until the whole box is on screen, whatever the screen's shape. */
  private fit(box: THREE.Box3, from = this.viewDir) {
    this.shown.copy(box);
    const cam = this.camera.clone();
    const target = box.getCenter(new THREE.Vector3());
    const dir = from.clone().normalize();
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
        const y = (q.y + 1) * this.tall - 1; // -1 to 1 over the part below the words
        return Math.abs(q.x) < 0.95 && y > -0.95 && y < 0.93 && q.z < 1;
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
  private viewBox(v: Vals) {
    const b = this.box.clone();
    const size = this.box.getSize(new THREE.Vector3());
    const most = this.box.clone().expandByVector(new THREE.Vector3(size.x * 0.75, Math.max(size.y, 10), size.z * 0.75));
    for (const p of this.level.curve(v)) b.expandByPoint(world(p).clamp(most.min, most.max));
    b.min.y = Math.max(b.min.y, this.box.min.y);
    return b;
  }

  /** The height of the canvas, compared with the part of it below the mission. */
  private tall = 1;

  resize() {
    const el = this.canvas.parentElement!;
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    // The mission is written across the top, so the picture is centred in what's left below it.
    const words = el.querySelector<HTMLElement>('.mission');
    const top = Math.min(h * 0.45, words ? words.offsetTop + words.offsetHeight : 0);
    this.tall = h / (h - top);
    const before = this.camera.aspect;
    this.camera.aspect = w / (h - top);
    this.camera.setViewOffset(w, h - top, 0, -top, w, h);
    this.camera.updateProjectionMatrix();
    if (!this.level) return;
    // Someone who has turned the picture keeps their angle, but turning the phone still has to fit it all in.
    const turned = Math.abs(Math.log(this.camera.aspect / before)) > 0.25;
    this.fit(this.shown.clone(), this.autoCam ? undefined : this.camera.position.clone().sub(this.controls.target));
    if ((this.autoCam || turned) && !this.playing) { this.camera.position.copy(this.goalPos); this.controls.target.copy(this.goalTarget); }
    this.redraw();
    if (this.active) this.render(); // resizing wipes the canvas
  }
}
