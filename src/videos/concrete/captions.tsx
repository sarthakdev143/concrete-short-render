// Word-by-word captions in the reference format (STYLE_BIBLE): one word at a time,
// white bold sans, thin black outline, lower-middle, hard swap on each word onset.
// Times are word onsets from voice/words.json (seconds); frame f shows the word with s<=f/FPS<e.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FPS } from "./story";

export type Cap = { w: string; s: number; e: number };
// word onsets (s) — mirrors voice/words.json exactly; captions end at 36.48 when the voice ends.
export const CAPTIONS: Cap[] = [
  ["That", .03, .24], ["rancid", .24, .84], ["maggot", .84, 1.28], ["swallowed", 1.28, 1.50],
  ["liquid", 1.50, 2.00], ["concrete", 2.00, 2.58], ["thinking", 2.58, 3.06], ["he'd", 3.06, 3.34],
  ["cheat", 3.34, 3.56], ["death,", 3.56, 3.96], ["but", 4.46, 4.62], ["the", 4.62, 4.74],
  ["dumbass", 4.74, 5.22], ["just", 5.22, 5.40], ["turned", 5.40, 5.70], ["his", 5.70, 5.86],
  ["asshole", 5.86, 6.24], ["stomach", 6.24, 6.60], ["into", 6.60, 6.98], ["a", 6.98, 7.06],
  ["tombstone.", 7.06, 7.66], ["And", 8.18, 8.36], ["now", 8.36, 8.66], ["the", 8.66, 8.84],
  ["sick", 8.84, 9.14], ["prick", 9.14, 9.44], ["sits", 9.44, 9.72], ["bloated", 9.72, 10.16],
  ["with", 10.16, 10.50], ["hardened", 10.50, 10.76], ["sludge", 10.76, 11.42], ["while", 11.42, 11.86],
  ["his", 11.86, 12.00], ["intestines", 12.00, 12.74], ["fuse", 12.74, 13.00], ["into", 13.00, 13.34],
  ["gray", 13.34, 13.74], ["ruin.", 13.74, 14.18], ["The", 14.82, 15.00], ["filthy", 15.00, 15.32],
  ["cockroach", 15.32, 15.98], ["can't", 15.98, 16.32], ["scream", 16.32, 16.64], ["as", 16.64, 16.94],
  ["his", 16.94, 17.02], ["diaphragm", 17.02, 17.72], ["calcifies,", 17.72, 18.22], ["because", 18.72, 18.92],
  ["that", 18.92, 19.10], ["worthless", 19.10, 19.34], ["asshole", 19.34, 20.04], ["didn't", 20.04, 20.38],
  ["achieve", 20.38, 20.64], ["immortality.", 20.64, 20.86], ["He", 21.92, 22.00], ["just", 22.00, 22.12],
  ["became", 22.12, 22.34], ["a", 22.34, 22.52], ["monument", 22.52, 22.94], ["to", 22.94, 23.20],
  ["hubris", 23.20, 23.70], ["poured", 23.70, 24.02], ["in", 24.02, 24.26], ["real", 24.26, 24.52],
  ["time,", 24.52, 25.00], ["leaving", 25.00, 25.76], ["a", 25.76, 25.90], ["petrified", 25.90, 26.48],
  ["cunt", 26.48, 26.92], ["rotting", 26.92, 27.22], ["out", 27.22, 27.66], ["while", 27.66, 27.90],
  ["every", 27.90, 28.26], ["dying", 28.26, 28.62], ["cell", 28.62, 29.00], ["screams", 29.00, 29.78],
  ["giggly", 29.78, 30.30], ["ass", 30.30, 30.56], ["as", 30.56, 30.98], ["the", 30.98, 31.12],
  ["cement", 31.12, 31.42], ["sets", 31.42, 31.78], ["until", 31.78, 32.16], ["his", 32.16, 32.34],
  ["bones", 32.34, 32.64], ["are", 32.64, 32.88], ["just", 32.88, 33.20], ["another", 33.20, 33.44],
  ["layer", 33.44, 33.86], ["of", 33.86, 34.06], ["shit", 34.06, 34.48], ["trapped", 34.48, 34.84],
  ["in", 34.84, 35.14], ["stone.", 35.14, 35.44], ["Forever.", 36.12, 36.48],
].map(([w, s, e]) => ({ w: w as string, s: s as number, e: e as number }));

export const captionAt = (t: number): Cap | null =>
  CAPTIONS.find((c) => t >= c.s && t < c.e) ?? null;

/** Lower-middle word caption. FOREVER gets a bigger, drunken-drenched treatment. */
export const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const cap = captionAt(t);
  if (!cap) return null;
  const isForever = cap.w.toLowerCase().startsWith("forever");
  const pop = 1 + 0.18 * Math.max(0, 1 - Math.min(1, (t - cap.s) / 0.12));
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", pointerEvents: "none" }}>
      <div style={{
        marginBottom: isForever ? 150 : 110,
        fontFamily: "Arial, Helvetica, sans-serif",
        fontWeight: 900,
        fontSize: isForever ? 92 * pop : 64 * pop,
        letterSpacing: isForever ? 2 : 0.5,
        color: "#ffffff",
        WebkitTextStroke: "3px #000000",
        textShadow: isForever ? "0 6px 0 rgba(0,0,0,0.85), 0 0 26px rgba(255,60,40,0.55)" : "0 4px 0 rgba(0,0,0,0.75)",
        transform: isForever ? "rotate(-2deg)" : undefined,
        whiteSpace: "nowrap",
      }}>
        {cap.w}
      </div>
    </AbsoluteFill>
  );
};
