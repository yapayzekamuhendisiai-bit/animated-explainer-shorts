// npm run check
// Renders three frames from every scene in public/plan.json (captions hidden) and compares them.
// STATIC = the picture barely changes during the scene (a slide, a still image, a frozen camera).
// FLAT   = the frame is almost one colour (an empty or unlit scene).
// Exits with code 1 if any scene fails, so the video isn't done until every scene passes.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const MIN_MOTION = Number(process.env.MIN_MOTION ?? 0.02); // mean pixel change between samples (0-1)
const MIN_DETAIL = Number(process.env.MIN_DETAIL ?? 0.05); // pixel spread of the middle frame (0-1)
const only = process.argv[2]; // optional: check a single scene id

const plan = JSON.parse(fs.readFileSync("public/plan.json", "utf8"));
const outDir = path.resolve("out/check");
fs.mkdirSync(outDir, { recursive: true });

console.log("Bundling...");
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const chromiumOptions = { gl: "angle" };
const inputProps = { hideCaptions: true };
const composition = await selectComposition({ serveUrl, id: "Main", inputProps, chromiumOptions });

// Shrink a frame to 72x128 grey pixels with ffmpeg and return the bytes.
const grey = (file) => execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", "scale=72:128,format=gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 20 });
const diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length / 255;
const spread = (a) => {
  const m = a.reduce((s, v) => s + v, 0) / a.length;
  return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length) / 255;
};

let failed = 0;
for (const [n, s] of plan.scenes.entries()) {
  if (only && s.id !== only) continue;
  const f0 = Math.round(s.start * plan.fps), f1 = Math.max(f0 + 1, Math.round(s.end * plan.fps) - 1);
  const frames = [0.15, 0.5, 0.85].map((k) => Math.round(f0 + (f1 - f0) * k));
  const imgs = [];
  for (const [k, frame] of frames.entries()) {
    const output = path.join(outDir, `${String(n + 1).padStart(2, "0")}-${s.id}-${k}.png`);
    await renderStill({ composition, serveUrl, frame, output, imageFormat: "png", inputProps, chromiumOptions, overwrite: true });
    imgs.push(grey(output));
  }
  const motion = Math.max(diff(imgs[0], imgs[1]), diff(imgs[1], imgs[2]));
  const detail = spread(imgs[1]);
  const problems = [];
  if (motion < MIN_MOTION) problems.push(`STATIC (motion ${motion.toFixed(3)} < ${MIN_MOTION}): move the camera or the subject through the whole scene`);
  if (detail < MIN_DETAIL) problems.push(`FLAT (detail ${detail.toFixed(3)} < ${MIN_DETAIL}): the frame is nearly empty; add a subject, depth or light`);
  if (problems.length) failed++;
  console.log(`${problems.length ? "FAIL" : "ok  "}  ${`${n + 1}. ${s.id}`.padEnd(18)} motion ${motion.toFixed(3)}  detail ${detail.toFixed(3)}${problems.length ? "\n      " + problems.join("\n      ") : ""}`);
}
console.log(failed ? `\n${failed} scene(s) failed. Fix them and run npm run check again.` : "\nAll scenes pass. Frames are in out/check/ - look at them too.");
process.exit(failed ? 1 : 0);
