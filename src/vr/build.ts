// Small mesh helpers for the VR edition. Everything is built from primitives: no downloads, light on a headset.
import * as THREE from 'three';

const mats = new Map<string, THREE.Material>();
export function mat(color: number, opts: { emissive?: number; rough?: number; metal?: number; transparent?: number; side?: THREE.Side } = {}): THREE.Material {
  const key = `${color}|${opts.emissive ?? ''}|${opts.rough ?? ''}|${opts.metal ?? ''}|${opts.transparent ?? ''}|${opts.side ?? ''}`;
  let m = mats.get(key);
  if (!m) {
    const common = { color, emissive: opts.emissive ?? 0, transparent: opts.transparent !== undefined, opacity: opts.transparent ?? 1, side: opts.side ?? THREE.FrontSide };
    // Lambert is much cheaper per pixel on a headset; only shiny things pay for PBR.
    m = opts.metal !== undefined || opts.rough !== undefined
      ? new THREE.MeshStandardMaterial({ ...common, roughness: opts.rough ?? 0.85, metalness: opts.metal ?? 0.05 })
      : new THREE.MeshLambertMaterial(common);
    mats.set(key, m);
  }
  return m;
}

export function box(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0, o: Parameters<typeof mat>[1] = {}): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, o));
  m.position.set(x, y, z);
  return m;
}

export function cyl(rt: number, rb: number, h: number, color: number, x = 0, y = 0, z = 0, seg = 10, o: Parameters<typeof mat>[1] = {}): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, o));
  m.position.set(x, y, z);
  return m;
}

export function ball(r: number, color: number, x = 0, y = 0, z = 0, o: Parameters<typeof mat>[1] = {}): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), mat(color, o));
  m.position.set(x, y, z);
  return m;
}

export function cone(r: number, h: number, color: number, x = 0, y = 0, z = 0, o: Parameters<typeof mat>[1] = {}): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), mat(color, o));
  m.position.set(x, y, z);
  return m;
}

/** A standing person, about 1.75 m at scale 1, facing +z. userData.parts holds head and arm pivots for gestures. */
export function figure(body: number, skin = 0xd8b090, opts: { hat?: number; cloak?: boolean; scale?: number; hair?: number } = {}): THREE.Group {
  const g = new THREE.Group();
  g.add(cyl(0.11, 0.13, 0.8, 0x2a2a30, -0.12, 0.4, 0), cyl(0.11, 0.13, 0.8, 0x2a2a30, 0.12, 0.4, 0));
  if (opts.cloak) g.add(cone(0.42, 1.2, body, 0, 0.75, 0));
  g.add(cyl(0.2, 0.26, 0.65, body, 0, 1.12, 0));
  const arm = (side: number) => {
    const pivot = new THREE.Group(); pivot.position.set(side * 0.3, 1.38, 0);
    pivot.add(cyl(0.06, 0.06, 0.6, body, 0, -0.28, 0));
    g.add(pivot);
    return pivot;
  };
  const armL = arm(-1); const armR = arm(1);
  const head = new THREE.Group(); head.position.set(0, 1.6, 0);
  head.add(ball(0.15, skin, 0, 0, 0), ball(0.025, 0x111111, -0.055, 0.02, 0.135), ball(0.025, 0x111111, 0.055, 0.02, 0.135));
  if (opts.hair !== undefined) head.add(ball(0.155, opts.hair, 0, 0.06, -0.03));
  if (opts.hat !== undefined) head.add(cyl(0.24, 0.24, 0.03, opts.hat, 0, 0.13, 0), cyl(0.13, 0.15, 0.18, opts.hat, 0, 0.23, 0));
  g.add(head);
  g.userData.parts = { head, armL, armR };
  g.scale.setScalar(opts.scale ?? 1);
  return g;
}

/** Text drawn on a canvas, shown on a plane `w` metres wide. */
export class TextPlane {
  readonly canvas = document.createElement('canvas');
  readonly ctx: CanvasRenderingContext2D;
  readonly tex: THREE.CanvasTexture;
  readonly mesh: THREE.Mesh;
  constructor(pxW: number, pxH: number, w: number) {
    this.canvas.width = pxW; this.canvas.height = pxH;
    this.ctx = this.canvas.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.generateMipmaps = false;
    this.tex.minFilter = THREE.LinearFilter;
    const m = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, (w * pxH) / pxW), m);
    this.mesh.renderOrder = 10;
  }
  get material(): THREE.MeshBasicMaterial { return this.mesh.material as THREE.MeshBasicMaterial; }
  clear(): void { this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); }
  update(): void { this.tex.needsUpdate = true; }
}

export const FONT = '"Future", "Trebuchet MS", Verdana, sans-serif';

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/** Word-wrap `text` to `maxW` px. */
export function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  let cur = '';
  for (const word of text.split(' ')) {
    const t = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = word; } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}
