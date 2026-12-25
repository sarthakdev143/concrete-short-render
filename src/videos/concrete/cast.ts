// Hero + workers as lit flat sprites on the NOINK layer (template Pool/Actor/Fx system).
// Story beats are driven by story.ts state functions; reactions use a 2-frame lead before the word.
import * as THREE from "three";
import { Pen, fxShadow, fxContact, bodyFront, bodyHero, fxPour, fxDustRing, fxXray, WORKER, soldier, townsfolk, Expr } from "./toon";
import { FPS, W, stoneAt, drinkAt, bellyAt, heroPose, phoneAt, xrayAt, shakeAt, slumpAt, smooth } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { LIGHTS } from "./lights";

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
const HERO_GEO = BODY; // hero uses the template 600x1000 card exactly (same offsets, same scale)

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "hero"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const heroExpr = (t: number): Expr => {
  if (t < W.tombstone - LEAD) return t < 3.0 ? "grin" : "shock";
  if (t < W.greyRuin - LEAD) return "pained";
  if (t < W.diaphragm - LEAD) return "shock";
  if (t < W.monument - LEAD) return "pained";
  if (t < W.petrified - LEAD) return "dazed";
  return "neutral"; // stone: eyes shut via blink=1 once s>0.6 (toon)
};
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  void k;
  const col = "#3d3a4a";
  out.fx.push({ key: `blob|contact|${col}`, cw: 128, ch: 128, draw: (p) => fxContact(p, col), x, y: y + 0.02, z, w: 0.55 * sc, h: 0.42 * sc, flat: true, rot: 0 });
  out.fx.push({ key: "blob|shadow|#4a4658", cw: 128, ch: 256, draw: (p) => fxShadow(p, "#4a4658"), x, y: y + 0.018, z, w: 0.72 * sc, h: 2.2 * sc, flat: true, rot: 0 });
};

export type Stage = { places: Place[]; fx: FxPlace[] };
const SWAPS = [W.tombstone, W.greyRuin, W.diaphragm, W.monument, W.petrified, W.sets, W.trapped, W.forever];

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = stoneAt(t), belly = bellyAt(t), drink = drinkAt(t), pose = heroPose(t);
  const phone = phoneAt(t), xray = xrayAt(t), shake = shakeAt(t), slump = slumpAt(t);
  const heroY = pose === "stand" ? 0.12 : pose === "kneel" ? 0.10 : 0.12;
  const d = cam.pos.distanceTo(new THREE.Vector3(0, 1.2, 0));
  const [hw, hh2, hk] = tier(d);
  const lid = lidAt(t, 7, SWAPS);
  const expr = heroExpr(t);
  const tilt = 3 * smooth((t - W.diaphragm) / 2.5) + 1.5 * smooth((t - W.sets) / 2);
  const headTilt = 6 * smooth((t - W.petrified) / 2.5) + 10 * slump;
  out.places.push({
    key: `hero|${q(s, 40)}|${q(belly, 40)}|${q(drink, 30)}|${q(phone, 20)}|${q(xray, 20)}|${q(shake, 20)}|${q(slump, 20)}|${expr}|${q(lid, 4)}|${q(tilt, 10)}|${q(headTilt, 10)}|${pose}`,
    geo: "hero", x: 0, y: heroY, z: 0, scale: 1, yaw: 0,
    size: [hw, hh2, hk],
    draw: (p) => bodyHero(p, WORKER, { expr, blink: lid, s, belly, drink, pose, tilt, headTilt, holdPhone: phone, xray, shake, slump }),
  });
  blob(out, 0, heroY + 0.01, 0, 1, 1);
  // X-ray cutaway card during the intestines beat (shot 8): framed over the belly, readable size
  if (id === 8) {
    const ph = q(((t * 0.6) % 1), 20);
    out.fx.push({ key: `xray${ph}`, cw: 600, ch: 800, draw: (p) => fxXray(p, ph), x: 0, y: 0.62, z: 0.5, w: 1.05, h: 1.4 });
  }
  // dust ring on the petrify snap + finale
  for (const [bt, dur] of [[W.petrified, 1.2], [W.forever, 1.4]] as const) {
    const u = (t - bt) / dur;
    if (u >= 0 && u < 1) {
      const ph = q(u, 24);
      out.fx.push({ key: `dust${ph}`, cw: 400, ch: 400, draw: (p) => fxDustRing(p, ph), x: 0, y: 0.7, z: 0.2, w: 3.2, h: 3.2, soft: true });
    }
  }
  // two workers laughing in the background during the hook (shots 1-3), reacting at "sits" (shot 6)
  if (id <= 3 || id === 6) {
    const spots: [number, number, number][] = [[-3.6, 0, -5.5], [3.9, 0, -6.5]];
    spots.forEach(([x, y, z], i) => {
      const o = soldier(i + 1, { jacket: i ? "#8c3b4a" : "#3f6fb5", hat: "cap", cap: "#3b3f52", rifle: false });
      const dd = cam.pos.distanceTo(new THREE.Vector3(x, y + 1.2, z));
      const [w, h, k] = tier(dd);
      const laugh = t < W.tombstone - LEAD ? "laugh" : "grin";
      out.places.push({
        key: `w${i}|${laugh}|${q(lidAt(t, 40 + i), 4)}`, x, y, z, scale: 1, yaw: 0, size: [w, h, k],
        draw: (p) => bodyFront(p, o, { mode: "stand", expr: laugh as Expr, blink: lidAt(t, 40 + i), lift: 0 }),
      });
      blob(out, x, y, z, 1, 1);
    });
  }
  // background bystander by the wall in wide shots (shots 5, 9, 13)
  if (id === 5 || id === 9 || id === 13) {
    const o = townsfolk(2);
    const dd = cam.pos.distanceTo(new THREE.Vector3(-5.5, 1.2, -9));
    const [w, h, k] = tier(dd);
    out.places.push({
      key: `bystander|${q(lidAt(t, 55), 4)}`, x: -5.5, y: 0, z: -9, scale: 1, yaw: 0, size: [w, h, k],
      draw: (p) => bodyFront(p, o, { mode: "stand", expr: "nervous", blink: lidAt(t, 55), lift: 0 }),
    });
    blob(out, -5.5, 0, -9, 1, 1);
  }
  void LIGHTS;
  return out;
};
