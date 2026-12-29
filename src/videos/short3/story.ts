// "The Pigeon Mayor" (#3): 20 word-synced shots in a painted 3D town square.
// Word onsets come from words.json (edge-tts WordBoundary, generated on GitHub Actions by scripts/prepare_audio.py).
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
/** nth word whose normalised form includes `term` (checked against the prepare log) */
const at = (term: string, nth = 0) => {
  const hits = WORDS.filter((w) => norm(w.w).includes(norm(term)));
  if (!hits[nth]) throw new Error(`missing word '${term}' #${nth}`);
  return hits[nth].s;
};
const f = (t: number) => Math.round(t * FPS);

// Anchor onsets in seconds. at() for unambiguous words; literal times for words that repeat.
export const W = {
  no1: 2.759, speeches: at("speeches"), ribbon: 4.73,
  he1: 6.351, tilts: at("tilts"), head: at("head"), crowd: at("crowd"), loses: at("loses"), mind: at("mind"),
  every1: 9.831, someone: at("someone"), runs: at("runs"), against: at("against"),
  thisYear: 12.286, greg: at("greg"), ten: 13.39, plan: at("plan"), perfect: at("perfect"), haircut: at("haircut"),
  zero: at("zero"), chance: 15.698,
  greg2: 16.903, promised: at("promised"), lower: at("lower"), taxes: at("taxes"), free: at("free"), parking: at("parking"),
  the2: 19.932, promised2: 20.383, nothing: at("nothing"),
  he2: 22.038, cooed: at("cooed"), once: 22.432, nine1: 23.029, cried: at("cried"),
  he3: 25.034, running1: 25.495, office: at("office"),
  hes: 27.162, running2: 27.399, crumbs: at("crumbs"),
  every2: 29.144, election: at("election"), throws: at("throws"), bread: at("bread"), only: at("only"), catches: at("catches"),
  night: 33.311, greg3: 34.212, one1: 34.707, vote: at("vote"),
  the4: 36.059, pigeon2: 36.205, nine2: 36.779, twelve: 37.455,
  next: 38.739, morning: 39.032, signed: at("signed"), first: 40.034, law: at("law"),
  lower2: 40.721, taxes2: 40.968, clean: at("clean"), streets: at("streets"), no2: 42.995, statues: at("statues"),
  its: 44.516, fourteen: at("fourteen"), years: at("years"),
  the6: 46.644, towns: 46.791, cleaner: at("cleaner"), rats: at("rats"), quieter: at("quieter"),
  and7: 49.302, nobody: 49.414, seen: at("seen"), birth: at("birth"), certificate: at("certificate"),
  honestly: 52.331, best: at("best"),
};

// ---------------- story state ----------------
/** pigeon head tilt 0..1: rolls in on "tilts" (shot 3) */
export const tiltAt = (t: number) => smooth((t - W.tilts) / 0.42);
/** pigeon coo 0..1: beak opens on "cooed", closes after "once" */
export const cooAt = (t: number) => lin([[0, 0], [W.cooed, 0], [W.cooed + 0.14, 1], [W.cooed + 0.4, 0.85], [W.once + 0.05, 0.8], [W.once + 0.35, 0]], t);
/** Greg's ten-point plan scroll open 0..1 */
export const planAt = (t: number) => smooth((t - (W.ten - 0.05)) / 0.75);
/** footprint signature appears on "signed" */
export const sigAt = (t: number) => (t >= W.signed - 0.04 ? 1 : 0);
/** law checklist lines tick on taxes / streets / statues */
export const lawAt = (t: number) => ({
  l1: t >= W.taxes2 - 0.05 ? 1 : 0,
  l2: t >= W.streets - 0.05 ? 1 : 0,
  l3: t >= W.statues - 0.07 ? 1 : 0,
});
/** tally board: Greg gets his 1 vote on "one"; the pigeon's count spins up to 912 */
export const tallyGregAt = (t: number) => (t >= W.one1 - 0.04 ? 1 : 0);
export const tallyPigeonAt = (t: number) => 912 * clamp01((t - (W.nine2 - 0.12)) / (W.twelve + 0.06 - (W.nine2 - 0.12)));
/** NO RECORD stamp slams on "certificate" */
export const certStampAt = (t: number) => clamp01((t - (W.certificate - 0.07)) / 0.16);

export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light };
const S = (id: number, a: number, b: number, light: Light): ShotDef => ({ id, a: f(a), b: f(b), light });

export const SHOTS: ShotDef[] = [
  S(1, 0, W.no1, "day"),              // hook: the town square, the mayor on the podium, then the reveal
  S(2, W.no1, W.he1, "day"),          // "No speeches. No ribbon cuttings."
  S(3, W.he1, W.every1, "day"),       // head tilt → hearts
  S(4, W.every1, W.thisYear, "day"),  // someone runs against him: Greg strides in
  S(5, W.thisYear, 15.259, "day"),    // Greg + ten-point plan + perfect haircut sparkle
  S(6, 15.259, W.greg2, "day"),       // "zero chance" badge pops
  S(7, W.greg2, W.the2, "day"),       // rally: LOWER TAXES / FREE PARKING placards
  S(8, W.the2, W.he2, "day"),         // the mayor promised nothing: empty bubble
  S(9, W.he2, W.he3, "day"),          // he cooed once → crowd sobs (cut to crowd on "nine")
  S(10, W.he3, W.hes, "day"),         // running (in place) for office
  S(11, W.hes, W.every2, "day"),      // running for crumbs → giant loaf
  S(12, W.every2, W.night, "day"),    // town throws bread; he catches one
  S(13, W.night, W.the4, "golden"),   // election night: Greg got one vote
  S(14, W.the4, W.next, "golden"),    // pigeon got nine hundred and twelve
  S(15, W.next, W.lower2, "day"),     // next morning: signs the first law
  S(16, W.lower2, W.its, "day"),      // law lines tick: lower taxes / clean streets / no statues
  S(17, W.its, W.the6, "day"),        // 14 YEARS banner drops over the town hall
  S(18, W.the6, W.and7, "day"),       // clean plaza, rat tiptoes past
  S(19, W.and7, W.honestly, "day"),   // birth certificate → NO RECORD
  S(20, W.honestly, TOTAL / FPS, "golden"), // finale: sash, hearts, confetti, cheering town
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -100;
export const shotAt = (f2: number) => SHOTS.find((s) => f2 >= s.a && f2 < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f2: number): { id: number; alpha: number }[] => [{ id: shotAt(f2).id, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** exponential push toward the look point, with an optional start punch (n frames) */
const pushK = (f2: number, f0: number, rate: number, punch = 0.0026, n = 26) => {
  const x = Math.max(0, f2 - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
/** hard-cut camera key: starts on frame f0 */
const K = (f0: number, pos: V3, look: V3, rate = 0.0022, rest: Partial<Cam> = {}, punch = 0.0026): Key =>
  ({ f: f0, cut: true, s: (f2: number): Shot => dolly(pos, look, pushK(f2, f0, rate, punch), rest) });
/** gliding camera key: eases from the previous key to this one over `dur` frames starting at f0 */
const G = (f0: number, dur: number, pos: V3, look: V3, rate = 0.0022, rest: Partial<Cam> = {}, punch = 0.0026): Key =>
  ({ f: f0, dur, s: (f2: number): Shot => dolly(pos, look, pushK(f2, f0, rate, punch), rest) });
const run = (keys: Key[], f2: number) => {
  let cur = full(keys[0].s(f2));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f2 < k.f) break;
    cur = k.cut ? full(k.s(f2)) : mix(cur, full(k.s(f2)), glide((f2 - k.f) / (k.dur ?? 24)));
  }
  return cur;
};

// Coordinates: podium at origin (top y 0.68), town hall front z = -13.2, plaza extends to z = +12.
const CAMS: Record<number, Key[]> = {
  1: [
    K(SHOTS[0].a, [2.2, 2.45, 10.9], [0, 2.6, -3.4], 0.001, { fov: 47 }),
    K(f(1.075), [1.05, 1.9, 5.7], [0, 1.6, -0.2], 0.0022, { fov: 40, roll: 0.015 }),
  ],
  2: [K(SHOTS[1].a, [-0.75, 1.8, 4.7], [0.18, 1.55, 0], 0.0022, { fov: 39, roll: 0.02 })],
  3: [K(SHOTS[2].a, [0.55, 1.86, 3.25], [0.08, 1.62, -0.05], 0.0022, { fov: 36, roll: -0.02 }, 0.004)],
  4: [K(SHOTS[3].a, [0.55, 1.85, 8.0], [-0.15, 1.55, 0.3], 0.0018, { fov: 44 })],
  5: [K(SHOTS[4].a, [-0.2, 1.65, 4.3], [-0.2, 1.75, 0.3], 0.0023, { fov: 42, roll: 0.02 })],
  6: [K(SHOTS[5].a, [-0.1, 1.45, 3.6], [-0.1, 1.45, 0.2], 0.0024, { fov: 38, roll: -0.03 }, 0.004)],
  7: [K(SHOTS[6].a, [0.0, 1.6, 6.6], [0, 1.55, 0.2], 0.0019, { fov: 43 })],
  8: [K(SHOTS[7].a, [-1.35, 1.78, 4.6], [0.2, 1.55, 0], 0.0021, { fov: 39 })],
  9: [
    K(SHOTS[8].a, [0.95, 1.84, 3.5], [0.22, 1.66, -0.05], 0.0022, { fov: 37, roll: 0.025 }, 0.005),
    K(f(W.nine1) - 1, [0.3, 1.55, 6.0], [0, 1.3, 0.2], 0.0022, { fov: 42 }, 0.004),
  ],
  10: [K(SHOTS[9].a, [0.9, 1.4, 6.3], [-0.15, 1.15, -0.3], 0.0021, { fov: 42 })],
  11: [K(SHOTS[10].a, [-1.7, 1.25, 6.0], [0.25, 1.15, 0.2], 0.0023, { fov: 42 })],
  12: [
    K(SHOTS[11].a, [-2.7, 2.5, 9.8], [0.2, 1.85, -1.2], 0.0016, { fov: 46 }, 0.0035),
    K(f(W.catches) - 2, [0.35, 1.72, 4.6], [0.05, 1.62, -0.05], 0.0024, { fov: 38 }, 0.006),
  ],
  13: [K(SHOTS[12].a, [0.95, 1.7, 6.3], [0.0, 1.45, 0.2], 0.0022, { fov: 42, roll: 0.02 })],
  14: [K(SHOTS[13].a, [0.9, 1.6, 5.6], [0.35, 1.45, 0.2], 0.0022, { fov: 42 }, 0.004)],
  15: [K(SHOTS[14].a, [0.45, 1.6, 5.3], [0.0, 1.35, 0.25], 0.0022, { fov: 42 })],
  16: [K(SHOTS[15].a, [0.3, 1.5, 4.4], [0.25, 1.55, 0.5], 0.0023, { fov: 40, roll: -0.015 })],
  17: [K(SHOTS[16].a, [-2.2, 2.0, 9.2], [0, 4.2, -6.0], 0.0017, { fov: 46 })],
  18: [K(SHOTS[17].a, [1.6, 1.1, 6.4], [-0.3, 0.9, 0], 0.0021, { fov: 44 })],
  19: [K(SHOTS[18].a, [-0.4, 1.55, 4.8], [0.08, 1.42, 0.25], 0.0022, { fov: 42 }, 0.004)],
  20: [
    K(SHOTS[19].a, [0.85, 1.72, 4.85], [0, 1.58, 0], 0.0016, { fov: 40 }, 0.004),
    G(f(W.best), 26, [0.42, 1.7, 4.15], [0, 1.68, 0], 0.0022, { fov: 38 }, 0.005),
  ],
};

const KICKS: [number, number][] = [
  [W.tilts, 0.7], [W.cooed, 1.2], [W.catches, 1.3], [W.vote, 0.6], [W.twelve, 1.2],
  [W.signed, 0.7], [W.statues, 0.8], [W.certificate, 1.1], [W.best, 1.0],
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

// ---------------- lens: DOF ----------------
export type Dof = { f: number; dur?: number; cInf: number };
// one entry per shot: background circle-of-confusion strength (0 = sharp, ~11-16 = soft bokeh)
const INF = [0, 11, 15, 0, 12, 13, 0, 12, 16, 9, 0, 0, 10, 11, 0, 9, 0, 0, 11, 12];
export const DOF: Dof[] = INF.map((cInf, i) => ({ f: SHOTS[i].a, cInf, dur: i ? 14 : 0 }));
export const dofAt = (f2: number) => {
  let i = 0; while (i + 1 < DOF.length && f2 >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f2 - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k };
};
export const FOREGROUND: never[] = [];
