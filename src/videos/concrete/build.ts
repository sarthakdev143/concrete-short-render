// Static scenery: a sunny painted-3D lakeside town, wooden competition dock and distant shore.
// Reuses the template's Batch / boxGeo / quad / tri / Strand primitives and paint.ts textures.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng, ctex, rep, grassHD, planksHD, roofHD, brick, stoneHD, water } from "./paint";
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
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1].flatMap((v) => [n.x, n.y, n.z]), 3));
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
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(d), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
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

// ---------------- strands ----------------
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
      idx.push(a, c, b, a, d, c); // outward winding for FrontSide material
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

// ---------------- lakeside world ----------------
/** Hero stands on the wooden dock at origin (top y=0.12); water lies at y=-0.22 for z < 2.5. */
export const buildLake = (root: THREE.Object3D) => {
  const b = new Batch();
  const r = rng(2411);
  const grass = lam("grassBank", () => ({ map: rep(grassHD(), 22, 16) }));
  const waterMat = lam("lakeWater", () => ({ map: rep(water(), 12, 10), color: "#e8f6ff" }));
  const farWater = lam("lakeFar", () => ({ map: rep(water(), 8, 4), color: "#dcecff" }));
  const deck = lam("dockPlanks", () => ({ map: planksHD(), color: "#f0d9b5" }));
  const post = lam("dockPost", () => ({ color: "#7c5b3e" }));
  const rope = lam("buntRope", () => ({ color: "#d8ccb2" }));
  const leaf1 = lam("leafA", () => ({ color: "#4c8a52" }));
  const leaf2 = lam("leafB", () => ({ color: "#68a256" }));
  const trunk = lam("trunk", () => ({ color: "#7b5638" }));
  const cream = lam("houseCream", () => ({ map: stoneHD("houseCream", ["#efe2c6", "#e4d5b6", "#f4e8cf"], "#c8b99b"), color: "#fff6e8" }));
  const rose = lam("houseRose", () => ({ map: brick(), color: "#f0b9a8" }));
  const ochre = lam("houseOchre", () => ({ color: "#e8b967" }));
  const slate = lam("roofSlate", () => ({ map: roofHD("#5b6a84"), color: "#e0e6f0" }));
  const terracotta = lam("roofTerra", () => ({ map: roofHD("#b35a3c"), color: "#f3cfb8" }));
  const win = lam("window", () => ({ color: "#3d5a75" }));
  const flagRed = lam("flagRed", () => ({ color: "#d94d45" }));
  const flagYel = lam("flagYel", () => ({ color: "#f2c34b" }));
  const flagBlue = lam("flagBlue", () => ({ color: "#4b8ec4" }));
  const flags = [flagRed, flagYel, flagBlue];
  const stonePath = lam("shoreStone", () => ({ map: rep(stoneHD("shorePath"), 2, 2), color: "#e8deca" }));

  // near grassy bank (z 2.5..122) and lake surface (z 2.5..-217)
  const gg = new THREE.PlaneGeometry(160, 120); gg.rotateX(-Math.PI / 2);
  b.add(gg, grass, new THREE.Matrix4().makeTranslation(0, 0, 62.5));
  const w1 = new THREE.PlaneGeometry(300, 80); w1.rotateX(-Math.PI / 2);
  b.add(w1, waterMat, new THREE.Matrix4().makeTranslation(0, -0.22, -37.5));
  const w2 = new THREE.PlaneGeometry(360, 160); w2.rotateX(-Math.PI / 2);
  b.add(w2, farWater, new THREE.Matrix4().makeTranslation(0, -0.21, -158));
  // shoreline pebbles strip
  b.add(boxGeo(V(-80, -0.04, 2.3), V(80, 0.02, 3.3), 3), stonePath);

  // wooden dock: 20 planks, support posts, two mooring cleats
  for (let i = 0; i < 20; i++) {
    const z = 2.7 - i * 0.58;
    b.add(boxGeo(V(-2.6, 0.04, z - 0.54), V(2.6, 0.12, z), 2.6), deck);
  }
  for (const x of [-2.35, 2.35]) for (const z of [2.5, -2.0, -6.5, -8.6]) {
    b.add(new THREE.CylinderGeometry(0.11, 0.12, 1.1, 8).translate(0, 0.55, 0), post, new THREE.Matrix4().makeTranslation(x, -0.5, z));
  }
  b.add(boxGeo(V(-2.62, 0.01, -8.9), V(2.62, 0.16, -8.65), 2), post);
  for (const x of [-2.4, 2.4]) b.add(boxGeo(V(x - 0.16, 0.12, 2.0), V(x + 0.16, 0.24, 2.35), 0.4), post);

  // festive bunting poles + triangular flags (competition atmosphere, no text)
  for (const x of [-4.6, 4.6]) {
    b.add(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 8).translate(0, 2.2, 0), post, new THREE.Matrix4().makeTranslation(x, -0.22, -1.5));
  }
  const flagN = 12;
  for (let i = 0; i < flagN; i++) {
    const u = i / flagN, u2 = (i + 1) / flagN;
    const x0 = -4.6 + 9.2 * u, x1 = -4.6 + 9.2 * u2;
    const sag = (x: number) => 4.05 - 0.75 * (1 - ((x / 4.6) ** 2));
    const y0 = sag(x0), y1 = sag(x1);
    b.add(quad(V(x0, y0 - 0.03, -1.5), V(x1, y1 - 0.03, -1.5), V(x1, y1 + 0.03, -1.5), V(x0, y0 + 0.03, -1.5), 1, 1), rope);
    b.add(tri(V(x0, y0, -1.5), V(x1, y1, -1.5), V((x0 + x1) / 2, (y0 + y1) / 2 - 0.62, -1.5)), flags[i % 3]);
    b.add(tri(V(x0, y0, -1.48), V((x0 + x1) / 2, (y0 + y1) / 2 - 0.62, -1.48), V(x1, y1, -1.48)), flags[i % 3]);
  }

  // far shore: green hill band + treeline + small colourful town houses
  b.add(boxGeo(V(-140, -0.3, -54), V(140, 0.35, -44), 10), grass);
  for (let i = 0; i < 34; i++) {
    const x = -68 + i * 4.1 + (r() - 0.5) * 1.8;
    const z = -46 - r() * 14;
    const h = 3.6 + r() * 3.8;
    b.add(new THREE.CylinderGeometry(0.18, 0.24, h * 0.42, 7).translate(0, h * 0.21, 0), trunk, new THREE.Matrix4().makeTranslation(x, 0.2, z));
    b.add(new THREE.ConeGeometry(h * 0.30, h * 0.78, 9).translate(0, h * 0.62, 0), i % 2 ? leaf1 : leaf2, new THREE.Matrix4().makeTranslation(x, 0.2, z));
  }
  const house = (x: number, z: number, w: number, h: number, wall: THREE.Material, roof: THREE.Material) => {
    b.add(boxGeo(V(x, 0.2, z - 3.2), V(x + w, 0.2 + h, z), 3.2), wall);
    // pitched roof as two wide quads
    const peak = 0.2 + h + w * 0.28;
    b.add(tri(V(x - 0.15, 0.2 + h, z + 0.15), V(x + w + 0.15, 0.2 + h, z + 0.15), V(x + w / 2, peak, z - 1.6)), roof);
    b.add(tri(V(x + w + 0.15, 0.2 + h, z - 3.35), V(x - 0.15, 0.2 + h, z - 3.35), V(x + w / 2, peak, z - 1.6)), roof);
    // windows + door on the lake-facing wall
    for (const dx of [w * 0.22, w * 0.7]) {
      b.add(quad(V(x + dx - 0.36, 0.2 + h * 0.46, z + 0.01), V(x + dx + 0.36, 0.2 + h * 0.46, z + 0.01),
        V(x + dx + 0.36, 0.2 + h * 0.46 + 0.72, z + 0.01), V(x + dx - 0.36, 0.2 + h * 0.46 + 0.72, z + 0.01), 1, 1), win);
    }
    b.add(quad(V(x + w * 0.44, 0.2, z + 0.02), V(x + w * 0.56, 0.2, z + 0.02),
      V(x + w * 0.56, 0.2 + h * 0.38, z + 0.02), V(x + w * 0.44, 0.2 + h * 0.38, z + 0.02), 1, 1), post);
  };
  const homes: [number, number, number, number, THREE.Material, THREE.Material][] = [
    [-26, -56, 5.4, 4.4, cream, terracotta], [-17.5, -59, 4.8, 5.2, rose, slate],
    [-9.5, -55, 5.8, 4.2, ochre, terracotta], [4.5, -57, 5.2, 4.8, cream, slate],
    [13.5, -55, 6.0, 4.0, rose, terracotta], [23, -59, 5.0, 5.0, ochre, slate],
  ];
  for (const h of homes) house(...h);

  // a few rocks and reed clumps near the shore, well off the hero sight lines
  for (const [x, z] of [[-10, 2.1], [-7, 2.4], [8.5, 2.2], [12, 2.6], [-14, 2.7]] as const) {
    b.add(new THREE.DodecahedronGeometry(0.45 + r() * 0.35, 0), stonePath, new THREE.Matrix4().makeTranslation(x, 0.05, z));
    for (let k = 0; k < 5; k++) {
      b.add(new THREE.CylinderGeometry(0.02, 0.035, 0.7 + r() * 0.5, 5), leaf2,
        new THREE.Matrix4().makeTranslation(x + (r() - 0.5) * 0.8, 0.35, z + (r() - 0.5) * 0.4));
    }
  }
  // small trophy table on the bank right, clear of all camera rays
  b.add(boxGeo(V(5.2, 0, 4.0), V(7.2, 0.78, 5.1), 2), deck);
  for (const [x, z] of [[5.35, 4.15], [7.05, 4.15], [5.35, 4.95], [7.05, 4.95]] as const)
    b.add(boxGeo(V(x, 0, z), V(x + 0.12, 0.78, z + 0.12), 0.2), post);
  b.build(root);
};
