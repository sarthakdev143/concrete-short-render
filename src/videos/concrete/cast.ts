// Cast and effects as lit flat cards on the NOINK layer, staged per shot from story.ts.
import * as THREE from "three";
import { Pen, fxShadow, fxContact, bodyFront, fxBurst, fxSplash, fxStars, ANGLER, RIVAL_A, RIVAL_B, LANDLORD, JUDGE, townsfolk, Expr,
  fxTape, fxCalendar, fxRod, fxBait, fxFish, fxTrophy, fxRulebook, fxLaw, fxHazard, fxRent, fxConfetti } from "./toon";
import { FPS, W, growthAt, castAt, fightAt, cheerAt, stampAt, leanAt, smooth } from "./story";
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
const HERO_GEO = BODY;
const CARD = new THREE.PlaneGeometry(1, 1);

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
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const col = "#4a4658";
  out.fx.push({ key: `blob|contact|${col}`, cw: 128, ch: 128, draw: (p) => fxContact(p, col), x, y: y + 0.02, z, w: 0.55 * sc, h: 0.42 * sc, flat: true, rot: 0 });
  out.fx.push({ key: "blob|shadow|#3d3a4a", cw: 128, ch: 256, draw: (p) => fxShadow(p, "#3d3a4a"), x, y: y + 0.018, z, w: 0.72 * sc, h: 2.2 * sc, flat: true, rot: 0 });
};
const fx = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, extra: Partial<FxPlace> = {}) => {
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...extra });
};

export type Stage = { places: Place[]; fx: FxPlace[] };
const SWAPS = [W.dropped, W.catfish, W.foul, W.anatomy, W.trophy, W.license];

const heroExpr = (t: number): Expr => {
  if (t < W.dumbass - LEAD) return "grin";
  if (t < W.jeans - LEAD) return "stern";
  if (t < W.competition - LEAD) return "dazed";
  if (t < W.dropped - LEAD) return "neutral";
  if (t < W.catfish - LEAD) return "grin";
  if (t < W.rulebook - LEAD) return "shock";
  if (t < W.anatomy - LEAD) return "grin";
  return "laugh";
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const d = cam.pos.distanceTo(new THREE.Vector3(0, 1.2, 0));
  const [hw, h2, hk] = tier(d);
  const lid = lidAt(t, 7, SWAPS);
  const expr = heroExpr(t);
  const growth = growthAt(t), cast = castAt(t), fight = fightAt(t), cheer = cheerAt(t), stamp = stampAt(t), lean = leanAt(t);
  const sprite = (key: string, o: ReturnType<typeof townsfolk>, x: number, y: number, z: number,
    e: Expr, opts: Parameters<typeof bodyFront>[2] = {}, scale = 1) => {
    const dd = cam.pos.distanceTo(new THREE.Vector3(x, y + 1.2, z));
    const [w, h, k] = tier(dd);
    out.places.push({
      key: `${key}|${e}|${q(lidAt(t, Math.round(x * 13 + z * 7 + 40)), 4)}|${q(opts.tilt ?? 0, 10)}|${q(opts.lift ?? 60, 10)}`,
      x, y, z, scale, size: [w, h, k],
      draw: (p) => bodyFront(p, o, { mode: "stand", expr: e, blink: lidAt(t, Math.round(x * 13 + z * 7 + 40)), ...opts }),
    });
    blob(out, x, y, z, scale);
  };
  const hy = 0.12; // dock top
  const heroOpts: Parameters<typeof bodyFront>[2] = {
    mode: id === 4 ? "stroll" : "stand", phase: t * 1.1,
    expr, blink: lid, tilt: 15 * lean - 3 * cheer, headTilt: 6 * lean - 8 * cheer,
    lift: id === 11 ? 110 : id === 12 || id === 13 ? 65 + 25 * lean : 60 + 30 * cheer,
    wave: cheer > 0.4 ? 0.7 : 0,
    seed: 3,
  };
  out.places.push({
    key: `hero|${expr}|${q(lid, 4)}|${q(heroOpts.tilt ?? 0, 10)}|${q(heroOpts.lift ?? 60, 10)}|${q(cheer, 20)}|${q(lean, 20)}|${id === 4 ? "walk" : "stand"}`,
    geo: "hero", x: 0, y: hy, z: 0, scale: 1, yaw: 0, size: [hw, h2, hk],
    draw: (p) => bodyFront(p, ANGLER, heroOpts),
  });
  blob(out, 0, hy, 0, 1);

  // SHOT 2: tape measure + smug hero
  if (id === 2) {
    const u = smooth((t - W.finished) / 1.4);
    fx(out, `tape${q(u, 25)}`, 600, 220, (p) => fxTape(p, u), 1.05, 1.28, 0.65, 1.45, 0.53);
  }
  // SHOT 3 & 5: ten-day calendar / growth montage
  if (id === 3 || id === 5) {
    const day = growth * 10;
    fx(out, `cal${q(day, 10)}`, 500, 500, (p) => fxCalendar(p, day), id === 3 ? -1.2 : 1.05, 1.35, 0.55, 1.05, 1.05);
    if (id === 5) fx(out, `tapeG${q(growth, 20)}`, 600, 220, (p) => fxTape(p, growth), -1.0, 0.75, 0.55, 1.35, 0.5);
  }
  // SHOT 6 & 7: jeans become a public hazard
  if (id === 6 || id === 7) {
    fx(out, `haz${q(t * 2, 15)}`, 500, 400, (p) => fxHazard(p, t), -1.05, 0.42, 1.0, 1.1, 0.88);
    fx(out, "tapeLow", 600, 220, (p) => fxTape(p, t), 0.75, 0.42, 0.85, 1.2, 0.44);
  }
  // SHOT 7 & 8: landlord + rent by the foot
  if (id === 7) sprite("landlord", LANDLORD, 2.0, 0, 3.0, "stern", { tilt: -3, lift: 95 });
  if (id === 8) {
    sprite("landlordCU", LANDLORD, 0.85, 0, 1.8, "stern", { tilt: -4, lift: 105 });
    fx(out, `rent${q(t * 2, 15)}`, 600, 400, (p) => fxRent(p, t), -0.9, 0.85, 0.55, 1.45, 0.95);
  }
  // SHOT 1, 9, 10, 16: rival anglers & crowd
  if (id === 1 || id === 9 || id === 10) {
    sprite("rivalA", RIVAL_A, -2.05, hy, -3.0, t < W.competition ? "grin" : "stern", { lift: 80, tilt: 4 });
    fx(out, `rodA${q(t, 12)}`, 600, 800, (p) => fxRod(p, t), -2.35, 1.65, -3.4, 1.15, 1.55);
    sprite("rivalB", RIVAL_B, 2.05, hy, -3.2, "stern", { lift: 75, tilt: -3 });
    fx(out, `rodB${q(t, 12)}`, 600, 800, (p) => fxRod(p, t + 1.7), 2.3, 1.65, -3.6, 1.15, 1.55);
    fx(out, `baitA${q(t, 12)}`, 360, 360, (p) => fxBait(p, t), -1.55, 0.45, -2.6, 0.5, 0.5);
    if (id !== 1) {
      sprite("rivalC", RIVAL_A, -4.5, 0, 4.6, "grin", { lift: 70, mirror: false }, 1);
      sprite("fanA", townsfolk(2), 5.0, 0, 4.4, "laugh", { wave: 0.5 });
      sprite("fanB", townsfolk(4), -6.2, 0, 5.2, "grin", {});
    }
  }
  // SHOT 11: deadpan empty hands; a confused rival in the back
  if (id === 11) sprite("confused", RIVAL_B, -2.2, hy, -2.2, "dazed", { headTilt: 12 });
  // SHOT 12: splash where the living line hits the lake
  if (id === 12 && cast > 0.55) {
    const u = q((t - W.dropped) / 1.1, 20);
    fx(out, `splashC${u}`, 400, 400, (p) => fxSplash(p, Math.min(1, Math.max(0, u))), -1.1, 0.1, -6.2, 1.6, 1.2, { soft: true });
  }
  // SHOT 13: catfish breach + big splash + burst
  if (id === 13 || id === 14) {
    const breach = id === 13 ? fight : 0.6;
    fx(out, `fish${q(t * 4, 20)}`, 900, 600, (p) => fxFish(p, t), -1.25, 0.55 + 0.45 * breach, -5.9, 3.1, 2.07);
    const u = Math.min(1, Math.max(0, (t - W.catfish) / 1.3));
    fx(out, `splashF${q(u, 18)}`, 400, 400, (p) => fxSplash(p, u), -1.25, 0.05, -5.9, 3.4, 2.1, { soft: true });
    if (id === 13 && u < 0.75) fx(out, `burst${q(u, 18)}`, 400, 400, (p) => fxBurst(p, u, "#fff3b0", 12, 40, 220), -1.25, 0.75, -5.6, 2.4, 2.4, { soft: true });
  }
  // SHOT 14: judges call foul
  if (id === 14) {
    sprite("judgeA", JUDGE, 1.35, hy, -1.4, "shock", { lift: 115, tilt: 6 });
    sprite("judgeB", JUDGE, -1.85, hy, -2.1, "stern", { lift: 100, tilt: -6 });
    fx(out, "starsFoul", 400, 400, (p) => fxStars(p, (t * 0.6) % 1), 1.4, 2.0, -1.6, 0.9, 0.9, { soft: true });
  }
  // SHOT 15: the rulebook loophole
  if (id === 15) {
    const u = (t - W.rulebook) / 1.6;
    fx(out, `rule${q(u, 24)}`, 800, 600, (p) => fxRulebook(p, u), 0.0, 1.2, 0.55, 1.9, 1.42);
  }
  // SHOT 16: trophy + confetti + cheering crowd
  if (id === 16 || id === 18) {
    fx(out, "trophyCup", 500, 700, (p) => fxTrophy(p, t), id === 16 ? 0.05 : 1.05, id === 16 ? 1.9 : 1.25, 0.4, id === 16 ? 1.0 : 0.8, id === 16 ? 1.4 : 1.12);
    if (id === 16) {
      const u = q((t - W.trophy) / 2.2, 24);
      fx(out, `conf${u}`, 600, 600, (p) => fxConfetti(p, Math.min(1.4, u)), 0, 1.8, 0.65, 3.4, 3.4, { soft: true });
      fx(out, `burstT${u}`, 400, 400, (p) => fxBurst(p, Math.min(1, u), "#fff3b0", 14, 30, 240), 0, 1.8, 0.5, 2.2, 2.2, { soft: true });
      sprite("fanC", townsfolk(1), -4.6, 0, 4.2, "laugh", { wave: 0.9 });
      sprite("fanD", townsfolk(3), 4.8, 0, 4.0, "laugh", { wave: 0.8 });
    }
  }
  // SHOT 17 & 18: city official stamps the new law
  if (id === 17) {
    sprite("official", JUDGE, 1.15, 0, 1.6, "stern", { lift: 120, tilt: -8 });
    fx(out, `law${q(stamp, 24)}`, 600, 700, (p) => fxLaw(p, stamp), -0.85, 1.15, 0.55, 1.15, 1.34);
  }
  if (id === 18) {
    fx(out, "lawFinal", 600, 700, (p) => fxLaw(p, 1), -0.35, 1.3, 0.5, 1.3, 1.52);
    sprite("officialFinal", JUDGE, 2.0, 0, 1.8, "stern", { lift: 105 });
  }
  void LIGHTS; void HERO_GEO; void fxStars;
  return out;
};
