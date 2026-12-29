// Render one frame range via renderStill PNGs (GPU ANGLE path, proven fast/clean),
// log EVERY line to a file so failures keep their message. Usage:
//   node scripts/render-range.mjs <start> <end> [scale] [outdir]
import fs from "node:fs";
import path from "node:path";
if (process.env.REMOTION_TMP) { fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP; }
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const [a, b, scale = "0.6667"] = process.argv.slice(2);
const start = Number(a), end = Number(b);
const dir = process.argv[5] || "out/concrete/frames";
fs.mkdirSync(dir, { recursive: true });
const logPath = path.join(dir, `render_${start}-${end}.log`);
const log = (s) => { const line = `[${new Date().toISOString()}] ${s}`; console.log(line); fs.appendFileSync(logPath, line + "\n"); };
const browserExecutable = process.env.CHROME_PATH || (process.platform === "win32" ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : undefined);
const chromiumOptions = { gl: "angle", args: ["--no-sandbox", "--disable-dev-shm-usage"] };
log(`range ${start}-${end} scale ${scale} dir ${dir}`);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: process.env.COMPOSITION || "BridgeShort", browserExecutable, chromiumOptions });
const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") log(`[${l.type}] ${l.text.slice(0, 400)}`); };
try {
  for (let f = start; f <= end; f++) {
    const out = path.join(dir, `f_${String(f).padStart(4, "0")}.png`);
    if (fs.existsSync(out) && fs.statSync(out).size > 5000) { if (f % 25 === 0) log(`skip ${f}`); continue; }
    const t0 = Date.now();
    await renderStill({ composition, serveUrl, frame: f, output: out, imageFormat: "png", scale: Number(scale),
      browserExecutable, chromiumOptions, timeoutInMilliseconds: 180000, onBrowserLog });
    if (f % 10 === 0 || f === start) log(`frame ${f} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  log(`DONE ${start}-${end}`);
} catch (e) {
  log(`FAILED ${start}-${end}: ${e && e.stack ? e.stack.slice(0, 2000) : String(e)}`);
  process.exit(1);
}
