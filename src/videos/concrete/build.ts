// Static scenery for the concrete short: a painted construction yard (procedural, no external kit).
// Reuses the template's Batch / boxGeo / quad / tri / Strand primitives and paint.ts textures.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { brick, rng, ctex, rep, stoneHD, planksHD, cobbleHD } from "./paint";
import { twoTone } from "./shade";

export type Kit = Record<string, THREE.Object3D>;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make())); mats.set(key, m); }
  return m;
};

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): Float32Array => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return out;
};
/** quad a,b,c,d counter-clockwise seen from its front; uv (u0,v0) at a, (u1,v1) at c */
export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v1], 2));
  return g;
};
export const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  return g;
};
/** axis box from min to max, texture tiled every `tile` metres (0 = one image per face) */
export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z1), V(x0, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};

/** collects pieces by material and merges them into one static mesh per material */
export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", new THREE.BufferAttribute(f32(src.attributes.position), 3));
    if (src.attributes.normal) x.setAttribute("normal", new THREE.BufferAttribute(f32(src.attributes.normal), 3)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? new THREE.BufferAttribute(f32(src.attributes.uv), 2) : new THREE.BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

// ---------------- strands (verbatim from template) ----------------
export class Strand {
  mesh: THREE.Mesh;
  private pos: Float32Array; private nor: Float32Array; private uv: Float32Array;
  constructor(public n: number, public w: number, public h: number, mat: THREE.Material, public tile = 1, cast = true) {
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 12); this.nor = new Float32Array(n * 12); this.uv = new Float32Array(n * 8);
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(this.uv, 2));
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) {
      const a = i * 4 + k, b = i * 4 + ((k + 1) % 4), c = (i + 1) * 4 + ((k + 1) % 4), d = (i + 1) * 4 + k;
      idx.push(a, b, c, a, c, d);
    }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false; this.mesh.castShadow = cast; this.mesh.receiveShadow = true;
  }
  private T = new THREE.Vector3(); private S = new THREE.Vector3(); private N = new THREE.Vector3();
  set(pts: THREE.Vector3[]) {
    const { T, S, N } = this;
    let len = 0;
    for (let i = 0; i < this.n; i++) {
      const p = pts[Math.min(i, pts.length - 1)];
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      T.subVectors(b, a).normalize();
      S.crossVectors(T, V(0, 1, 0));
      if (S.lengthSq() < 1e-6) S.set(1, 0, 0);
      S.normalize(); N.crossVectors(S, T).normalize();
      if (i) len += p.distanceTo(pts[Math.min(i - 1, pts.length - 1)]);
      for (let k = 0; k < 4; k++) {
        const sx = k === 0 || k === 3 ? -1 : 1, sy = k < 2 ? -1 : 1, j = (i * 4 + k) * 3;
        this.pos[j] = p.x + S.x * sx * this.w / 2 + N.x * sy * this.h / 2;
        this.pos[j + 1] = p.y + S.y * sx * this.w / 2 + N.y * sy * this.h / 2;
        this.pos[j + 2] = p.z + S.z * sx * this.w / 2 + N.z * sy * this.h / 2;
        const nx = S.x * sx + N.x * sy, ny = S.y * sx + N.y * sy, nz = S.z * sx + N.z * sy, nl = Math.hypot(nx, ny, nz);
        this.nor[j] = nx / nl; this.nor[j + 1] = ny / nl; this.nor[j + 2] = nz / nl;
        this.uv[(i * 4 + k) * 2] = k / 4; this.uv[(i * 4 + k) * 2 + 1] = len / this.tile;
      }
    }
    const g = this.mesh.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.attributes.uv.needsUpdate = true;
  }
}

// ---------------- yard textures (painted, via paint.ts ctex) ----------------
const dirtTex = () => ctex("dirtYard", 1024, 1024, (g, r) => {
  g.fillStyle = "#8a7a5e"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = ["#7a6a50", "#9a8a6c", "#857558", "#a39274"][Math.floor(r() * 4)];
    g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 14 + r() * 60, 10 + r() * 40, r() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = ["#6e5f48", "#b3a180", "#94835f"][Math.floor(r() * 3)];
    g.beginPath(); g.arc(r() * 1024, r() * 1024, 1 + r() * 3, 0, 7); g.fill();
  }
  for (let i = 0; i < 26; i++) { // tyre tracks / scuffs
    g.strokeStyle = "rgba(70,58,40,.35)"; g.lineWidth = 6 + r() * 8;
    g.beginPath(); const y = r() * 1024; g.moveTo(r() * 300, y); g.lineTo(600 + r() * 424, y + (r() - 0.5) * 90); g.stroke();
  }
});
const cmuTex = () => ctex("cmuWall", 1024, 512, (g, r) => {
  g.fillStyle = "#8f8a80"; g.fillRect(0, 0, 1024, 512);
  const cols = ["#a8a294", "#9c968a", "#b0aa9e", "#948f84"];
  for (let row = 0; row < 8; row++) {
    let x = row % 2 ? -130 : 0;
    while (x < 1024) {
      const w = 240 + r() * 40;
      g.fillStyle = cols[Math.floor(r() * 4)];
      g.fillRect(x + 3, row * 64 + 3, w - 6, 58);
      g.fillStyle = "rgba(255,255,255,.10)"; g.fillRect(x + 3, row * 64 + 3, w - 6, 7);
      g.fillStyle = "rgba(0,0,0,.08)"; for (let k = 0; k < 7; k++) g.fillRect(x + 8 + r() * (w - 20), row * 64 + 10 + r() * 44, 5, 4);
      x += w;
    }
  }
});
const rebarTex = () => ctex("rebarRust", 256, 256, (g, r) => {
  g.fillStyle = "#7a4a30"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = ["#8f5a38", "#633a24", "#9c6a42"][Math.floor(r() * 3)];
    g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 3, 0, 7); g.fill();
  }
});

// ---------------- yard build ----------------
/** half columns of the unfinished frame at x=±8, z=-14 behind the hero; cull boxes kept well off the hero sight lines */
export const buildYard = (root: THREE.Object3D) => {
  const b = new Batch();
  const dirt = lam("dirt", () => ({ map: dirtTex() }));
  const cmu = lam("cmu", () => ({ map: cmuTex(), color: "#f2e2c8" })); // warm multiplier counters the blue-violet shade (never lavender)
  const conc = lam("conc", () => ({ map: rep(stoneHD("concYard", ["#b9b4aa", "#aaa59a", "#c2bdb2", "#9d988e"], "#8a857a"), 1, 1) }));
  const wood = lam("plywood", () => ({ map: planksHD() }));
  const steel = lam("steelYard", () => ({ color: "#7d8088" }));
  const rust = lam("rebar", () => ({ map: rebarTex() }));
  const ochre = lam("ochrePaint", () => ({ color: "#c98a3a" }));
  const teal = lam("tealPaint", () => ({ color: "#3f7a7a" }));

  // ground: big dirt plane at y=0 (hero stands at origin); slab is a flat painted patch ON it (no occluding box)
  const gg = new THREE.PlaneGeometry(240, 240); gg.rotateX(-Math.PI / 2);
  b.add(gg, dirt, new THREE.Matrix4().makeTranslation(0, 0, -20));
  const slab = new THREE.PlaneGeometry(5.2, 5.2); slab.rotateX(-Math.PI / 2);
  b.add(slab, conc, new THREE.Matrix4().makeTranslation(0, 0.02, -1.2));
  // half-built block wall behind (z=-14, x -14..14), height varies — unfinished top edge; warm sandstone (never lavender)
  for (let x = -14; x < 14; x += 2.8) {
    const hh = 2.2 + 0.9 * Math.abs(Math.sin(x * 0.7));
    b.add(quad(V(x, 0, -12), V(x + 2.7, 0, -12), V(x + 2.7, hh, -12), V(x, hh, -12), 1, hh / 4), cmu);
    b.add(quad(V(x + 2.7, 0, -12.4), V(x, 0, -12.4), V(x, hh, -12.4), V(x + 2.7, hh, -12.4), 1, hh / 4), cmu);
    b.add(boxGeo(V(x, hh - 0.06, -12.4), V(x + 2.7, hh + 0.12, -12), 2.7), cmu);
  }
  // columns of the frame (two rows, receding) — start above head height, off-axis
  for (const [cx, cz] of [[-8, -14], [8, -14], [-8, -24], [8, -24]] as const) {
    b.add(boxGeo(V(cx - 0.45, 0, cz - 0.45), V(cx + 0.45, 9, cz + 0.45), 3), conc);
  }
  // floor plate on the frame at y=6 (behind, above sight lines for low cams)
  b.add(boxGeo(V(-8.6, 6, -24.6), V(8.6, 6.35, -13.4), 4), conc);
  // scaffold tower right-back (x~7, z~-9)
  const sc = (x0: number, z0: number, hh2: number) => {
    for (const dx of [-1, 1]) for (const dz of [-1, 1])
      b.add(new THREE.CylinderGeometry(0.05, 0.05, hh2, 8).translate(0, hh2 / 2, 0), steel, new THREE.Matrix4().makeTranslation(x0 + dx * 0.9, 0, z0 + dz * 0.9));
    for (let lv = 1; lv <= 3; lv++) {
      const y = (hh2 / 3) * lv;
      b.add(boxGeo(V(x0 - 1, y - 0.05, z0 - 1), V(x0 + 1, y + 0.05, z0 + 1), 2), wood);
    }
  };
  sc(7, -9, 6);
  sc(-12, -8, 4.5);
  // mixer (far left-back, clear of every hero sight line): drum + stand + chute
  const drum = new THREE.SphereGeometry(0.62, 20, 14);
  b.add(drum, ochre, new THREE.Matrix4().compose(V(-8.5, 1.15, -10.5), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 0.6), V(1, 0.9, 1)));
  b.add(boxGeo(V(-9.0, 0, -11.0), V(-8.0, 0.55, -10.0), 1.5), steel);
  b.add(quad(V(-8.0, 0.9, -10.2), V(-6.8, 0.35, -9.0), V(-6.65, 0.42, -8.85), V(-7.9, 1.0, -10.05), 1.5, 1), steel);
  // wheelbarrow (left mid-ground, clear of every lens path)
  b.add(boxGeo(V(-3.2, 0.35, 0.8), V(-1.9, 0.85, 1.7), 1.5), teal);
  b.add(quad(V(-1.9, 0.85, 1.25), V(-1.2, 0.9, 1.35), V(-1.2, 0.98, 1.45), V(-1.9, 0.92, 1.35), 1, 1), steel);
  const wheel = new THREE.TorusGeometry(0.28, 0.07, 8, 20);
  b.add(wheel, steel, new THREE.Matrix4().compose(V(-1.75, 0.28, 1.25), new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), V(1, 1, 1)));
  // rebar bundle (right mid-ground on blocks, parallel to the wall): rusted bars
  for (let i = 0; i < 6; i++) {
    const rod = new THREE.CylinderGeometry(0.035, 0.035, 5.2, 6); rod.rotateZ(Math.PI / 2);
    b.add(rod, rust, new THREE.Matrix4().makeTranslation(4.2, 0.28 + (i % 2) * 0.09, -1.2 + (i >> 1) * 0.16));
  }
  b.add(boxGeo(V(2.0, 0, -1.6), V(2.4, 0.22, -0.7), 1), conc);
  b.add(boxGeo(V(5.9, 0, -1.6), V(6.3, 0.22, -0.7), 1), conc);
  // low stone curb ring marking his spot (top y=0.12, hero sits on the slab inside it)
  b.add(boxGeo(V(-1.15, 0, -1.05), V(1.15, 0.12, -0.85), 2), lam("plinthStone", () => ({ map: rep(stoneHD("plinthHD"), 1, 1) })));
  b.add(boxGeo(V(-1.15, 0, 0.85), V(1.15, 0.12, 1.05), 2), lam("plinthStone", () => ({ map: rep(stoneHD("plinthHD"), 1, 1) })));
  b.add(boxGeo(V(-1.15, 0, -1.05), V(-0.95, 0.12, 1.05), 2), lam("plinthStone", () => ({ map: rep(stoneHD("plinthHD"), 1, 1) })));
  b.add(boxGeo(V(0.95, 0, -1.05), V(1.15, 0.12, 1.05), 2), lam("plinthStone", () => ({ map: rep(stoneHD("plinthHD"), 1, 1) })));
  // sand pile (left-back) + gravel pile (right-mid): cones
  const cone = (x: number, z: number, r: number, h: number, m: THREE.Material) => {
    const c = new THREE.ConeGeometry(r, h, 24, 1);
    b.add(c, m, new THREE.Matrix4().makeTranslation(x, h / 2, z));
  };
  cone(-9, -3, 2.2, 1.5, lam("sandPile", () => ({ color: "#d9c08a" })));
  cone(10, -5, 2.6, 1.7, lam("gravelPile", () => ({ color: "#9a958c" })));
  // site fence posts + top rail far behind (z=-20) — low, won't block cams
  for (let x = -20; x <= 20; x += 4) b.add(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8).translate(0, 0.9, 0), steel, new THREE.Matrix4().makeTranslation(x, 0, -20));
  b.add(boxGeo(V(-21, 1.65, -20.05), V(21, 1.78, -19.95), 4), steel);
  b.build(root);
  return { dirt, conc };
};
