// Timeline of the concrete short v2: EVERY phrase gets its own visual beat (20 shots),
// timed to the voice words (voice/words.json, hand-fixed). Camera grammar from the reference study:
// continuous camera moves between subjects (no zoom theatre), cuts only on big reframing,
// 7-frame flip kicks, every hold creeps (never a frozen frame).
export const FPS = 30;
export const TOTAL = 1151; // 38.367 s — voice ends 36.48s; tail holds the statue to the end
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};
// word onset times (s) — hand-fixed from voice/words.json (faster-whisper base.en); reactions land 2f before these
export const W = {
  swallowed: 1.28, liquidConcrete: 1.50, death: 3.56, tombstone: 7.06,
  sits: 9.44, bloated: 9.72, hardened: 10.50, sludge: 10.76, intestines: 12.00, greyRuin: 13.34,
  scream: 16.32, diaphragm: 17.02, calcifies: 17.72, immortality: 20.64, monument: 22.52,
  realTime: 24.26, petrified: 25.90, dyingCell: 28.26, screams: 29.00, cement: 31.12,
  sets: 31.42, bones: 32.34, trapped: 34.48, stone: 35.14, forever: 36.12,
};
const f = (t: number) => Math.round(t * FPS);

// ---------------- hero state (picture time = voice time, 1:1) ----------------
export const stoneAt = (t: number) => lin([[0, 0], [W.greyRuin, 0.06], [W.diaphragm, 0.22], [W.monument, 0.5], [W.petrified, 0.78], [W.sets, 0.93], [37.5, 1.0]], t);
// bucket to mouth through the hook; a last defiant lift at "monument"
export const drinkAt = (t: number) => lin([[0, 0], [0.3, 0.35], [W.swallowed, 0.9], [2.4, 1.0], [W.death, 0.85], [W.tombstone, 0.35], [9.0, 0.05], [W.monument, 0.5], [W.realTime, 0.05]], t);
export const bellyAt = (t: number) => lin([[0, 0], [W.tombstone, 0.2], [W.bloated, 0.7], [W.greyRuin, 0.95], [W.monument, 1.0], [W.sets, 0.55], [W.trapped, 0.15]], t);
export const phoneAt = (t: number) => lin([[0, 0], [0.2, 0.8], [W.swallowed, 1.0], [W.death, 0.7], [W.tombstone, 0.0]], t);
export const xrayAt = (t: number) => lin([[W.intestines - 0.4, 0], [W.intestines + 0.6, 1.0], [W.greyRuin + 1.2, 1.0], [W.scream - 0.6, 0]], t);
export const shakeAt = (t: number) => Math.max(
  lin([[W.greyRuin, 0], [W.greyRuin + 0.4, 0.7], [W.greyRuin + 1.6, 0.2], [W.scream, 0]], t),
  lin([[W.diaphragm, 0], [W.diaphragm + 0.3, 0.9], [W.calcifies + 0.6, 0]], t),
);
export const slumpAt = (t: number) => lin([[W.diaphragm, 0], [W.calcifies + 1.0, 1.0]], t);
export const riseAt = (t: number) => smooth((t - 9.2) / 1.8);
export const heroPose = (t: number): "stand" | "sit" | "kneel" => (t < 4.0 ? "stand" : t < 9.44 ? "kneel" : "sit");

// ---------------- shots: one per phrase ----------------
// light: day (0-16.3s) -> golden (the monument turn). tau is picture time = voice time.
export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
const S = (id: number, a: number, b: number, light: Light): ShotDef => ({ id, a: f(a), b: f(b), light, tau: (t) => t });
export const SHOTS: ShotDef[] = [
  S(1, 0, W.swallowed, "day"),                       // "That rancid maggot…" wide yard, mixer behind
  S(2, W.swallowed, W.death, "day"),                 // "swallowed liquid concrete" bucket to mouth
  S(3, W.death, W.tombstone, "day"),                 // "thinking he'd cheat death" defiant grin, phone
  S(4, W.tombstone, 8.18, "day"),                    // "tombstone." flash → belly CU, tombstone prop
  S(5, 8.18, W.sits, "day"),                         // "And now the sick prick sits" wide, he sinks
  S(6, W.sits, W.hardened, "day"),                   // "sits bloated" belly grows, workers react
  S(7, W.hardened, W.intestines, "day"),             // "hardened sludge" grey pours inside (X-ray)
  S(8, W.intestines, W.greyRuin, "day"),             // "intestines fuse" X-ray card full frame
  S(9, W.greyRuin, W.scream, "day"),                 // "grey ruin." wide: grey spreads, shake
  S(10, W.scream, W.diaphragm, "golden"),            // "can't scream" mouth open, silent (crossfade)
  S(11, W.diaphragm, W.calcifies, "golden"),         // "diaphragm calcifies" chest CU, slump
  S(12, W.calcifies, W.immortality, "golden"),       // "because that worthless asshole didn't achieve immortality" low angle
  S(13, W.immortality, W.monument, "golden"),        // "He just became a monument" pull-back sky crane
  S(14, W.monument, W.realTime, "golden"),           // "to hubris poured in real time" orbiting arc
  S(15, W.realTime, W.petrified, "golden"),          // "leaving a petrified…" dust, stillness
  S(16, W.petrified, W.dyingCell, "golden"),         // "petrified cunt rotting out" cracks CU
  S(17, W.dyingCell, W.cement, "golden"),            // "every dying cell screams" face CU, glow dies
  S(18, W.cement, W.bones, "golden"),                // "cement sets" hands/arms stone
  S(19, W.bones, W.forever, "golden"),               // "bones… trapped in stone" wide crane-out
  S(20, W.forever, TOTAL / FPS, "golden"),           // "FOREVER." statue face, boom
];
export const XFADE: Record<number, number> = { 10: 8 };
export const FLASH_AT = f(W.tombstone) - 10; // white flash just before "tombstone" (hook snap)
export const shotAt = (f2: number) => SHOTS.find((s) => f2 >= s.a && f2 < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f2: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f2 >= s.a - x / 2 && f2 < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f2 - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f2).id, alpha: 1 }];
};

// ---------------- camera: per-shot continuous moves between subjects ----------------
// Hero at origin. Standing head ~y1.95, kneeling ~y1.25, sitting head ~y1.35 (on slab y0.12).
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f2: number) => {
  let cur = full(keys[0].s(f2));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f2 < k.f) break;
    cur = k.cut ? full(k.s(f2)) : mix(cur, full(k.s(f2)), glide((f2 - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f2: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f2 - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

// 1 wide yard (standing) → 2 bucket MS (standing, drink) → 3 grin CU + phone → 4 belly CU
const C1a = (f2: number) => dolly([3.4, 2.0, 7.2], [0, 1.3, 0], pushK(f2, 0, 0.0022), { fov: 44 });
const C2a = (f2: number) => dolly([1.5, 1.8, 4.6], [0.2, 1.45, 0], pushK(f2, f(W.swallowed), 0.002, 0.005, 30), { fov: 40, roll: -0.03 });
const C3a = (f2: number) => dolly([0.7, 1.75, 2.9], [0.1, 1.6, 0], pushK(f2, f(W.death), 0.0022), { fov: 38, roll: 0.04 });
const C4a = (f2: number) => dolly([1.1, 1.45, 3.6], [0, 1.05, 0], pushK(f2, f(W.tombstone), 0.0022, 0.0055, 32), { fov: 40 });
// 5 wide sinking (kneel→sit) → 6 belly MS (sitting, workers) → 7 X-ray push → 8 X-ray card
const C5a = (f2: number) => dolly([-2.6, 1.7, 6.4], [0, 1.0, 0], pushK(f2, f(8.18), 0.002), { fov: 44 });
const C6a = (f2: number) => dolly([1.6, 1.4, 4.2], [0, 1.0, 0], pushK(f2, f(W.sits), 0.0022), { fov: 40 });
const C7a = (f2: number) => dolly([0.5, 1.35, 2.8], [0, 1.0, 0], pushK(f2, f(W.hardened), 0.0022), { fov: 38 });
const C8a = (f2: number) => zoom([0.1, 1.3, 2.4], [0, 1.05, 0], 36, pushK(f2, f(W.intestines), 0.002), { roll: -0.03 });
// 9 wide shake → 10 scream face (golden, xfade) → 11 chest CU slump → 12 low angle immortality
const C9a = (f2: number) => dolly([-2.4, 1.6, 5.8], [0, 1.1, 0], pushK(f2, f(W.greyRuin), 0.002), { fov: 42 });
const C10a = (f2: number) => dolly([0.35, 1.45, 2.6], [0, 1.25, 0], pushK(f2, f(W.scream), 0.0024, 0.005, 28), { fov: 38, roll: 0.035 });
const C11a = (f2: number) => dolly([0.8, 1.3, 3.0], [0, 1.15, 0], pushK(f2, f(W.diaphragm), 0.0022), { fov: 38, roll: -0.04 });
const C12a = (f2: number) => dolly([1.8, 0.75, 4.6], [0, 1.2, 0], pushK(f2, f(W.calcifies), 0.002), { fov: 42 });
// 13 sky crane pull-back → 14 orbit → 15 dust wide → 16 cracks CU
const C13a = (f2: number) => { const u = glide((f2 - f(W.immortality)) / 55); return { pos: [1.2 - 2.4 * u, 1.6 + 3.4 * u, 4.4 + 4.6 * u] as V3, look: [0, 1.25, 0] as V3, fov: 44, roll: -0.02 }; };
const C14a = (f2: number) => { const u = glide((f2 - f(W.monument)) / 45); const a = -0.9 + 1.7 * u; return { pos: [5.2 * Math.sin(a), 2.0 + 0.5 * u, 5.2 * Math.cos(a)] as V3, look: [0, 1.2, 0] as V3, fov: 42, roll: 0.03 }; };
const C15a = (f2: number) => dolly([2.2, 1.7, 5.6], [0, 1.1, 0], pushK(f2, f(W.realTime), 0.0018), { fov: 44 });
const C16a = (f2: number) => dolly([0.3, 1.5, 2.5], [0, 1.2, 0], pushK(f2, f(W.petrified), 0.0024), { fov: 38 });
// 17 face CU → 18 hands/arms → 19 crane-out wide → 20 FOREVER face push
const C17a = (f2: number) => dolly([-0.5, 1.5, 2.2], [0, 1.3, 0], pushK(f2, f(W.dyingCell), 0.0026, 0.005, 26), { fov: 36 });
const C18a = (f2: number) => dolly([0.9, 1.1, 2.2], [0.15, 0.95, 0], pushK(f2, f(W.cement), 0.0024), { fov: 38, roll: -0.03 });
const C19a = (f2: number) => { const u = glide((f2 - f(W.bones)) / 60); return { pos: [-0.6 - 3.4 * u, 1.6 + 2.6 * u, 3.4 + 4.4 * u] as V3, look: [0, 1.2, 0] as V3, fov: 44, roll: 0 }; };
const C20a = (f2: number) => dolly([0.25, 1.55, 2.6], [0, 1.3, 0], pushK(f2, f(W.forever), 0.0024, 0.0052, 30), { fov: 36, roll: 0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: C1a }],
  2: [{ f: f(W.swallowed), s: C2a }],
  3: [{ f: f(W.death), s: C3a }],
  4: [{ f: f(W.tombstone), s: C4a }],
  5: [{ f: f(8.18), s: C5a }],
  6: [{ f: f(W.sits), s: C6a }],
  7: [{ f: f(W.hardened), s: C7a }],
  8: [{ f: f(W.intestines), s: C8a }],
  9: [{ f: f(W.greyRuin), s: C9a }],
  10: [{ f: f(W.scream), s: C10a }],
  11: [{ f: f(W.diaphragm), s: C11a }],
  12: [{ f: f(W.calcifies), s: C12a }],
  13: [{ f: f(W.immortality), s: C13a }],
  14: [{ f: f(W.monument), s: C14a }],
  15: [{ f: f(W.realTime), s: C15a }],
  16: [{ f: f(W.petrified), s: C16a }],
  17: [{ f: f(W.dyingCell), s: C17a }],
  18: [{ f: f(W.cement), s: C18a }],
  19: [{ f: f(W.bones), s: C19a }],
  20: [{ f: f(W.forever), s: C20a }],
};
// impact kicks on the picture hits (2f lead, 7f decay)
const KICKS: [number, number][] = [
  [W.tombstone, 0.9], [W.greyRuin, 0.7], [W.scream, 0.5], [W.diaphragm, 0.8], [W.monument, 0.7],
  [W.petrified, 0.8], [W.sets, 1.0], [W.trapped, 0.8], [W.forever, 1.4],
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0 + 2 / FPS) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f2: number): Cam => {
  const c = run(CAMS[id], f2), a = kickAt(f2 / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f2: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f2 >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f2, e);
};

// ---------------- lens: DOF + foreground ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const headPt = (): V3 => [0, 1.3, 0];
const bellyPt = (): V3 => [0, 0.95, 0];
const standHead = (): V3 => [0, 1.75, 0];
export const DOF: Dof[] = [
  { f: 0, cInf: 9, focus: standHead },
  { f: f(W.swallowed), dur: 20, cInf: 13, focus: standHead },
  { f: f(W.death), dur: 20, cInf: 15, focus: standHead },
  { f: f(W.tombstone), cInf: 12, focus: bellyPt },
  { f: f(8.18), cInf: 0 },
  { f: f(W.sits), cInf: 11, focus: bellyPt },
  { f: f(W.hardened), dur: 20, cInf: 13, focus: bellyPt },
  { f: f(W.intestines), cInf: 10, focus: bellyPt },
  { f: f(W.greyRuin), cInf: 0 },
  { f: f(W.scream), cInf: 14, focus: headPt },
  { f: f(W.diaphragm), cInf: 12, focus: bellyPt },
  { f: f(W.calcifies), cInf: 0 },
  { f: f(W.immortality), cInf: 0 },
  { f: f(W.monument), cInf: 8, focus: headPt },
  { f: f(W.realTime), cInf: 0 },
  { f: f(W.petrified), cInf: 14, focus: bellyPt },
  { f: f(W.dyingCell), cInf: 15, focus: headPt },
  { f: f(W.cement), cInf: 12, focus: bellyPt },
  { f: f(W.bones), cInf: 0 },
  { f: f(W.forever), cInf: 13, focus: headPt },
];
export const dofAt = (f2: number) => {
  let i = 0; while (i + 1 < DOF.length && f2 >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f2 - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f2: number): V3 => {
  const d = dofAt(f2);
  return d.focus ? d.focus(f2) : camAt(id, f2).look;
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: f(W.greyRuin), b: f(W.scream), kit: "rebar", pos: [2.6, 0, 3.2], s: 1, yaw: 0.2 },
  { a: f(W.monument), b: f(W.realTime), kit: "bucket", pos: [-1.7, 0, 2.4], s: 1, yaw: -0.4 },
  { a: f(W.cement), b: TOTAL, kit: "barrow", pos: [1.9, 0, 2.2], s: 1, yaw: 0.5 },
];
