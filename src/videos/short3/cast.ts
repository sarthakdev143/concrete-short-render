// "The Pigeon Mayor" (#3): per-shot staging — the mayor pigeon, Greg, the townsfolk crowd, flying bread,
// and the new ink cards from toon3.ts. Cards are placed in world space; fx cards billboard to the camera.
import * as THREE from "three";
import { Pen, Expr, townsfolk, bodyFront, fxShadow, fxContact, fxStars, fxBurst, fxConfetti } from "../concrete/toon";
import { FxPlace, CamInfo, Stage } from "../concrete/cast";
import { FPS, SHOTS, W, clamp01, smooth, easeOut, tiltAt, cooAt, planAt, sigAt, lawAt, tallyGregAt, tallyPigeonAt, certStampAt } from "./story";
import { pigeon, GREG, fxPoster, fxRibbonX, fxPlan, fxZero, fxPlacard, fxBubble, fxCoo, fxHearts, fxWeep, fxBread, fxCrumbs,
  fxTally, fxLawDoc, fxBanner, fxRat, fxCertificate, fxMicX, fxOffice } from "./toon3";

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
/** 0 before t0, overshooting pop up to ~1.35, settles at 1 */
const pop = (t: number, t0: number, d = 0.22) => { const u = clamp01((t - t0) / d); return u <= 0 ? 0 : 1 + 0.35 * Math.sin(Math.PI * u) * (1 - u); };
const easeOutBack = (u: number) => { const x = clamp01(u), c = 1.70158; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const P3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s0 = SHOTS[id - 1].a / FPS; // shot start, seconds

  const fx = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, extra: Partial<FxPlace> = {}) =>
    out.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...extra });
  const blob = (x: number, y: number, z: number, sc = 1) => {
    const col = "#4a4658";
    out.fx.push({ key: `blob|contact|${col}`, cw: 128, ch: 128, draw: (p) => fxContact(p, col), x, y: y + 0.02, z, w: 0.55 * sc, h: 0.42 * sc, flat: true, rot: 0 });
    out.fx.push({ key: "blob|shadow|#3d3a4a", cw: 128, ch: 256, draw: (p) => fxShadow(p, "#3d3a4a"), x, y: y + 0.018, z, w: 0.72 * sc, h: 2.2 * sc, flat: true, rot: 0 });
  };
  /** the mayor pigeon (600 x 1000 card, feet on `y`) */
  const mayorAt = (o: { x?: number; y?: number; z?: number; scale?: number; tilt?: number; coo?: number; happy?: boolean; sash?: boolean;
    pose?: "stand" | "run" | "catch"; bob?: number; seed?: number } = {}) => {
    const { x = 0, y = 0.68, z = 0, scale = 0.95, tilt = 0, coo = 0, happy = false, sash = false, pose = "stand", bob = 0, seed = 5 } = o;
    const lid = lidAt(t, seed);
    const dd = cam.pos.distanceTo(P3(x, y + 1.2, z));
    const [w, h, k] = tier(dd);
    out.places.push({
      key: `mayor|${pose}|${q(tilt, 12)}|${q(coo, 10)}|${q(lid, 4)}|${happy ? 1 : 0}|${sash ? 1 : 0}|${seed}`,
      x, y: y + bob, z, scale, geo: "body", size: [w, h, k],
      draw: (p) => pigeon(p, { pose, tilt, coo, lid, happy, sash, seed }),
    });
    blob(x, y, z, scale);
  };
  /** a bodyFront character card standing at (x, y, z) */
  const person = (key: string, o: ReturnType<typeof townsfolk>, x: number, y: number, z: number, e: Expr,
    opts: Parameters<typeof bodyFront>[2] = {}, scale = 1, seed = 1) => {
    const dd = cam.pos.distanceTo(P3(x, y + 1.2, z));
    const [w, h, k] = tier(dd);
    const lid = lidAt(t, Math.round(x * 13 + z * 7 + 40 + seed));
    out.places.push({
      key: `${key}|${e}|${q(lid, 4)}|${q(opts.tilt ?? 0, 10)}|${q(opts.headTilt ?? 0, 10)}|${q(opts.lift ?? 60, 10)}|${q(opts.wave ?? 0, 10)}|${q(opts.phase ?? 0, 12)}|${opts.mode ?? "stand"}`,
      x, y, z, scale, size: [w, h, k],
      draw: (p) => bodyFront(p, o, { mode: "stand", expr: e, blink: lid, ...opts }),
    });
    if (z <= 3.5) blob(x, y, z, scale);
  };
  const cheer = (lift: number, wave = 0) => ({ lift, wave, mode: "stand" as const });

  // ============================================================ SHOT 1: "In this town, the mayor is a pigeon."
  if (id === 1) {
    const rev = t >= 1.075 - 0.02;
    mayorAt({ happy: rev, tilt: rev ? 16 : 0, coo: rev ? 0.6 : 0 });
    person("fanA", townsfolk(2), -1.55, 0, 0.9, "laugh", { lift: 110, wave: 0.5, phase: t * 0.8 }, 1, 11);
    person("fanB", townsfolk(4), 1.95, 0, 1.15, "grin", { lift: 100, phase: t * 0.7 + 0.3 }, 1, 12);
    person("bgA", townsfolk(0), -1.32, 0, -1.3, "grin", { lift: 95, phase: t * 0.6 + 0.5 }, 1, 5);
    person("bgB", townsfolk(1), 1.05, 0, -1.7, "laugh", { lift: 105, wave: 0.5, phase: t * 0.7 }, 1, 6);
  }

  // ============================================================ SHOT 2: "No speeches. No ribbon cuttings."
  if (id === 2) {
    mayorAt({ tilt: t >= W.no1 + 0.02 ? -6 : 0 });
    const micIn = pop(t, W.speeches - 0.06, 0.2), micOut = 1 - clamp01((t - (W.ribbon - 0.3)) / 0.16);
    if (micIn > 0 && micOut > 0) {
      const k = micIn * micOut;
      fx(`micX|${q(micIn, 20)}|${q(micOut, 20)}`, 520, 460, fxMicX, 0.72, 1.5, 0.5, 0.86 * k, 0.761 * k);
    }
    const rib = pop(t, W.ribbon - 0.05, 0.22);
    if (rib > 0) fx(`ribX|${q(rib, 20)}`, 520, 420, fxRibbonX, 0.64, 1.42, 0.5, 0.96 * rib, 0.775 * rib);
  }

  // ============================================================ SHOT 3: "He just tilts his head, and the crowd loses its mind."
  if (id === 3) {
    const tl = tiltAt(t), mind = t >= W.mind - 0.06;
    mayorAt({ tilt: 26 * tl, happy: mind, coo: 0.25 * tl });
    if (t >= W.mind - 0.12) {
      const tt = (t - (W.mind - 0.12)) * 0.85;
      fx(`hearts|${q(tt, 16)}`, 500, 620, (p) => fxHearts(p, tt), 0.1, 2.02, -0.3, 1.1, 1.36, { soft: true });
    }
  }

  // ============================================================ SHOT 4: "Every year someone runs against him."
  if (id === 4) {
    mayorAt({ tilt: -6 });
    const pp = pop(t, W.someone - 0.06, 0.24);
    if (pp > 0) fx(`poster|${q(pp, 20)}`, 600, 800, fxPoster, -1.34, 1.36, 0.6, 0.72 * pp, 0.96 * pp, { rot: -0.04 });
    const u = smooth((t - W.someone - 0.02) / 0.7), arrived = u >= 0.999;
    const gx = 1.9 - 1.18 * u, gz = 1.0;
    person("greg", GREG, gx, 0, gz, arrived ? "grin" : "neutral", {
      mode: arrived ? "stand" : "stroll", phase: t * 2.6, lift: arrived ? (t >= W.against ? 116 : 92) : 78, tilt: arrived ? -4 : 2,
    }, 1, 3);
    person("c1", townsfolk(3), -1.7, 0, -2.0, "grin", { lift: 95, phase: t * 0.9 }, 1, 31);
    person("c2", townsfolk(5), 2.0, 0, -1.6, "laugh", { lift: 105, wave: 0.4, phase: t * 0.8 + 0.4 }, 1, 32);
  }

  // ============================================================ SHOT 5: "This year it's Greg: a ten-point plan, a perfect haircut,"
  if (id === 5) {
    mayorAt({ tilt: 8 });
    person("greg", GREG, -0.3, 0, 0.4, "grin", { lift: 80, tilt: 2, phase: t * 1.2 }, 1, 3);
    const op = planAt(t);
    if (op > 0) fx(`plan|${q(op, 25)}`, 620, 860, (p) => fxPlan(p, op), 0.05, 2.42, 0.35, 0.96, 1.33);
    if (t >= W.perfect - 0.06) {
      const tt = (t - (W.perfect - 0.06)) * 1.6;
      fx(`spark|${q(tt, 14)}`, 420, 210, (p) => fxStars(p, tt), -0.28, 1.74, 0.55, 0.62, 0.31, { soft: true });
    }
  }

  // ============================================================ SHOT 6: "and zero chance."
  if (id === 6) {
    mayorAt({ x: 0.14, tilt: 5 });
    person("greg", GREG, -0.58, 0, 0.45, t >= W.zero - 0.05 ? "shock" : "grin", { lift: 84, tilt: 0, phase: t * 1.2 }, 1, 3);
    const zp = pop(t, W.zero - 0.06, 0.24);
    if (zp > 0) fx(`zero|${q(zp, 20)}`, 520, 460, fxZero, -0.42, 2.4, 0.55, 0.8 * zp, 0.708 * zp, { rot: -0.08 });
  }

  // ============================================================ SHOT 7: "Greg promised lower taxes and free parking."
  if (id === 7) {
    mayorAt({ tilt: -4 });
    person("greg", GREG, 0.0, 0, 0.72, "grin", { lift: 96 + 12 * Math.sin(t * 6), phase: t * 1.5 }, 1, 3);
    person("c1", townsfolk(2), -1.12, 0, 0.25, "laugh", { lift: 124, wave: 0.55, phase: t * 1.1 }, 1, 41);
    person("c2", townsfolk(1), 1.12, 0, 0.25, "grin", { lift: 118, wave: 0.45, phase: t * 1.0 + 0.5 }, 1, 42);
    const pa = pop(t, W.lower - 0.06, 0.22);
    if (pa > 0) fx(`plac0|${q(pa, 20)}`, 460, 430, (p) => fxPlacard(p, 0), -0.68, 2.26, 0.5, 0.88 * pa, 0.823 * pa, { rot: 0.08 });
    const pb = pop(t, W.free - 0.06, 0.22);
    if (pb > 0) fx(`plac1|${q(pb, 20)}`, 460, 430, (p) => fxPlacard(p, 1), 0.72, 2.26, 0.5, 0.88 * pb, 0.823 * pb, { rot: -0.07 });
  }

  // ============================================================ SHOT 8: "The mayor promised nothing."
  if (id === 8) {
    mayorAt({ tilt: 0 });
    const bp = pop(t, W.promised2 + 0.02, 0.24);
    if (bp > 0) fx(`bubble|${q(bp, 20)}`, 520, 390, fxBubble, 0.5, 2.06, 0.1, 1.28 * bp, 0.96 * bp, { rot: 0.03 });
  }

  // ============================================================ SHOT 9: "He cooed once, and nine hundred people cried."
  if (id === 9) {
    const cutAt = W.nine1 - 0.05;
    if (t < cutAt) {
      const coo = cooAt(t);
      mayorAt({ coo, tilt: 6, happy: coo > 0.5 });
      if (t >= W.cooed - 0.06 && coo > 0.05) {
        const tt = (t - (W.cooed - 0.06)) * 1.5;
        // fxCoo sound arcs radiate from the beak (design origin x=30, y=210 on a 520 x 420 canvas)
        const w = 1.12, h = (w * 420) / 520;
        fx(`coo|${q(tt, 18)}`, 520, 420, (p) => fxCoo(p, tt), 0.31 + (0.5 - 30 / 520) * w, 1.726, 0.08, w, h, { soft: true });
      }
    } else {
      // cut to the crowd: the whole town is sobbing
      const wept = t >= W.cried - 0.08;
      const rows: [number, number, number, Expr][] = [
        [-0.82, -0.3, 0, wept ? "pained" : "relief_open"],
        [0.0, -0.4, 1, wept ? "relief_open" : "nervous"],
        [0.84, -0.3, 2, wept ? "pained" : "relief_open"],
        [-1.2, -1.3, 3, wept ? "relief_open" : "nervous"],
        [0.6, -1.3, 4, wept ? "pained" : "relief_open"],
      ];
      rows.forEach(([x, z, v, e], i) => {
        const bobL = 110 + 18 * Math.sin(t * 5 + i * 1.1);
        person("crier" + i, townsfolk(v + 1), x, 0, z, e, { lift: wept ? 150 + 10 * Math.sin(t * 9 + i) : 80, tilt: 3 * Math.sin(t * 3 + i), phase: t * 0.5 }, 1, 50 + i);
        if (wept && i < 4) {
          const tt = (t - (W.cried - 0.1)) * 1.2 + i * 0.19;
          fx(`weep${i}|${q(tt, 14)}`, 520, 560, (p) => fxWeep(p, tt), x + (i % 2 ? 0.12 : -0.08), 1.72, z + 0.06, 0.9, 0.97, { soft: true });
        }
        void bobL;
      });
    }
  }

  // ============================================================ SHOT 10: "He isn't running for office."
  if (id === 10) {
    const bob = 0.05 * Math.abs(Math.sin(t * 12));
    mayorAt({ pose: "run", bob, tilt: 0 });
    const op = pop(t, s0 + 0.06, 0.3);
    if (op > 0) fx(`office|${q(op, 20)}`, 440, 580, fxOffice, 0.7, 0.58, 0.2, 0.72 * op, 0.949 * op);
    person("c1", townsfolk(3), -1.35, 0, -1.6, "neutral", {}, 1, 61);
  }

  // ============================================================ SHOT 11: "He's running for crumbs."
  if (id === 11) {
    const bob = 0.05 * Math.abs(Math.sin(t * 12));
    mayorAt({ pose: "run", bob });
    const by = 1.06 + 0.05 * Math.sin(t * 5);
    fx("breadBig", 340, 230, fxBread, 0.86, by, 0.3, 1.1, 0.744);
    const cu = clamp01((t - (W.crumbs - 0.1)) / 0.85);
    if (cu > 0) fx(`crumbs|${q(cu, 24)}`, 560, 280, (p) => fxCrumbs(p, cu), 0.86, 0.42, 0.34, 1.35, 0.675);
  }

  // ============================================================ SHOT 12: "Every election the town throws bread, and he's the only one who catches it."
  if (id === 12) {
    const ca = W.catches - 0.12, caught = t >= ca;
    mayorAt({ pose: caught ? "catch" : "stand", happy: caught, tilt: caught ? 10 : 0, coo: caught ? 0.4 : 0 });
    // the town, behind the podium, hurling loaves
    const T: [number, number, number][] = [[-2.1, -1.6, 30], [-1.15, -2.0, 31], [-0.1, -1.5, 32], [0.95, -2.05, 33], [2.0, -1.55, 34]];
    T.forEach(([x, z, v], i) =>
      person("thrower" + i, townsfolk(v), x, 0, z, i % 2 ? "laugh" : "grin", { lift: 104 + 34 * Math.sin(t * 7 + i * 1.3), phase: t * 0.9 + i * 0.2, wave: i === 2 ? 0.45 : 0 }, 1, 70 + i));
    // lobbed loaves: s = release point, e = landing point, h = arc height, spin = end-over-end turns
    type Arc = { s: [number, number, number]; e: [number, number, number]; h: number; t0: number; d: number; spin: number; big: number };
    const arcs: Arc[] = [
      { s: [-2.0, 1.72, -1.2], e: [-1.5, 0.16, 0.95], h: 1.7, t0: W.throws - 0.12, d: 0.72, spin: 4.2, big: 0.58 },
      { s: [-1.1, 1.76, -1.6], e: [1.15, 0.16, 1.4], h: 2.0, t0: W.throws + 0.08, d: 0.78, spin: -4.6, big: 0.56 },
      { s: [-0.05, 1.72, -1.1], e: [-0.3, 0.15, 2.4], h: 1.55, t0: W.throws + 0.3, d: 0.7, spin: 3.9, big: 0.5 },
      { s: [1.0, 1.76, -1.65], e: [1.8, 0.16, 0.4], h: 1.85, t0: W.throws + 0.5, d: 0.74, spin: -4.1, big: 0.55 },
      { s: [2.05, 1.72, -1.15], e: [0.68, 0.15, 2.7], h: 1.9, t0: W.throws + 0.66, d: 0.76, spin: 4.4, big: 0.52 },
    ];
    for (let i = 0; i < arcs.length; i++) {
      const a = arcs[i]; if (t < a.t0) continue;
      const u = clamp01((t - a.t0) / a.d);
      const x = a.s[0] + (a.e[0] - a.s[0]) * u, z = a.s[2] + (a.e[2] - a.s[2]) * u;
      const y = a.s[1] + (a.e[1] - a.s[1]) * u + a.h * 4 * u * (1 - u);
      fx(`bread${i}|${q(u, 30)}|${q(a.spin * u, 12)}`, 340, 230, fxBread, x, y, z, a.big, (a.big * 230) / 340, { rot: a.spin * u });
    }
    // the loaf he actually catches: arcs straight into his beak
    const tc = W.catches - 0.8, uc = clamp01((t - tc) / 0.78);
    if (t >= tc && t < ca) {
      const sx = -0.25, sy = 1.72, sz = -1.15, ex = 0.34, ey = 1.74, ez = 0.12;
      const x = sx + (ex - sx) * uc, z = sz + (ez - sz) * uc, y = sy + (ey - sy) * uc + 1.55 * 4 * uc * (1 - uc);
      fx(`breadC|${q(uc, 30)}`, 340, 230, fxBread, x, y, z, 0.62, 0.42, { rot: 3.2 * uc - 0.25 });
    } else if (t >= ca) {
      fx("breadHeld", 340, 230, fxBread, 0.37, 1.74, 0.14, 0.62, 0.42, { rot: -0.25 });
      const b = clamp01((t - (ca - 0.02)) / 0.5);
      if (b < 1) fx(`burstC|${q(b, 20)}`, 500, 500, (p) => fxBurst(p, b, "#fff3b0", 12, 40, 230), 0.1, 1.88, 0.2, 2.0, 2.0, { soft: true });
      const cu = clamp01((t - ca) / 0.6);
      fx(`crumbsC|${q(cu, 20)}`, 560, 280, (p) => fxCrumbs(p, cu), 0.06, 1.44, 0.2, 0.9, 0.45);
    }
  }

  // ============================================================ SHOT 13: "Election night: Greg got one vote."
  if (id === 13) {
    const g = tallyGregAt(t), voted = t >= W.vote - 0.03;
    fx(`tally|${g}|0`, 760, 900, (p) => fxTally(p, g, 0), 0.32, 1.5, 0.45, 1.25, 1.48);
    person("greg", GREG, -0.55, 0, 0.9, t < W.one1 - 0.06 ? "grin" : t < W.vote - 0.05 ? "shock" : "dazed", {
      lift: voted ? 70 : 86, tilt: 3, phase: t * 1.0,
    }, 0.95, 3);
  }

  // ============================================================ SHOT 14: "The pigeon got nine hundred and twelve."
  if (id === 14) {
    const pv = tallyPigeonAt(t);
    const done = t >= W.twelve - 0.02;
    mayorAt({ x: -0.24, happy: done, tilt: done ? 18 : 6, coo: done ? 0.5 : 0 });
    fx(`tally|1|${q(pv, 2)}`, 760, 900, (p) => fxTally(p, 1, pv), 0.88, 1.5, 0.5, 0.86, 1.018);
    if (done) {
      const b = clamp01((t - (W.twelve - 0.02)) / 0.45);
      if (b < 1) fx(`burstT|${q(b, 20)}`, 500, 500, (p) => fxBurst(p, b, "#fff3b0", 14, 30, 240), 0.88, 1.55, 0.42, 1.9, 1.9, { soft: true });
    }
  }

  // ============================================================ SHOT 15: "Next morning the mayor signed his first law:"
  if (id === 15) {
    mayorAt({ x: -0.52, y: 0, z: 0.8, scale: 0.88, tilt: t >= W.signed - 0.04 ? 8 : 0, happy: t >= W.first - 0.04 });
    const rise = easeOut(clamp01((t - (s0 + 0.02)) / 0.35));
    const sig = sigAt(t);
    fx(`lawD|${sig}|${q(rise, 16)}`, 640, 860, (p) => fxLawDoc(p, sig, 0, 0, 0), 0.45, 1.5 - 0.5 * (1 - rise), 0.35, 1.0, 1.344);
  }

  // ============================================================ SHOT 16: "lower taxes, clean streets, and absolutely no statues."
  if (id === 16) {
    const L = lawAt(t);
    const wob = t >= W.statues ? 0.04 * Math.sin((t - W.statues) * 30) * Math.exp(-5 * (t - W.statues)) : 0;
    fx(`lawL|${L.l1}${L.l2}${L.l3}|${q(wob, 40)}`, 640, 860, (p) => fxLawDoc(p, 1, L.l1, L.l2, L.l3), 0.25, 1.5, 0.5, 1.05, 1.411, { rot: wob });
  }

  // ============================================================ SHOT 17: "It's been fourteen years."
  if (id === 17) {
    mayorAt({ happy: true, tilt: 14 });
    const u = clamp01((t - (W.fourteen - 0.05)) / 0.3);
    if (u > 0) {
      // z=-12.4 + rest y 4.05: camera-parallel card stays in front of the z=-13.95 portico columns and its panel top clears the bunting tips
      const y = 4.05 + 3.4 * (1 - easeOutBack(u));
      fx(`banner|${q(y, 40)}`, 760, 340, fxBanner, 0.8, y, -12.4, 8.4, 3.76);
    }
    person("f1", townsfolk(2), -1.95, 0, 1.45, "grin", { lift: 112, wave: 0.5, phase: t * 1.1 }, 1, 21);
    person("f2", townsfolk(0), -1.38, 0, 0.95, "laugh", { lift: 118, phase: t * 1.0 + 0.4 }, 1, 22);
    person("f4", townsfolk(4), -1.72, 0, -2.15, "grin", { lift: 106, wave: 0.4, phase: t * 0.9 + 0.2 }, 1, 24);
    person("f3", townsfolk(1), -0.65, 0, -2.5, "laugh", { lift: 112, phase: t * 1.05 + 0.5 }, 1, 23);
  }

  // ============================================================ SHOT 18: "The town's never been cleaner, the rats never quieter,"
  if (id === 18) {
    mayorAt({ tilt: 0 });
    const u = clamp01((t - s0) / 2.4), rx = -0.78 + 0.58 * u, step = t * 1.8;
    fx(`rat|${q(step, 12)}`, 560, 450, (p) => fxRat(p, step), rx, 0.42, 0.9, 1.15, 0.924);
    if (t >= W.cleaner - 0.05) {
      const tt = (t - (W.cleaner - 0.05)) * 0.9;
      const spots: [number, number, number, number][] = [[-1.0, 0.32, 1.4, 0.62], [0.55, 0.28, 1.0, 0.5], [0.15, 0.24, 1.9, 0.58], [-0.5, 0.5, 0.4, 0.46]];
      spots.forEach(([x, y, z, w], i) => fx(`twinkle${i}|${q(tt + i * 0.23, 14)}`, 420, 210, (p) => fxStars(p, tt + i * 0.23), x, y, z, w, w / 2, { soft: true }));
    }
  }

  // ============================================================ SHOT 19: "and nobody's ever seen the mayor's birth certificate."
  if (id === 19) {
    mayorAt({ x: -0.52, y: 0, z: 0.8, scale: 0.88, tilt: -10 });
    const rise = easeOut(clamp01((t - (s0 + 0.02)) / 0.35));
    const st = certStampAt(t);
    fx(`cert|${q(st, 20)}|${q(rise, 16)}`, 640, 820, (p) => fxCertificate(p, st), 0.45, 1.5 - 0.5 * (1 - rise), 0.35, 0.98, 1.255);
  }

  // ============================================================ SHOT 20: "Honestly? Best mayor we've ever had."
  if (id === 20) {
    const best = t >= W.best - 0.06;
    const sway = 7 * Math.sin((t - s0) * 1.5);
    const hop = best ? 0.055 * Math.abs(Math.sin((t - (W.best - 0.06)) * 7.5)) * Math.exp(-1.1 * (t - W.best)) : 0;
    mayorAt({ sash: true, happy: best, tilt: best ? 12 : sway, coo: best ? 0.55 : 0, bob: hop });
    person("fanA", townsfolk(2), -0.8, 0, -0.9, "laugh", { lift: 112 + 16 * Math.sin(t * 6), wave: 0.55, phase: t * 1.1 }, 1, 81);
    person("fanB", townsfolk(1), 0.8, 0, -0.9, "grin", { lift: 108 + 16 * Math.sin(t * 6 + 1.2), wave: 0.5, phase: t * 1.0 + 0.4 }, 1, 82);
    person("fanC", townsfolk(4), -0.36, 0, -2.2, "grin", { lift: 104 + 14 * Math.sin(t * 5 + 2), phase: t * 0.9 + 0.2 }, 1, 83);
    person("fanD", townsfolk(5), 0.36, 0, -2.2, "laugh", { lift: 110 + 14 * Math.sin(t * 5 + 3), wave: 0.4, phase: t * 0.9 }, 1, 84);
    const tA = t - W.honestly;
    fx(`confA|${q(tA, 24)}`, 600, 600, (p) => fxConfetti(p, tA), 0, 2.5, 0.3, 3.8, 3.8, { soft: true });
    if (t >= W.best - 0.06) {
      const tB = t - (W.best - 0.06);
      fx(`confB|${q(tB, 24)}`, 600, 600, (p) => fxConfetti(p, tB), 0, 2.5, 0.32, 3.8, 3.8, { soft: true });
      const tt = (t - (W.best - 0.12)) * 0.95;
      fx(`heartsF|${q(tt, 16)}`, 500, 620, (p) => fxHearts(p, tt), 0.12, 2.08, -0.1, 1.1, 1.36, { soft: true });
      const b = clamp01((t - (W.best - 0.06)) / 0.5);
      if (b < 1) fx(`burstF|${q(b, 20)}`, 500, 500, (p) => fxBurst(p, b, "#fff3b0", 14, 30, 240), 0, 1.82, 0.2, 2.3, 2.3, { soft: true });
    }
  }
  void hh;
  return out;
};
