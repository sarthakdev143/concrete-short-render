// "The One-Inch Advantage": 18 word-synced shots of an absurd lakeside fishing competition.
// Word onsets come from audio/words.json (edge-tts WordBoundary, generated on GitHub Actions).
import WORDS from "./words.json";
import META from "./meta.json";

export const FPS = 30;
export const TOTAL = META.total_frames as number;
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

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const at = (term: string, nth = 0) => {
  const hits = WORDS.filter((w) => norm(w.w).includes(norm(term)));
  if (!hits[nth]) throw new Error(`missing word '${term}' #${nth}`);
  return hits[nth].s;
};

// Anchors: every visual reaction lands 2 frames before its word.
export const W = {
  finished: at("finished"), inch: at("inch"), dumbass: at("dumbass"),
  ten: at("ten"), times: at("times"), jeans: at("jeans"), hazard: at("hazard"),
  landlord: at("landlord"), foot: at("foot"), annual: at("annual"),
  competition: at("competition"), rods: at("rods"), bait: at("bait"),
  nothing: at("nothing"), need: at("need"), leaned: at("leaned"),
  dock: at("dock"), dropped: at("dropped"), line: at("line"), lake: at("lake"),
  hooked: at("hooked"), catfish: at("catfish"), flat: at("flat"),
  judges: at("judges"), foul: at("foul"), rulebook: at("rulebook"),
  equipment: at("equipment"), anatomy: at("anatomy"), First: at("First"),
  trophy: at("trophy"), legend: at("legend"), morning: at("morning"),
  law: at("law"), license: at("license"),
};
const f = (t: number) => Math.round(t * FPS);

// ---------------- story state ----------------
// growth 0..1: cartoonish "ten days" progress (used by calendar / jeans montage / final swagger)
export const growthAt = (t: number) => lin([[0, 0], [W.dumbass, 0.05], [W.ten, 0.25], [W.times, 0.55], [W.jeans, 0.9], [W.competition, 1]], t);
// cast 0..1: the long line extending over the dock and dipping into the lake
export const castAt = (t: number) => lin([[0, 0], [W.leaned, 0], [W.dropped, 0.45], [W.lake, 1.0], [W.rulebook, 0.9], [W.First, 0.25], [W.trophy, 0]], t);
// fight 0..1: line goes taut and the catfish breached
export const fightAt = (t: number) => lin([[0, 0], [W.hooked, 0.15], [W.catfish, 1.0], [W.foul, 0.85], [W.rulebook, 0.4], [W.First, 0]], t);
// cheer 0..1: trophy raise + confetti
export const cheerAt = (t: number) => lin([[0, 0], [W.First, 0], [W.trophy, 0.9], [W.legend, 1.0]], t);
// stamp 0..1: the new law comes down
export const stampAt = (t: number) => lin([[0, 0], [W.morning, 0], [W.law, 0.5], [W.license, 1.0]], t);
export const leanAt = (t: number) => lin([[0, 0], [W.leaned, 0.2], [W.dropped, 1.0], [W.foul, 0.85], [W.First, 0]], t);

export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number };
const S = (id: number, a: number, b: number, light: Light): ShotDef => ({ id, a: f(a), b: f(b), light, tau: (t) => t });

export const SHOTS: ShotDef[] = [
  S(1, 0, W.finished, "day"),                 // hook: sunny lakeside, hero on the dock among anglers
  S(2, W.finished, W.inch, "day"),            // hero smug + tape measure ticks
  S(3, W.inch, W.dumbass, "day"),             // 10-day calendar / resolve
  S(4, W.dumbass, W.ten, "day"),              // determined stride
  S(5, W.ten, W.times, "day"),                // day-by-day growth montage
  S(6, W.times, W.jeans, "day"),              // jeans dragging, public hazard
  S(7, W.jeans, W.landlord, "day"),           // landlord arrives at the door
  S(8, W.landlord, W.foot, "day"),            // rent by the foot: tape + coins
  S(9, W.foot, W.competition, "day"),         // competition wide: bunting + crowd
  S(10, W.competition, W.rods, "day"),        // rival anglers with carbon rods & bait
  S(11, W.rods, W.need, "day"),               // hero empty-handed, deadpan
  S(12, W.need, W.lake, "day"),               // leans off dock, casts the living line
  S(13, W.lake, W.judges, "day"),             // line taut → huge splash + catfish breach
  S(14, W.judges, W.rulebook, "day"),         // judges call foul, pointing
  S(15, W.rulebook, W.anatomy, "day"),        // rulebook loophole
  S(16, W.anatomy, W.legend, "day"),          // first place, gold trophy, confetti
  S(17, W.legend, W.law, "golden"),           // golden shift: city official stamps new law
  S(18, W.law, TOTAL / FPS, "golden"),        // finale: law stamp + hero walks off with trophy
];
export const XFADE: Record<number, number> = { 17: 10 };
export const FLASH_AT = f(W.catfish) - 10;
export const shotAt = (f2: number) => SHOTS.find((s) => f2 >= s.a && f2 < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f2: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f2 >= s.a - x / 2 && f2 < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f2 - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f2).id, alpha: 1 }];
};

// ---------------- camera ----------------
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
// Hero stands at (0, 0.12, 0), head ~y1.95; lake stretches to -z; dock z -9..+3.
const C = (i: number, pos: V3, look: V3, rate = 0.0022, rest: Partial<Cam> = {}) =>
  (f2: number): Shot => dolly(pos, look, pushK(f2, f(SHOTS[i - 1].a), rate, i === 13 ? 0.006 : 0.0028, 28), rest);

const CAMS: Record<number, Key[]> = {
  1: [{ f: SHOTS[0].a, s: C(1, [3.6, 2.3, 8.4], [0, 1.25, -1], 0.0019, { fov: 45 }) }],
  2: [{ f: SHOTS[1].a, s: C(2, [1.1, 1.85, 3.6], [0, 1.55, 0], 0.0024, { fov: 38, roll: -0.03 }) }],
  3: [{ f: SHOTS[2].a, s: C(3, [-1.5, 1.75, 4.1], [0, 1.4, 0], 0.0022, { fov: 40, roll: 0.035 }) }],
  4: [{ f: SHOTS[3].a, s: C(4, [2.2, 1.15, 5.4], [0, 1.1, 0], 0.0024, { fov: 42, roll: -0.02 }) }],
  5: [{ f: SHOTS[4].a, s: C(5, [-2.4, 2.0, 6.2], [0, 1.1, 0], 0.0021, { fov: 44, roll: 0.025 }) }],
  6: [{ f: SHOTS[5].a, s: C(6, [0.85, 0.85, 3.5], [0, 0.55, 0], 0.0025, { fov: 38 }) }],
  7: [{ f: SHOTS[6].a, s: C(7, [-3.2, 1.9, 6.8], [0, 1.15, 0], 0.0020, { fov: 44 }) }],
  8: [{ f: SHOTS[7].a, s: C(8, [1.4, 1.35, 3.0], [0, 1.0, 0], 0.0024, { fov: 38, roll: -0.035 }) }],
  9: [{ f: SHOTS[8].a, s: C(9, [-1.2, 2.6, 10.2], [0, 1.1, -3], 0.0017, { fov: 46 }) }],
  10: [{ f: SHOTS[9].a, s: C(10, [3.8, 1.7, 5.8], [1.6, 1.2, -2], 0.0020, { fov: 42, roll: 0.02 }) }],
  11: [{ f: SHOTS[10].a, s: C(11, [0.25, 1.55, 3.0], [0, 1.35, 0], 0.0025, { fov: 36, roll: -0.02 }) }],
  12: [{ f: SHOTS[11].a, s: C(12, [1.9, 1.85, 5.3], [-0.5, 0.85, -3], 0.0022, { fov: 43, roll: 0.03 }) }],
  13: [{ f: SHOTS[12].a, s: C(13, [2.4, 1.7, 6.8], [-0.35, 1.35, -2.5], 0.0023, { fov: 46, roll: -0.04 }) }],
  14: [{ f: SHOTS[13].a, s: C(14, [0.6, 1.6, 5.2], [0, 1.25, -1.5], 0.0024, { fov: 44, roll: 0.03 }) }],
  15: [{ f: SHOTS[14].a, s: C(15, [0.3, 1.45, 2.7], [0, 1.15, 0.3], 0.0022, { fov: 38, roll: -0.025 }) }],
  16: [{ f: SHOTS[15].a, s: C(16, [1.5, 1.6, 5.2], [0, 1.45, 0], 0.0022, { fov: 42, roll: 0.025 }) }],
  17: [{ f: SHOTS[16].a, s: C(17, [-2.0, 1.75, 5.6], [0, 1.2, 0], 0.0020, { fov: 44 }) }],
  18: [{ f: SHOTS[17].a, s: C(18, [0.45, 1.65, 3.4], [0, 1.25, 0], 0.0023, { fov: 38, roll: -0.03 }) }],
};

const KICKS: [number, number][] = [
  [W.jeans, 0.6], [W.competition, 0.5], [W.dropped, 0.6], [W.catfish, 1.3],
  [W.foul, 0.7], [W.anatomy, 0.6], [W.trophy, 0.9], [W.license, 1.2],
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
const headPt = (): V3 => [0, 1.55, 0];
const waistPt = (): V3 => [0, 0.85, 0];
const fishPt = (): V3 => [-1.2, 0.4, -5.5];
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: f(W.finished), dur: 20, cInf: 12, focus: headPt },
  { f: f(W.inch), cInf: 11, focus: headPt },
  { f: f(W.dumbass), cInf: 0 },
  { f: f(W.ten), cInf: 10, focus: waistPt },
  { f: f(W.times), cInf: 13, focus: waistPt },
  { f: f(W.jeans), cInf: 12, focus: waistPt },
  { f: f(W.landlord), cInf: 0 },
  { f: f(W.foot), cInf: 13, focus: headPt },
  { f: f(W.competition), cInf: 0 },
  { f: f(W.rods), cInf: 9, focus: headPt },
  { f: f(W.nothing), cInf: 14, focus: headPt },
  { f: f(W.leaned), cInf: 0 },
  { f: f(W.lake), cInf: 10, focus: fishPt },
  { f: f(W.rulebook), cInf: 14, focus: headPt },
  { f: f(W.First), cInf: 0 },
  { f: f(W.trophy), cInf: 12, focus: headPt },
  { f: f(W.law), cInf: 10, focus: headPt },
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
export const FOREGROUND: Fg[] = [];
