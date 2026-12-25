// The drawing tools levels use, built on three.js. Shapes are kept and reused between redraws.
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import type { Kit, Palette, V3, World } from './core';

export const PALETTES: Record<World, Palette> = {
  desk: {
    paper: '#f5f8fc', minor: '#d9e6f3', major: '#a9c8e6', ink: '#17213f', soft: '#64708f',
    x: '#1c54d4', y: '#0b7a57', z: '#9a2fae', pen: '#d3302f', mark: '#ffe04a', face: '#ffffff', water: '#5aa9e6',
  },
  space: {
    paper: '#111a33', minor: '#1b2747', major: '#33446f', ink: '#eef2ff', soft: '#a3b0d4',
    x: '#92b6ff', y: '#74e0b4', z: '#eba6f7', pen: '#ff8a7c', mark: '#ffe04a', face: '#2a3860', water: '#5aa9e6',
  },
};

export const FOV = 30;
const UP = new THREE.Vector3(0, 1, 0);
export const world = (p: V3) => new THREE.Vector3(p[0], p[1], -p[2]);

/** Squared paper: a light line every metre, a strong one every five. */
export function squares(pal: Palette, w: number, h: number, x0: number, y0: number, solid: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  if (solid) { g.fillStyle = pal.paper; g.fillRect(0, 0, 512, 512); }
  const u = 512 / 5;
  g.fillStyle = pal.minor;
  for (let i = 1; i < 5; i++) { g.fillRect(i * u - 1.5, 0, 3, 512); g.fillRect(0, i * u - 1.5, 512, 3); }
  g.fillStyle = pal.major;
  for (const e of [0, 509]) { g.fillRect(e, 0, 3, 512); g.fillRect(0, e, 512, 3); }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 16;
  map.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(w, h);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + pos.getX(i) + w / 2) / 5, (y0 + pos.getY(i) + h / 2) / 5);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: !solid }));
}

type Coloured = THREE.Material & { color: THREE.Color; opacity: number };

export class ThreeKit implements Kit {
  pal = PALETTES.desk;
  readonly root = new THREE.Group();
  private pools = new Map<string, { items: THREE.Object3D[]; used: number }>();

  constructor(private viewHeight: () => number) {}

  begin() { this.pools.forEach((p) => (p.used = 0)); }
  end() { this.pools.forEach((p) => p.items.forEach((o, i) => (o.visible = i < p.used))); }

  /** In a small picture, leave out the axis numbers that would land on top of another label. */
  thin(camera: THREE.Camera, w: number, h: number) {
    const taken: number[][] = [], ticks: THREE.Sprite[] = [];
    const place = (s: THREE.Sprite) => {
      const p = s.position.clone().project(camera);
      const wide = s.userData.w - 8, high = s.userData.h * 0.7;
      const x = ((p.x + 1) / 2) * w + (0.5 - s.center.x) * wide, y = ((1 - p.y) / 2) * h;
      return [x - wide / 2, x + wide / 2, y - high / 2, y + high / 2];
    };
    for (const [key, pool] of this.pools) {
      if (!key.startsWith('label ')) continue;
      for (const s of pool.items.slice(0, pool.used) as THREE.Sprite[]) {
        s.visible = true;
        if (s.userData.tick) ticks.push(s);
        else taken.push(place(s));
      }
    }
    if (w >= 600) return;
    for (const s of ticks) {
      const a = place(s);
      s.visible = !taken.some((b) => a[0] < b[1] + 3 && b[0] < a[1] + 3 && a[2] < b[3] && b[2] < a[3]);
      if (s.visible) taken.push(a);
    }
  }

  /** Throw everything away, when the level or the colours change. */
  reset(pal: Palette) {
    this.pal = pal;
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      if (m.material) for (const mat of [m.material].flat()) { (mat as THREE.MeshBasicMaterial).map?.dispose(); mat.dispose(); }
    });
    this.root.clear();
    this.pools.clear();
  }

  private take<T extends THREE.Object3D>(key: string, make: () => T): T {
    let pool = this.pools.get(key);
    if (!pool) this.pools.set(key, (pool = { items: [], used: 0 }));
    if (pool.used === pool.items.length) {
      const o = make();
      pool.items.push(o);
      this.root.add(o);
    }
    return pool.items[pool.used++] as T;
  }

  /** A solid shape with inked edges, like something cut from card. */
  private card(key: string, geo: () => THREE.BufferGeometry, colour: string, opacity = 1, edges = 25) {
    const see = opacity < 1;
    const mesh = this.take(`${key}${see ? ' see' : ''}`, () => {
      const g = geo();
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ transparent: see, depthWrite: !see, side: see ? THREE.DoubleSide : THREE.FrontSide }));
      m.castShadow = !see;
      m.receiveShadow = !see;
      const ink = this.pal === PALETTES.space ? '#0a1024' : this.pal.ink;
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, edges), new THREE.LineBasicMaterial({ color: ink })));
      return m;
    });
    const mat = mesh.material as Coloured;
    mat.color.set(colour);
    mat.opacity = opacity;
    return mesh;
  }

  line(pts: V3[], colour: string, width = 3, o: { dash?: boolean; opacity?: number } = {}) {
    if (pts.length < 2) return;
    let room = 2;
    while (room < pts.length) room *= 2;
    const l = this.take(`line ${room} ${o.dash ? 'dash' : ''} ${o.opacity ? 'see' : ''}`, () => {
      const geo = new LineGeometry();
      geo.setPositions(new Array(room * 3).fill(0));
      const line = new Line2(geo, new LineMaterial({ dashed: !!o.dash, dashSize: 0.7, gapSize: 0.45, fog: false, transparent: !!o.opacity, depthWrite: !o.opacity }));
      line.computeLineDistances();
      line.frustumCulled = false;
      if (o.opacity) line.renderOrder = -1;
      return line;
    });
    const geo = l.geometry as LineGeometry;
    const ends = (geo.attributes.instanceStart as THREE.InterleavedBufferAttribute).data;
    const far = (geo.attributes.instanceDistanceStart as THREE.InterleavedBufferAttribute).data;
    let run = 0;
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      ends.array.set([a[0], a[1], -a[2], b[0], b[1], -b[2]], (i - 1) * 6);
      const next = run + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      far.array.set([run, next], (i - 1) * 2);
      run = next;
    }
    ends.needsUpdate = far.needsUpdate = true;
    geo.instanceCount = pts.length - 1;
    const mat = l.material as LineMaterial;
    mat.color.set(colour);
    mat.linewidth = width;
    mat.opacity = o.opacity ?? 1;
  }

  ball(at: V3, r: number, colour: string, o: { flat?: boolean; opacity?: number } = {}) {
    const see = o.opacity !== undefined;
    const m = this.take(`ball ${o.flat ? 'flat' : ''} ${see ? 'see' : ''}`, () => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), o.flat
        ? new THREE.MeshBasicMaterial({ fog: false, transparent: see, depthWrite: !see })
        : new THREE.MeshLambertMaterial({ transparent: see, depthWrite: !see }));
      mesh.castShadow = !o.flat && !see;
      return mesh;
    });
    m.position.copy(world(at));
    m.scale.setScalar(r);
    const mat = m.material as Coloured;
    mat.color.set(colour);
    mat.opacity = o.opacity ?? 1;
  }

  box(at: V3, size: V3, colour: string, o: { turn?: V3; opacity?: number } = {}) {
    const m = this.card('box', () => new THREE.BoxGeometry(1, 1, 1), colour, o.opacity);
    m.position.copy(world(at));
    m.scale.set(Math.max(size[0], 0.001), Math.max(size[1], 0.001), Math.max(size[2], 0.001));
    const [a, b, c] = o.turn ?? [0, 0, 0];
    m.rotation.set(a, b, c, 'YXZ');
  }

  rod(from: V3, to: V3, r: number, colour: string, o: { opacity?: number } = {}) {
    const m = this.card('rod', () => new THREE.CylinderGeometry(1, 1, 1, 28), colour, o.opacity);
    const a = world(from), b = world(to);
    const d = b.clone().sub(a);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(r, Math.max(d.length(), 0.001), r);
    if (d.lengthSq() > 1e-9) m.quaternion.setFromUnitVectors(UP, d.normalize());
  }

  cone(at: V3, dir: V3, r: number, h: number, colour: string) {
    const m = this.card('cone', () => new THREE.ConeGeometry(1, 1, 24), colour);
    m.position.copy(world(at));
    m.scale.set(r, h, r);
    const d = world(dir);
    if (d.lengthSq() > 1e-9) m.quaternion.setFromUnitVectors(UP, d.normalize());
  }

  ring(at: V3, axis: V3, r: number, tube: number, colour: string) {
    const ratio = Math.max(0.01, Math.round((tube / r) * 100) / 100);
    const m = this.take(`ring ${ratio}`, () => {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(1, ratio, 10, 48), new THREE.MeshLambertMaterial());
      mesh.castShadow = true;
      return mesh;
    });
    m.position.copy(world(at));
    m.scale.setScalar(r);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), world(axis).normalize());
    (m.material as Coloured).color.set(colour);
  }

  disc(at: V3, r: number, colour: string, o: { opacity?: number; axis?: V3 } = {}) {
    const m = this.take('disc', () => new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })));
    m.position.copy(world(at));
    m.scale.setScalar(r);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), world(o.axis ?? [0, 1, 0]).normalize());
    const mat = m.material as Coloured;
    mat.color.set(colour);
    mat.opacity = o.opacity ?? 1;
  }

  strip(a: V3[], b: V3[], colour: string, opacity = 0.5) {
    const n = Math.min(a.length, b.length);
    if (n < 2) return;
    let room = 2;
    while (room < n) room *= 2;
    const m = this.take(`strip ${room}`, () => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(room * 6), 3));
      const idx: number[] = [];
      for (let i = 0; i < room - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      mesh.frustumCulled = false;
      return mesh;
    });
    const pos = m.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) {
      pos.setXYZ(i * 2, a[i][0], a[i][1], -a[i][2]);
      pos.setXYZ(i * 2 + 1, b[i][0], b[i][1], -b[i][2]);
    }
    pos.needsUpdate = true;
    m.geometry.setDrawRange(0, (n - 1) * 6);
    const mat = m.material as Coloured;
    mat.color.set(colour);
    mat.opacity = opacity;
  }

  page(x0: number, y0: number, x1: number, y1: number, side: number) {
    const solid = this.pal !== PALETTES.space;
    const m = this.take(`page ${x0} ${y0} ${x1} ${y1}`, () => squares(this.pal, x1 - x0, y1 - y0, x0, y0, solid));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, -side);
  }

  label(text: string, at: V3, colour: string, px = 14, o: { maths?: boolean; light?: boolean; left?: boolean } = {}) {
    const s = this.take(`label ${text}|${colour}|${px}|${!!o.maths}${!!o.light}`, () => this.write(text, colour, px, !!o.maths, !!o.light));
    s.position.copy(world(at));
    s.center.set(o.left ? 0 : 0.5, 0.5);
    this.size(s);
  }

  /** Labels keep the same size on screen however far away the camera is. */
  private size(s: THREE.Sprite) {
    const k = (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / this.viewHeight();
    s.scale.set(s.userData.w * k, s.userData.h * k, 1);
  }

  private write(text: string, colour: string, px: number, maths: boolean, light: boolean) {
    const dpr = 2;
    const size = (n: number) => (maths ? `italic 500 ${n * dpr}px "STIX Two Text", serif` : `${light ? 400 : 700} ${n * dpr}px "Lexend", sans-serif`);
    const font = size(px);
    const [main, sub] = maths ? text.split('_') : [text];
    const c = document.createElement('canvas');
    let g = c.getContext('2d')!;
    g.font = font;
    const wide = g.measureText(main).width;
    g.font = size(px * 0.7);
    const small = sub ? g.measureText(sub).width + 2 * dpr : 0;
    c.width = Math.ceil(wide + small) + 8 * dpr;
    c.height = Math.ceil(px * 1.5 * dpr);
    g = c.getContext('2d')!;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 4 * dpr;
    g.strokeStyle = this.pal.paper;
    g.fillStyle = colour;
    const put = (t: string, f: string, x: number, y: number) => { g.font = f; g.strokeText(t, x, y); g.fillText(t, x, y); };
    put(main, font, 4 * dpr, c.height / 2);
    if (sub) put(sub, size(px * 0.7), 4 * dpr + wide + 2 * dpr, c.height / 2 + px * 0.28 * dpr);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.premultiplyAlpha = true;
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, premultipliedAlpha: true, sizeAttenuation: false, depthTest: false, fog: false, transparent: true }));
    s.renderOrder = 10;
    s.userData = { w: c.width / dpr, h: c.height / dpr, tick: light && /^-?[\d.]+$/.test(text) };
    return s;
  }
}
