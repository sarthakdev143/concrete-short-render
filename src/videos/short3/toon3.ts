// "The Pigeon Mayor" — new 2D ink cards drawn with the engine's Pen (toon.ts): the pigeon mayor, Greg's campaign
// props, election-night tally board, the first law, the rat, the birth certificate and the flying bread.
// Design space for character cards is 600 x 1000 with the base line (soles) at y = 975, like bodyFront.
import { Pen, INK, SKINS, Outfit } from "../concrete/toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const FONT = "Arial, 'Liberation Sans', Helvetica, sans-serif";
const LIGHT = rad(-120); // same key-light angle as the engine's toon cards

const ellPts = (cx: number, cy: number, rx: number, ry: number, rot = 0): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};
const rotP = ([x, y]: P2, a: number, cx: number, cy: number): P2 => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];

/** bold outlined label centred at x,y */
const T = (p: Pen, s: string, x: number, y: number, size: number, fill: string, align: CanvasTextAlign = "center", stroke = 0, weight = "900") => {
  const g = p.g;
  g.save(); g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = "middle"; g.lineJoin = "round";
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = INK; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y); g.restore();
};
const starPts = (cx: number, cy: number, r: number, n = 5): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < n * 2; i++) { const a = rad(i * (360 / (n * 2)) - 90), rr = i % 2 ? r * 0.45 : r; pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
  return pts;
};

// ============================================================ PIGEON MAYOR ============================================================
export type PigeonPose = "stand" | "run" | "catch";
export type PigeonOpts = { pose?: PigeonPose; tilt?: number; coo?: number; lid?: number; happy?: boolean; sash?: boolean; seed?: number };

const SLATE = "#8fa6bf", SLATE_D = "#5c7290", WING = "#748ca8", WING_D = "#4a6080", BAR = "#33455d";
const IRID_A = "#3fae8a", IRID_B = "#7d63c4", IRID_C = "#3ec0c0";
const BEAK = "#f08a4a", BEAK_D = "#d96b3c", CERE = "#f7f2e8", FOOT = "#e07a5f", GOLD = "#f2c34b", GOLD_L = "#ffe58a", GOLD_D = "#c9921f";

export const pigeon = (p: Pen, o: PigeonOpts = {}) => {
  const { pose = "stand", tilt = 0, coo = 0, lid = 0, happy = false, sash = false, seed = 5 } = o;
  const run = pose === "run", catchP = pose === "catch";

  // -------- legs --------
  if (run) {
    p.stroke([[318, 856], [372, 902], [404, 950]], 17, INK); p.stroke([[318, 856], [372, 902], [404, 950]], 11, FOOT);
    p.stroke([[282, 856], [238, 900], [196, 940]], 17, INK); p.stroke([[282, 856], [238, 900], [196, 940]], 11, FOOT);
    p.stroke([[404, 950], [436, 962]], 15, INK); p.stroke([[404, 950], [436, 962]], 9, FOOT);
    for (const [x, y] of [[196, 940], [240, 942], [420, 958]] as const) { p.stroke([[x, y], [x - 16, y + 12]], 12, INK); p.stroke([[x, y], [x - 16, y + 12]], 7, FOOT); }
  } else {
    for (const [lx, fy] of [[272, 962], [338, 962]] as const) {
      const lx2 = lx + (lx < 300 ? -6 : 6);
      p.stroke([[lx, 850], [lx2, fy]], 22, INK); p.stroke([[lx, 850], [lx2, fy]], 14, FOOT);
      for (const dx of [-34, 0, 34] as const) {
        p.stroke([[lx2, fy], [lx2 + dx, fy + 11 + (dx === 0 ? 3 : 0)]], 16, INK);
        p.stroke([[lx2, fy], [lx2 + dx, fy + 11 + (dx === 0 ? 3 : 0)]], 9, FOOT);
      }
    }
  }

  // -------- body group (leaning forward when running) --------
  const lean = run ? -8 : 0;
  p.rot = lean ? [rad(lean), 300, 900] : null;

  // tail fan (streams out behind)
  const tail: P2[] = run
    ? [[214, 760], [90, 792], [24, 812], [70, 842], [136, 838], [120, 872], [236, 852]]
    : [[206, 778], [104, 832], [34, 892], [92, 908], [132, 892], [116, 926], [222, 878]];
  p.shadedFill(tail, "#526885", "#35475e", LIGHT, 120, 0.4);
  p.poly(tail, null, 9);
  p.stroke([[160, 822], [104, 880]], 5, "#283748"); p.stroke([[182, 838], [128, 898]], 5, "#283748");

  // body
  const body = ellPts(308, 682, 182, 162);
  p.shadedFill(body, SLATE, SLATE_D, LIGHT, 182, 0.5);
  p.clip(body, () => {
    p.shadedFill(ellPts(350, 744, 132, 118), "#cfdce8", "#a4b8cc", LIGHT, 132, 0.4);
  });
  p.poly(body, null, 9);

  // folded wing
  const wpts = ellPts(216, 722, 100, 126, -14);
  p.shadedFill(wpts, WING, WING_D, LIGHT, 112, 0.45);
  p.clip(wpts, () => {
    p.stroke([[130, 778], [214, 806], [318, 786]], 22, BAR);
    p.stroke([[130, 826], [218, 852], [322, 830]], 22, BAR);
  });
  p.poly(wpts, null, 9);

  // sash (finale) over body + wing
  if (sash) {
    p.band([[176, 604], [436, 806]], GOLD, 26, 5);
    p.band([[176, 604], [436, 806]], "#d94d45", 40, 6);
    p.stroke([[176, 604], [436, 806]], 6, "#fbf6e8");
    p.ell(252, 660, 30, 30, GOLD, 7); p.poly(starPts(252, 660, 19), GOLD_L, 4);
  }

  // iridescent neck
  const neck = ellPts(322, 548 + 4 * coo, 106 + 4 * coo, 82 + 6 * coo);
  p.shadedFill(neck, IRID_A, "#2a7d70", LIGHT, 106, 0.45);
  p.clip(neck, () => {
    p.ell(280, 548, 36, 92, IRID_B, 0);
    p.ell(372, 554, 32, 78, IRID_C, 0);
    p.ell(326, 520, 26, 40, "#63d6a8", 0);
  });
  p.poly(neck, null, 9);

  // chain of office + medallion
  const chain: P2[] = [];
  for (let i = 0; i <= 14; i++) { const u = i / 14; chain.push([230 + 190 * u, 590 + 76 * Math.sin(Math.PI * u)]); }
  p.line(chain, GOLD, 15);
  p.stroke(chain.map(([x, y]): P2 => [x, y - 3]), 4, GOLD_L);
  p.ell(330, 672, 48, 48, GOLD_D, 11);
  p.ell(330, 672, 40, 40, GOLD, 5);
  p.poly(starPts(330, 672, 26), GOLD_L, 4);

  // spread wings for the catch
  if (catchP) {
    const lw: P2[] = [[214, 592], [118, 540], [30, 452], [12, 412], [56, 402], [120, 428], [176, 470], [246, 548]];
    const rw: P2[] = [[404, 592], [500, 540], [588, 452], [606, 412], [562, 402], [498, 428], [442, 470], [372, 548]];
    for (const [w, side] of [[lw, -1], [rw, 1]] as const) {
      p.shadedFill(w, WING, WING_D, LIGHT, 120, 0.4);
      p.clip(w, () => {
        p.stroke([[300 + side * 60, 520], [300 + side * 170, 470], [300 + side * 250, 430]], 20, BAR);
      });
      p.poly(w, null, 9);
    }
  }

  // -------- head group (head tilt about the top of the neck) --------
  const pivot = run ? rotP([322, 556], rad(lean), 300, 900) : ([322, 556] as P2);
  p.rot = [rad(lean + tilt), pivot[0], pivot[1]];
  const hx = 338, hy = 446;
  const head = ellPts(hx, hy, 90, 86);
  p.shadedFill(head, "#a9bed4", "#6d84a0", LIGHT, 90, 0.5);
  p.poly(head, null, 9);
  // cheek sheen
  p.clip(head, () => { p.ell(hx - 26, hy - 30, 40, 26, "#c8d7e6", 0); });

  // lower + upper beak (opens on the coo)
  const open = Math.max(0, Math.min(1, coo));
  const beakL: P2[] = [[406, 470], [468, 470 + 26 * open], [410, 496 + 12 * open]];
  p.poly(beakL, BEAK_D, 8);
  const beakU: P2[] = [[400, 438], [490, 462], [408, 474]];
  p.poly(beakU, BEAK, 8);

  // white cere at the top of the beak
  p.ell(408, 428, 31, 19, CERE, 8);

  // eye
  const ex = 364, ey = 426;
  if (happy) {
    p.arc(ex, ey + 3, 21, 17, 200, 340, 9, INK);
  } else {
    p.ell(ex, ey, 22, 22, "#f08a2c", 7);
    p.dot(ex + 1, ey + 1, 11, INK);
    p.dot(ex - 6, ey - 6, 4.5, "#ffffff");
    if (lid > 0.05) {
      const yb = ey + 22 - 44 * lid;
      const lp: P2[] = [[ex - 24, ey - 24], [ex + 24, ey - 24], [ex + 24, yb]];
      for (let i = 1; i <= 8; i++) { const u = i / 8; lp.push([ex + 24 - 48 * u, yb + 5 * Math.sin(Math.PI * u)]); }
      lp.push([ex - 24, ey - 24]);
      p.poly(lp, "#a9bed4", 0);
      p.stroke(lp.slice(2, 11), 7, INK);
    }
  }
  p.rot = null;
  void seed;
};

// ============================================================ GREG ============================================================
export const GREG: Outfit = { jacket: "#2f6fb5", pants: "#243352", boots: "#2a1d16", hat: "hair", hair: "#3a2a1e", skin: SKINS[1], buttons: "#f2c34b" };

// ============================================================ CAMPAIGN POSTER ============================================================
/** 600 x 800 poster: "GREG / FOR MAYOR" with a neat-haircut portrait */
export const fxPoster = (p: Pen) => {
  p.poly([[50, 40], [550, 40], [550, 760], [50, 760]], "#fbf4e0", 12);
  p.poly([[70, 200], [530, 200], [530, 300], [70, 300]], null, 4);
  // header
  p.poly([[62, 52], [538, 52], [538, 196], [62, 196]], "#24344d", 8);
  T(p, "GREG", 300, 126, 116, "#fbf4e0");
  // portrait: neat hair, suit, red tie
  p.poly([[120, 620], [150, 500], [240, 460], [360, 460], [450, 500], [480, 620]], "#2f6fb5", 10); // shoulders
  p.poly([[262, 462], [338, 462], [318, 560], [282, 560]], "#fbf4e0", 0); // shirt V
  p.poly([[292, 476], [308, 476], [316, 560], [300, 580], [284, 560]], "#d94d45", 6); // tie
  p.ell(300, 380, 92, 100, "#ffd9b8", 10); // head
  // perfect haircut: neat swoop with a side part
  p.poly([[208, 366], [212, 312], [248, 276], [316, 268], [378, 286], [394, 322], [384, 366], [356, 336], [300, 322], [246, 338]], "#3a2a1e", 10);
  p.stroke([[300, 270], [292, 318]], 6, "#6b5236");
  // face
  p.dot(272, 388, 9, INK); p.dot(330, 388, 9, INK);
  p.arc(300, 414, 34, 24, 25, 155, 9, INK);
  // bottom band
  p.poly([[62, 640], [538, 640], [538, 748], [62, 748]], "#2f6fb5", 8);
  T(p, "FOR MAYOR", 300, 694, 62, "#ffffff");
  // little gold stars in the corners
  p.poly(starPts(110, 228, 22), "#f2c34b", 6); p.poly(starPts(490, 228, 22), "#f2c34b", 6);
};

// ============================================================ NO RIBBON CUTTINGS ============================================================
/** 520 x 420: a ribbon + scissors under a red prohibition sign */
export const fxRibbonX = (p: Pen) => {
  // ribbon
  p.band([[40, 210], [250, 186], [470, 196]], "#2f6fb5", 46, 9);
  p.poly([[120, 150], [60, 110], [70, 180]], "#2f6fb5", 8);
  p.poly([[120, 196], [56, 252], [92, 286]], "#2f6fb5", 8);
  p.ell(130, 178, 34, 34, "#2f6fb5", 9);
  // scissors
  p.band([[450, 140], [300, 236]], "#d9dde0", 15, 7); p.band([[450, 250], [300, 186]], "#d9dde0", 15, 7);
  p.ell(462, 132, 24, 24, "#f08a2c", 8); p.ell(462, 258, 24, 24, "#f08a2c", 8);
  p.dot(370, 206, 9, "#6b6f78");
  // prohibition sign on top
  p.ell(260, 210, 158, 158, "rgba(255,255,255,0.22)", 0);
  p.ell(260, 210, 158, 158, null, 26); p.g.strokeStyle = "#e0453c"; p.g.lineWidth = 26; p.path(ellPts(260, 210, 158, 158), true); p.g.stroke();
  p.g.lineCap = "round"; p.g.strokeStyle = "#e0453c"; p.g.lineWidth = 30; p.g.beginPath(); p.g.moveTo(150, 100); p.g.lineTo(370, 320); p.g.stroke();
};

// ============================================================ 10-POINT PLAN ============================================================
/** 620 x 860 parchment scroll; open 0..1 reveals the ten checklist rows */
export const fxPlan = (p: Pen, open: number) => {
  const roll = (y: number, h: number) => {
    p.poly([[44, y], [576, y], [576, y + h], [300, y + h + 8], [44, y + h]], "#d9b877", 10);
    p.ell(60, y + h / 2, 22, h / 2, "#a97f45", 9); p.ell(560, y + h / 2, 22, h / 2, "#a97f45", 9);
    p.stroke([[80, y + 14], [520, y + 14]], 5, "#f0d7a4");
  };
  p.poly([[76, 100], [544, 100], [544, 768], [76, 768]], "#f7ecd2", 12);
  p.poly([[92, 116], [528, 116], [528, 752], [92, 752]], null, 4);
  T(p, "GREG'S", 310, 160, 54, "#24344d");
  T(p, "10-POINT PLAN", 310, 224, 58, "#d94d45");
  p.stroke([[130, 262], [490, 262]], 7, "#24344d");
  const rows = 10;
  for (let i = 0; i < rows; i++) {
    if (open * rows < i + 0.35) break;
    const y = 312 + i * 44;
    p.poly([[122, y - 15], [152, y - 15], [152, y + 15], [122, y + 15]], "#ffffff", 6);
    p.stroke([[128, y + 1], [136, y + 10], [150, y - 9]], 6, "#2f9a55");
    p.ell(186, y, 15, 15, i % 2 ? "#2f6fb5" : "#d94d45", 5);
    T(p, String(i + 1), 186, y + 1, 22, "#ffffff");
    p.band([[214, y], [214 + 150 + ((i * 37) % 60), y]], "#8f8a80", 10, 0);
    p.band([[400 + ((i * 37) % 60), y], [510, y]], "#b9b2a4", 10, 0);
  }
  roll(56, 62); roll(744, 62);
};

// ============================================================ ZERO CHANCE ============================================================
/** 520 x 460 badge: "0% CHANCE" */
export const fxZero = (p: Pen) => {
  p.ell(260, 190, 200, 170, "#fbf4e0", 12);
  p.ell(260, 190, 172, 142, null, 5);
  T(p, "0%", 260, 190, 180, "#d94d45", "center", 14);
  p.poly([[60, 288], [460, 288], [440, 388], [80, 388]], "#d94d45", 11);
  T(p, "CHANCE", 260, 340, 66, "#ffffff");
  p.poly(starPts(84, 84, 24), "#f2c34b", 6); p.poly(starPts(436, 84, 24), "#f2c34b", 6);
};

// ============================================================ PROMISE PLACARDS ============================================================
/** 460 x 430 handheld sign: kind 0 = LOWER TAXES (red arrow), kind 1 = FREE PARKING (P disc) */
export const fxPlacard = (p: Pen, kind: 0 | 1) => {
  p.band([[230, 424], [230, 300]], "#a9793f", 24, 8);
  if (kind === 0) {
    p.poly([[30, 50], [430, 50], [430, 318], [30, 318]], "#fbf4e0", 12);
    p.poly([[44, 64], [416, 64], [416, 304], [44, 304]], null, 4);
    // down arrow
    p.poly([[92, 108], [146, 108], [146, 188], [184, 188], [119, 276], [54, 188], [92, 188]], "#d94d45", 9);
    T(p, "LOWER", 310, 132, 60, "#24344d");
    T(p, "TAXES", 310, 222, 60, "#24344d");
    T(p, "%", 310, 282, 40, "#d94d45");
  } else {
    p.poly([[30, 50], [430, 50], [430, 318], [30, 318]], "#2f6fb5", 12);
    p.poly([[44, 64], [416, 64], [416, 304], [44, 304]], null, 4);
    p.ell(110, 184, 54, 54, "#ffffff", 9);
    T(p, "P", 110, 190, 74, "#2f6fb5");
    T(p, "FREE", 290, 130, 64, "#ffffff");
    T(p, "PARKING", 290, 222, 50, "#ffe58a");
    p.poly(starPts(110, 276, 16), "#ffe58a", 5);
  }
};

// ============================================================ EMPTY PROMISE BUBBLE ============================================================
/** 520 x 390 speech bubble with nothing in it */
export const fxBubble = (p: Pen) => {
  p.poly([[150, 300], [118, 372], [224, 308]], "#ffffff", 11);
  p.ell(262, 178, 208, 132, "#ffffff", 11);
  p.ell(100, 132, 34, 26, "#ffffff", 0);
  // re-stroke the bubble outline cleanly (the white cover hides the tail joint)
  p.g.fillStyle = "#ffffff"; p.g.beginPath(); p.path(ellPts(262, 178, 198, 122), true); p.g.fill();
  p.g.strokeStyle = INK; p.g.lineWidth = 11; p.path(ellPts(262, 178, 208, 132), true); p.g.stroke();
  // a tiny fly buzzing around the empty bubble (it really is empty)
  p.ell(360, 112, 6, 6, INK, 0); p.ell(352, 104, 8, 4, "rgba(255,255,255,0)", 0);
  p.stroke([[354, 108], [344, 100]], 3, INK); p.stroke([[366, 108], [376, 100]], 3, INK);
};

// ============================================================ COO / HEARTS / TEARS ============================================================
/** 520 x 420 sound arcs pulsing right from the beak at left; t 0..1 loop */
export const fxCoo = (p: Pen, t: number) => {
  const cx = 30, cy = 210;
  for (let k = 0; k < 3; k++) {
    const age = (t * 1.5 + k / 3) % 1, r = 70 + 290 * age, a = 1 - age * 0.55;
    const pts: P2[] = [];
    for (let i = 0; i <= 16; i++) { const d = rad(-42 + (84 * i) / 16); pts.push([cx + r * Math.cos(d), cy + r * Math.sin(d)]); }
    p.g.lineCap = "round"; p.g.globalAlpha = a;
    p.stroke(pts, 42, INK); p.stroke(pts, 24, k % 2 ? "#7fe0c8" : "#e9fff8");
    p.g.globalAlpha = 1;
  }
  // two tiny hearts riding the sound
  for (let k = 0; k < 2; k++) {
    const age = (t * 1.1 + k * 0.5) % 1, hxp = 300 + 90 * k + 30 * Math.sin(age * 6), hyp = 170 - 120 * age - 40 * k;
    heart(p, hxp, hyp, 22 - 6 * k, k ? "#ff8fa3" : "#e65367");
  }
};

const heart = (p: Pen, cx: number, cy: number, r: number, col = "#e65367") => {
  const pts: P2[] = [];
  for (let i = 0; i < 26; i++) {
    const u = (i / 26) * Math.PI * 2;
    const x = 16 * Math.sin(u) ** 3, y = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u));
    pts.push([cx + (x * r) / 16, cy + (y * r) / 16]);
  }
  p.poly(pts, col, Math.max(4, r * 0.28));
};

/** 500 x 620 rising hearts; t 0..1 */
export const fxHearts = (p: Pen, t: number, n = 7) => {
  const cols = ["#e65367", "#ff8fa3", "#f2c34b", "#ff6b7a"];
  for (let i = 0; i < n; i++) {
    const off = (i * 0.137) % 1, u = (t * 0.9 + off) % 1;
    const x = 250 + Math.sin((i * 1.7 + u * 3) * 2.1) * (70 + 30 * (i % 3)), y = 590 - 520 * u, r = 20 + 12 * ((i * 3) % 3);
    p.g.globalAlpha = Math.min(1, 4 * (1 - u));
    heart(p, x, y, r, cols[i % 4]);
    p.g.globalAlpha = 1;
  }
};

/** 520 x 560: hearts above + falling tears for the weeping crowd; t 0..1 */
export const fxWeep = (p: Pen, t: number) => {
  const cols = ["#e65367", "#ff8fa3", "#f2c34b"];
  for (let i = 0; i < 4; i++) {
    const u = (t * 1.4 + i * 0.27) % 1;
    p.g.globalAlpha = Math.min(1, 3 * (1 - u));
    heart(p, 90 + i * 110 + 18 * Math.sin(u * 7), 90 - 60 * u, 26, cols[i % 3]);
    p.g.globalAlpha = 1;
  }
  // falling tears
  for (let i = 0; i < 8; i++) {
    const u = (t * 1.9 + i * 0.19) % 1, x = 40 + i * 60 + 10 * Math.sin(u * 5 + i), y = 200 + 330 * u;
    p.g.globalAlpha = Math.min(1, 3.5 * (1 - u));
    p.poly([[x, y - 26], [x + 15, y + 2], [x, y + 16], [x - 15, y + 2]], "#8fd4ff", 8);
    p.g.globalAlpha = 1;
  }
};

// ============================================================ BREAD ============================================================
/** 340 x 230 golden loaf */
export const fxBread = (p: Pen) => {
  p.shadedFill(ellPts(170, 128, 140, 82), "#e2a24c", "#b8762e", LIGHT, 140, 0.45);
  p.clip(ellPts(170, 128, 140, 82), () => {
    p.ell(170, 96, 112, 46, "#f2c06a", 0);
    for (const dx of [-62, 0, 62]) {
      const x = 170 + dx;
      p.stroke([[x - 30, 108], [x + 22, 86]], 15, "#9a5f20");
      p.stroke([[x - 26, 112], [x + 26, 90]], 6, "#fbe3b0");
    }
    for (const [dx, dy] of [[-96, 128], [-50, 168], [40, 176], [98, 136], [6, 146]] as const) p.dot(170 + dx, 128 + dy, 4, "#f7e2b8");
  });
  p.poly(ellPts(170, 128, 140, 82), null, 11);
};

/** 560 x 280 trail of crumbs; u 0..1 reveals them left to right */
export const fxCrumbs = (p: Pen, u: number) => {
  const n = 16;
  for (let i = 0; i < n; i++) {
    if (u * n < i + 0.4) break;
    const x = 40 + i * 31, y = 190 - 66 * Math.sin((i / (n - 1)) * Math.PI * 0.9) + 16 * Math.sin(i * 1.9);
    const r = 7 + ((i * 7) % 9);
    p.poly(ellPts(x, y, r * 1.25, r, (i * 23) % 40 - 20), i % 3 ? "#e2a24c" : "#c9873a", 5);
  }
};

// ============================================================ ELECTION NIGHT TALLY BOARD ============================================================
/** 760 x 900 board; greg/pigeon are vote counts, pigeon ∈ [0, 912] */
export const fxTally = (p: Pen, greg: number, pigeon: number) => {
  p.poly([[18, 18], [742, 18], [742, 882], [18, 882]], "#7a5232", 14);
  p.poly([[56, 56], [704, 56], [704, 844], [56, 844]], "#22344e", 10);
  p.poly([[68, 68], [692, 68], [692, 832], [68, 832]], null, 4);
  T(p, "ELECTION NIGHT", 380, 136, 58, "#fbf6e8");
  p.stroke([[120, 186], [640, 186]], 8, "#f2c34b");
  // Greg row
  T(p, "GREG", 110, 262, 62, "#dbe7ff", "left");
  T(p, String(greg), 656, 260, 78, "#ffffff", "right", 10);
  p.poly([[106, 304], [660, 304], [660, 356], [106, 356]], "#16253a", 7);
  if (greg > 0) p.poly([[106, 304], [106 + Math.max(18, (554 * greg) / 912), 304], [106 + Math.max(18, (554 * greg) / 912), 356], [106, 356]], "#e65347", 0);
  // Pigeon row
  T(p, "PIGEON", 110, 508, 66, "#ffd84a", "left", 10);
  T(p, String(Math.round(pigeon)), 656, 506, 88, "#ffe58a", "right", 12);
  p.poly([[106, 552], [660, 552], [660, 612], [106, 612]], "#16253a", 7);
  const pw = pigeon <= 0 ? 0 : Math.max(22, (554 * pigeon) / 912);
  if (pw > 0) {
    p.poly([[106, 552], [106 + pw, 552], [106 + pw, 612], [106, 612]], "#f2c34b", 0);
    p.poly(starPts(Math.min(640, 106 + pw + 4), 582, 26), "#ffe58a", 7);
  }
  // plaque
  p.poly([[190, 700], [570, 700], [570, 786], [190, 786]], "#f2c34b", 9);
  T(p, "MAYORAL ELECTION", 380, 744, 38, "#24344d");
};

// ============================================================ FIRST LAW DOCUMENT ============================================================
/** 640 x 860 parchment; sig/l1/l2/l3 are 0/1 reveals */
export const fxLawDoc = (p: Pen, sig: number, l1: number, l2: number, l3: number) => {
  p.poly([[50, 38], [590, 38], [590, 822], [50, 822]], "#fbf4e0", 13);
  p.poly([[70, 58], [570, 58], [570, 802], [70, 802]], null, 4);
  T(p, "FIRST LAW", 320, 128, 82, "#24344d");
  T(p, "BY ORDER OF THE MAYOR", 320, 196, 30, "#8a6a44");
  p.stroke([[100, 230], [540, 230]], 6, "#24344d");
  const line = (y: number, num: string, txt: string, on: number) => {
    if (on < 0.5) return;
    p.ell(112, y, 28, 28, "#24344d", 7);
    T(p, num, 112, y + 2, 34, "#ffe58a");
    T(p, txt, 156, y, 52, "#24344d", "left");
    p.ell(560, y, 26, 26, "#2f9a55", 7);
    p.stroke([[546, y + 1], [556, y + 12], [576, y - 11]], 8, "#ffffff");
  };
  line(304, "1", "LOWER TAXES", l1);
  line(412, "2", "CLEAN STREETS", l2);
  line(520, "3", "NO STATUES", l3);
  // tiny statue + prohibition sign for line 3
  if (l3 > 0.5) {
    p.poly([[536, 668], [584, 668], [584, 686], [536, 686]], "#9a9aa6", 6);
    p.poly([[548, 686], [572, 686], [576, 636], [560, 612], [544, 636]], "#b7bcc6", 6);
    p.ell(560, 604, 14, 14, "#b7bcc6", 6);
    p.g.strokeStyle = "#e0453c"; p.g.lineWidth = 13; p.path(ellPts(560, 640, 66, 66), true); p.g.stroke();
    p.g.lineCap = "round"; p.g.lineWidth = 14; p.g.beginPath(); p.g.moveTo(512, 592); p.g.lineTo(608, 688); p.g.stroke();
  }
  // signature
  T(p, "Signed:", 110, 722, 34, "#6b5a44", "left");
  p.stroke([[104, 766], [430, 766]], 5, "#6b5a44");
  if (sig > 0.5) {
    // pigeon footprint signature
    p.ell(330, 752, 26, 20, "#24344d", 0, 0, 360, -12);
    p.line([[318, 744], [290, 718]], "#24344d", 10, false);
    p.line([[332, 738], [330, 704]], "#24344d", 10, false);
    p.line([[346, 742], [372, 712]], "#24344d", 10, false);
    p.line([[350, 760], [392, 752]], "#24344d", 8, false);
  }
  // wax seal
  p.ell(516, 728, 52, 52, "#d94d45", 10); p.ell(516, 728, 38, 38, null, 5);
  p.poly(starPts(516, 728, 24), "#ffd1b0", 5);
};

// ============================================================ 14 YEARS BANNER ============================================================
/** 760 x 340 ribbon banner "14 YEARS" */
export const fxBanner = (p: Pen) => {
  p.poly([[32, 108], [150, 108], [150, 286], [32, 286], [74, 200]], "#d9953f", 11);
  p.poly([[610, 108], [728, 108], [686, 200], [728, 286], [610, 286]], "#d9953f", 11);
  p.poly([[150, 76], [610, 76], [610, 264], [150, 264]], "#f2c34b", 12);
  p.poly([[168, 94], [592, 94], [592, 246], [168, 246]], null, 4);
  T(p, "14 YEARS", 380, 172, 112, "#24344d", "center", 0);
  p.poly(starPts(112, 160, 22), "#ffe58a", 6); p.poly(starPts(648, 160, 22), "#ffe58a", 6);
};

// ============================================================ THE RAT ============================================================
/** 560 x 450 sneaking rat with a bindle and "SHHH" */
export const fxRat = (p: Pen, step: number) => {
  const bob = 6 * Math.sin(step * Math.PI * 2);
  // tail
  p.line([[330, 330 + bob], [430, 340 + bob], [474, 282 + bob], [502, 250 + bob * 0.5]], "#f0a3a3", 15);
  // bindle
  p.band([[236, 300 + bob], [432, 112 + bob]], "#a9793f", 16, 7);
  p.poly([[418, 40 + bob], [478, 52 + bob], [500, 112 + bob], [470, 160 + bob], [410, 156 + bob], [376, 102 + bob]], "#d94d45", 10);
  p.g.fillStyle = "#fbf4e0"; for (const [dx, dy] of [[-22, 18], [8, 36], [24, 0], [-4, 66], [28, 78]] as const) { p.g.beginPath(); p.g.arc(438 + dx, 98 + bob + dy, 7, 0, 7); p.g.fill(); }
  p.ell(420, 96 + bob, 18, 14, "#a9793f", 7);
  // legs (tiptoe stride)
  for (const [x, y, dx] of [[214, 372, -26], [300, 376, -18], [346, 372, 24], [270, 378, 30]] as const) {
    p.band([[x, y + bob], [x + dx, y + 44 + bob * 0.4]], "#7c7c88", 16, 7);
    p.band([[x + dx - 10, y + 46 + bob * 0.4], [x + dx + 14, y + 46 + bob * 0.4]], "#c98f96", 11, 6);
  }
  // body
  const body = ellPts(262, 306 + bob, 152, 92);
  p.shadedFill(body, "#9a9aa6", "#6a6a78", LIGHT, 152, 0.45);
  p.clip(body, () => { p.ell(292, 344 + bob, 110, 56, "#c9c9d2", 0); });
  p.poly(body, null, 10);
  // head (pointed snout left)
  const head: P2[] = [[130, 250 + bob], [56, 296 + bob], [130, 344 + bob], [196, 334 + bob], [212, 260 + bob]];
  p.shadedFill(head, "#9a9aa6", "#6a6a78", LIGHT, 80, 0.4);
  p.clip(head, () => p.ell(150, 322 + bob, 46, 24, "#c9c9d2", 0));
  p.poly(head, null, 10);
  p.ell(58, 298 + bob, 13, 11, "#f0a3a3", 7); // nose
  // ear
  p.ell(178, 236 + bob, 34, 34, "#9a9aa6", 9); p.ell(180, 238 + bob, 19, 19, "#f0a3a3", 0);
  // eye + sly brow
  p.ell(128, 282 + bob, 13, 13, INK, 0); p.dot(124, 278 + bob, 4, "#ffffff");
  p.stroke([[102, 258 + bob], [156, 268 + bob]], 8, INK);
  // whiskers
  for (const dy of [-12, 6, 22]) p.stroke([[74, 304 + bob], [22, 292 + bob + dy]], 4, INK);
  // SHHH
  T(p, "SHHH", 440, 262 + bob, 56, "#ffffff", "center", 12);
  void p.rot;
};

// ============================================================ BIRTH CERTIFICATE ============================================================
/** 640 x 820 form with a pigeon silhouette photo box and a slamming "NO RECORD" stamp (0..1) */
export const fxCertificate = (p: Pen, stamp: number) => {
  p.poly([[50, 38], [590, 38], [590, 822], [50, 822]], "#fbf4e0", 13);
  p.poly([[72, 60], [568, 60], [568, 800], [72, 800]], null, 4);
  T(p, "CERTIFICATE", 320, 112, 56, "#24344d");
  T(p, "OF BIRTH", 320, 164, 56, "#24344d");
  // photo box
  p.poly([[210, 196], [430, 196], [430, 404], [210, 404]], "#dfe8f0", 10);
  p.ell(318, 332, 62, 46, "#8fa6bf", 0); // body
  p.ell(350, 274, 30, 28, "#8fa6bf", 0); // head
  p.poly([[376, 270], [412, 280], [376, 290]], "#f08a4a", 0); // beak
  p.poly([[300, 340], [240, 372], [300, 376]], "#5c7290", 0); // wing
  T(p, "?", 330, 292, 170, "#d94d45", "center", 16);
  // form rows
  for (const [i, lab] of ["NAME:", "SPECIES:", "MOTHER:", "FATHER:"].entries()) {
    const y = 458 + i * 58;
    T(p, lab, 96, y, 34, "#6b5a44", "left");
    p.stroke([[250, y + 14], [552, y + 14]], 5, "#8a7a5c");
  }
  T(p, "???", 300, 462, 36, "#24344d", "left");
  // stamp
  if (stamp > 0.02) {
    const s = 1 + 0.85 * (1 - Math.min(1, stamp * 3));
    const g = p.g;
    g.save(); g.translate(330, 706); g.rotate(rad(-13)); g.scale(s, s);
    g.strokeStyle = "rgba(217,77,69,0.92)"; g.lineWidth = 10; g.strokeRect(-230, -74, 460, 148);
    g.lineWidth = 4; g.strokeRect(-214, -58, 428, 116);
    g.fillStyle = "rgba(217,77,69,0.92)"; g.font = `900 86px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("NO RECORD", 0, 4);
    g.restore();
  }
};

// ============================================================ NO SPEECHES: crossed-out microphone ============================================================
/** 520 x 460: stage mic (capsule + grille + stem) under a red prohibition sign */
export const fxMicX = (p: Pen) => {
  // stem + base
  p.band([[260, 300], [260, 384]], "#5b6472", 20, 8);
  p.band([[196, 392], [324, 392]], "#5b6472", 22, 8);
  // capsule
  p.poly([[196, 96], [324, 96], [324, 280], [196, 280]], "#d9dde0", 11);
  for (let i = 0; i < 5; i++) p.stroke([[210, 128 + i * 28], [310, 128 + i * 28]], 7, "#8b94a0");
  p.poly([[196, 96], [324, 96], [324, 134], [196, 134]], "#8b94a0", 11);
  p.stroke([[196, 250], [324, 250]], 6, "#8b94a0");
  // prohibition ring + slash
  p.g.strokeStyle = "#e0453c"; p.g.lineWidth = 28; p.path(ellPts(260, 210, 200, 190), true); p.g.stroke();
  p.g.lineCap = "round"; p.g.lineWidth = 32; p.g.beginPath(); p.g.moveTo(122, 76); p.g.lineTo(398, 344); p.g.stroke();
};

// ============================================================ "OFFICE" DOOR (pigeon is not running for it) ============================================================
/** 440 x 580: paneled wooden door with a brass plate reading OFFICE */
export const fxOffice = (p: Pen) => {
  p.poly([[36, 26], [404, 26], [404, 570], [36, 570]], "#7a5232", 13);
  p.poly([[58, 48], [382, 48], [382, 560], [58, 560]], "#a0683c", 8);
  for (const [y0, y1] of [[74, 230], [262, 520]] as const) {
    p.poly([[86, y0], [354, y0], [354, y1], [86, y1]], null, 6);
    p.poly([[100, y0 + 14], [340, y0 + 14], [340, y1 - 14], [100, y1 - 14]], "#8a5a33", 0);
  }
  p.ell(352, 318, 16, 16, "#f2c34b", 6);
  p.poly([[110, 62], [330, 62], [330, 150], [110, 150]], "#f2c34b", 8);
  T(p, "OFFICE", 220, 107, 52, "#24344d");
};