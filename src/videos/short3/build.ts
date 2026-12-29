// "The Pigeon Mayor" (#3): a cobbled town square with a columned town hall (pigeon medallion in the pediment),
// pigeon podium + mics, bunting, ballot table, lamp posts, topiary trees and flanking houses. One static Batch.
// Reuses the engine primitives from ../concrete/build.ts and textures from ../concrete/paint.ts.
import * as THREE from "three";
import { Batch, quad, tri, boxGeo, lam, V } from "../concrete/build";
import { rng, ctex, rep, grassHD, cobbleHD, stoneHD, roofHD, facadeHD, planksHD } from "../concrete/paint";

/** simple pigeon silhouette (head right, facing right) used by the seal, plaza medallion and certificate */
const drawBird = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number, col: string) => {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.fillStyle = col;
  g.beginPath(); g.ellipse(-8, 14, 46, 30, -0.18, 0, 6.3); g.fill();                              // body
  g.beginPath(); g.moveTo(-44, 4); g.lineTo(-88, 30); g.lineTo(-36, 36); g.closePath(); g.fill();  // tail
  g.beginPath(); g.arc(28, -24, 20, 0, 6.3); g.fill();                                            // head
  g.beginPath(); g.ellipse(24, 0, 16, 22, 0.2, 0, 6.3); g.fill();                                 // neck
  g.beginPath(); g.moveTo(44, -30); g.lineTo(78, -21); g.lineTo(44, -13); g.closePath(); g.fill(); // beak
  g.fillRect(-8, 40, 5, 18); g.fillRect(10, 40, 5, 18);                                            // legs
  g.restore();
};
const drawSeal = (g: CanvasRenderingContext2D) => {
  const ring = (r: number, col: string) => { g.fillStyle = col; g.beginPath(); g.arc(256, 256, r, 0, 6.3); g.fill(); };
  ring(252, "#c9921f"); ring(244, "#f2c34b"); ring(226, "#c9921f"); ring(214, "#22344e");
  g.strokeStyle = "#f2c34b"; g.lineWidth = 8; g.beginPath(); g.arc(256, 256, 186, 0, 6.3); g.stroke();
  drawBird(g, 250, 268, 1.85, "#fbf4e0");
  g.fillStyle = "#f2c34b";
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.beginPath(); g.arc(256 + 204 * Math.cos(a), 256 + 204 * Math.sin(a), 7, 0, 6.3); g.fill(); }
};
const drawPlazaSeal = (g: CanvasRenderingContext2D) => {
  const ring = (r: number, col: string) => { g.fillStyle = col; g.beginPath(); g.arc(256, 256, r, 0, 6.3); g.fill(); };
  ring(252, "#6f665a"); ring(240, "#e0b24a"); ring(220, "#c4b6a0"); ring(206, "#8f8474"); ring(196, "#d3c7b2");
  g.strokeStyle = "#b08a3c"; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 150, 0, 6.3); g.stroke();
  drawBird(g, 252, 268, 1.45, "#5a5348");
};

const roofSlab = (b: Batch, mat: THREE.Material, x0: number, x1: number, z0: number, z1: number, y: number, rise: number) => {
  // gable: front triangle + two slopes
  b.add(tri(V(x0 - 0.35, y, z1 + 0.05), V(x1 + 0.35, y, z1 + 0.05), V((x0 + x1) / 2, y + rise, z1 + 0.05)), mat);
  const mx = (x0 + x1) / 2, yt = y + rise, zt = (z0 + z1) / 2;
  b.add(tri(V(x0 - 0.35, y, z0), V(x0 - 0.35, y, z1), V(mx, yt, zt)), mat);
  b.add(tri(V(x1 + 0.35, y, z1), V(x1 + 0.35, y, z0), V(mx, yt, zt)), mat);
  b.add(tri(V(x0 - 0.35, y, z0), V(mx, yt, zt), V(x1 + 0.35, y, z0)), mat);
};

export const buildTown = (root: THREE.Object3D) => {
  const b = new Batch();
  const r = rng(7731);
  const cobble = lam("t3_cobble", () => ({ map: rep(cobbleHD(), 6.5, 5.5), color: "#efe6d8" }));
  const grass = lam("t3_grass", () => ({ map: rep(grassHD(), 26, 26), color: "#e6f0dc" }));
  const stoneWall = lam("t3_stoneWall", () => ({ map: rep(stoneHD("t3Wall", ["#efe3c9", "#e6d9bd", "#f5ead4", "#e0d2b6"], "#b9a98c"), 5, 3), color: "#fff6e8" }));
  const stoneTrim = lam("t3_trim", () => ({ color: "#f6ecd8" }));
  const stoneDark = lam("t3_trimD", () => ({ color: "#d8c8ae" }));
  const roofBlue = lam("t3_roofT", () => ({ map: roofHD("#5b6a84"), color: "#dfe6f2" }));
  const planks = lam("t3_planks", () => ({ map: planksHD(), color: "#f0d9b5" }));
  const woodDark = lam("t3_woodD", () => ({ color: "#7c5b3e" }));
  const gold = lam("t3_gold", () => ({ color: "#f2c34b" }));
  const flagRed = lam("t3_flagR", () => ({ color: "#d94d45" }));
  const flagYel = lam("t3_flagY", () => ({ color: "#f2c34b" }));
  const flagBlue = lam("t3_flagB", () => ({ color: "#4b8ec4" }));
  const flags = [flagRed, flagYel, flagBlue];
  const leaf1 = lam("t3_leafA", () => ({ color: "#4c8a52" }));
  const leaf2 = lam("t3_leafB", () => ({ color: "#68a256" }));
  const trunk = lam("t3_trunk", () => ({ color: "#7b5638" }));
  const iron = lam("t3_iron", () => ({ color: "#2f3440" }));
  const lampGlow = lam("t3_lamp", () => ({ color: "#ffe9a8" }));
  const boxBlue = lam("t3_ballot", () => ({ color: "#2f5fa8" }));
  const paper = lam("t3_paper", () => ({ color: "#fbf6e8" }));
  const rope = lam("t3_rope", () => ({ color: "#d8ccb2" }));
  const flowerR = lam("t3_flowerR", () => ({ color: "#e65367" }));
  const flowerY = lam("t3_flowerY", () => ({ color: "#ffd84a" }));

  // -------- ground: cobbled plaza over grass --------
  const cg = new THREE.PlaneGeometry(56, 48); cg.rotateX(-Math.PI / 2);
  b.add(cg, cobble, new THREE.Matrix4().makeTranslation(0, 0, -1));
  const gg = new THREE.PlaneGeometry(300, 300); gg.rotateX(-Math.PI / 2);
  b.add(gg, grass, new THREE.Matrix4().makeTranslation(0, -0.05, 0));
  const plazaSeal = lam("t3_plazaSeal", () => ({ map: ctex("t3PlazaSeal", 512, 512, drawPlazaSeal) }));
  const ps = new THREE.CircleGeometry(1.75, 48); ps.rotateX(-Math.PI / 2);
  b.add(ps, plazaSeal, new THREE.Matrix4().makeTranslation(0, 0.012, 3.3));

  // -------- town hall (front z = -15.4, portico columns at z = -13.95) --------
  b.add(boxGeo(V(-7.4, 0, -19), V(7.4, 6.4, -15.4), 3.2), stoneWall);
  const fac = lam("t3_facade", () => ({ map: facadeHD("t3Hall", 14, 6.4, { wall: "#efe3c9", shutter: "#3e6a8a", door: true }) }));
  b.add(quad(V(-7, 0, -15.38), V(7, 0, -15.38), V(7, 6.4, -15.38), V(-7, 6.4, -15.38), 1, 1, 0, 0), fac);
  b.add(boxGeo(V(-8.2, 0, -14.5), V(8.2, 0.16, -13.0), 2.0), stoneTrim);
  b.add(boxGeo(V(-8.0, 0.16, -14.5), V(8.0, 0.32, -13.6), 2.0), stoneTrim);
  for (const x of [-5.6, -1.9, 1.9, 5.6]) {
    b.add(new THREE.CylinderGeometry(0.34, 0.4, 6.2, 16).translate(0, 3.42, 0), stoneTrim, new THREE.Matrix4().makeTranslation(x, 0, -13.95));
    b.add(boxGeo(V(x - 0.52, 0.32, -14.4), V(x + 0.52, 0.62, -13.5), 0), stoneDark);
    b.add(boxGeo(V(x - 0.52, 6.22, -14.4), V(x + 0.52, 6.52, -13.5), 0), stoneTrim);
  }
  b.add(boxGeo(V(-7.2, 6.52, -15.4), V(7.2, 7.25, -13.45), 2.4), stoneTrim);
  b.add(boxGeo(V(-7.35, 7.1, -15.4), V(7.35, 7.4, -13.3), 2.4), stoneDark);
  b.add(tri(V(-7.4, 7.4, -13.35), V(7.4, 7.4, -13.35), V(0, 9.9, -13.35)), stoneTrim);
  b.add(tri(V(-7.5, 7.4, -15.4), V(0, 9.9, -13.35), V(0, 9.9, -15.4)), roofBlue);
  b.add(tri(V(0, 9.9, -15.4), V(0, 9.9, -13.35), V(7.5, 7.4, -15.4)), roofBlue);
  // pigeon medallion in the pediment
  const sealMat = lam("t3_seal", () => ({ map: ctex("t3Seal", 512, 512, drawSeal) }));
  const sealGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.2, 40); sealGeo.rotateX(Math.PI / 2);
  b.add(sealGeo, sealMat, new THREE.Matrix4().makeTranslation(0, 8.2, -13.2));

  // flanking houses
  const sideHouse = (x0: number, x1: number, key: string, hm: number, wall: string, shutter: string) => {
    b.add(boxGeo(V(x0, 0, -20), V(x1, hm, -13.2), 3.2), stoneWall);
    const fm = lam("t3_fac_" + key, () => ({ map: facadeHD("t3" + key, x1 - x0, hm, { wall, shutter }) }));
    b.add(quad(V(x0, 0, -13.18), V(x1, 0, -13.18), V(x1, hm, -13.18), V(x0, hm, -13.18), 1, 1, 0, 0), fm);
    roofSlab(b, roofBlue, x0, x1, -20, -13.15, hm, 2.2);
  };
  sideHouse(-20.5, -11.6, "SideL", 5.6, "#e9d2b4", "#3f7a5a");
  sideHouse(11.6, 20.5, "SideR", 5.3, "#f0dcc4", "#9c4b46");

  // -------- podium (top y = 0.68) with mics --------
  b.add(boxGeo(V(-0.62, 0, -0.34), V(0.62, 0.62, 0.34), 1.2), planks);
  b.add(boxGeo(V(-0.72, 0.62, -0.42), V(0.72, 0.68, 0.42), 1.0), woodDark);
  b.add(boxGeo(V(-0.32, 0.18, 0.34), V(0.32, 0.56, 0.38), 0), boxBlue);
  b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 24).rotateX(Math.PI / 2).translate(0, 0.37, 0.4), sealMat);
  for (const x of [-0.24, 0, 0.24]) {
    b.add(new THREE.CylinderGeometry(0.018, 0.022, 0.5, 8).translate(0, 0.25, 0), iron, new THREE.Matrix4().makeTranslation(x, 0.68, 0.30));
    b.add(new THREE.SphereGeometry(0.06, 10, 8), iron, new THREE.Matrix4().makeTranslation(x, 1.2, 0.30));
  }

  // -------- bunting: front string between two poles + two diagonal strings to the portico --------
  for (const x of [-7.6, 7.6]) {
    b.add(new THREE.CylinderGeometry(0.09, 0.12, 6.4, 8).translate(0, 3.2, 0), woodDark, new THREE.Matrix4().makeTranslation(x, 0, -8.6));
    b.add(new THREE.SphereGeometry(0.16, 9, 8), gold, new THREE.Matrix4().makeTranslation(x, 6.5, -8.6));
  }
  const flagN = 14;
  for (let i = 0; i < flagN; i++) {
    const u = i / flagN, u2 = (i + 1) / flagN;
    const x0 = -7.6 + 15.2 * u, x1 = -7.6 + 15.2 * u2;
    const sag = (x: number) => 5.95 - 0.7 * (1 - (x / 7.6) ** 2);
    const y0 = sag(x0), y1 = sag(x1);
    b.add(quad(V(x0, y0 - 0.03, -8.6), V(x1, y1 - 0.03, -8.6), V(x1, y1 + 0.03, -8.6), V(x0, y0 + 0.03, -8.6), 1, 1), rope);
    b.add(tri(V(x0, y0, -8.6), V(x1, y1, -8.6), V((x0 + x1) / 2, (y0 + y1) / 2 - 0.55, -8.6)), flags[i % 3]);
    b.add(tri(V(x0, y0, -8.58), V((x0 + x1) / 2, (y0 + y1) / 2 - 0.55, -8.58), V(x1, y1, -8.58)), flags[i % 3]);
  }
  for (const side of [-1, 1]) {
    const A = V(side * 7.6, 6.3, -8.6), B = V(side * 5.6, 6.7, -13.8);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n, um = (u0 + u1) / 2;
      const p0 = A.clone().lerp(B, u0), p1 = A.clone().lerp(B, u1), pm = A.clone().lerp(B, um);
      p0.y -= 0.25 * Math.sin(Math.PI * u0); p1.y -= 0.25 * Math.sin(Math.PI * u1); pm.y -= 0.25 * Math.sin(Math.PI * um) + 0.4;
      b.add(tri(p0, p1, pm), flags[i % 3]);
      b.add(tri(p0.clone().setZ(p0.z + 0.02), pm.clone().setZ(pm.z + 0.02), p1.clone().setZ(p1.z + 0.02)), flags[i % 3]);
    }
  }

  // -------- trees, lamp posts, ballot table, planters --------
  const tree = (x: number, z: number, h: number, big: number) => {
    b.add(new THREE.CylinderGeometry(0.2, 0.28, h, 7).translate(0, h / 2, 0), trunk, new THREE.Matrix4().makeTranslation(x, 0, z));
    b.add(new THREE.SphereGeometry(big, 14, 10), leaf1, new THREE.Matrix4().makeTranslation(x, h + big * 0.55, z));
    b.add(new THREE.SphereGeometry(big * 0.72, 12, 9), leaf2, new THREE.Matrix4().makeTranslation(x - big * 0.55, h + big * 0.25, z + 0.3));
    b.add(new THREE.SphereGeometry(big * 0.62, 12, 9), leaf2, new THREE.Matrix4().makeTranslation(x + big * 0.6, h + big * 0.35, z - 0.2));
  };
  tree(-10.2, -5.0, 2.3, 1.5); tree(10.2, -5.0, 2.5, 1.6);
  tree(-10.8, 1.4, 2.1, 1.35); tree(10.8, 1.4, 2.2, 1.4);
  tree(-10.4, -10.8, 2.6, 1.7); tree(10.4, -10.8, 2.4, 1.55);
  for (const x of [-5.8, 5.8]) {
    b.add(new THREE.CylinderGeometry(0.16, 0.24, 0.34, 8).translate(0, 0.17, 0), iron, new THREE.Matrix4().makeTranslation(x, 0, 1.4));
    b.add(new THREE.CylinderGeometry(0.07, 0.11, 3.6, 8).translate(0, 1.8, 0), iron, new THREE.Matrix4().makeTranslation(x, 0, 1.4));
    b.add(new THREE.SphereGeometry(0.26, 12, 10), lampGlow, new THREE.Matrix4().makeTranslation(x, 3.78, 1.4));
    b.add(new THREE.ConeGeometry(0.3, 0.26, 10).translate(0, 4.12, 0), iron, new THREE.Matrix4().makeTranslation(x, 0, 1.4));
  }
  // ballot table + ballot box
  b.add(boxGeo(V(-5.9, 0.7, -2.9), V(-4.1, 0.82, -1.9), 1.6), planks);
  for (const [x, z] of [[-5.8, -2.8], [-4.2, -2.8], [-5.8, -2.0], [-4.2, -2.0]] as const)
    b.add(boxGeo(V(x, 0, z), V(x + 0.1, 0.7, z + 0.1), 0.4), woodDark);
  b.add(boxGeo(V(-5.55, 0.82, -2.75), V(-4.45, 1.36, -2.05), 0.6), boxBlue);
  b.add(boxGeo(V(-5.38, 0.94, -2.04), V(-4.62, 1.24, -2.02), 0), paper);
  b.add(boxGeo(V(-5.2, 1.36, -2.55), V(-4.8, 1.39, -2.32), 0), paper);
  // planters flanking the steps
  for (const x of [-3.4, 3.4]) {
    b.add(boxGeo(V(x - 0.6, 0, -13.2), V(x + 0.6, 0.5, -12.4), 0.6), woodDark);
    b.add(new THREE.SphereGeometry(0.44, 10, 8), leaf2, new THREE.Matrix4().makeTranslation(x, 0.72, -12.8));
    for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.1, 8, 6), k % 2 ? flowerR : flowerY,
      new THREE.Matrix4().makeTranslation(x - 0.36 + (k % 3) * 0.34, 0.98 + (k % 2) * 0.1, -12.8 + ((k * 7) % 3 - 1) * 0.22));
  }
  // far treeline behind the town
  for (let i = 0; i < 26; i++) {
    const x = -62 + i * 4.9 + (r() - 0.5) * 2.2, z = -36 - r() * 14, h = 4.4 + r() * 3.4;
    b.add(new THREE.CylinderGeometry(0.2, 0.28, h * 0.42, 7).translate(0, h * 0.21, 0), trunk, new THREE.Matrix4().makeTranslation(x, 0, z));
    b.add(new THREE.ConeGeometry(h * 0.32, h * 0.8, 9).translate(0, h * 0.62, 0), i % 2 ? leaf1 : leaf2, new THREE.Matrix4().makeTranslation(x, 0, z));
  }
  b.build(root);
};
