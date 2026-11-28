// Free voiceover with Kokoro (runs locally, English). Use it when the user has no voice file of their own.
// Reads the "text" of every scene in public/plan.json, speaks them line by line into public/voice.wav,
// and sets each scene's start/end from the generated audio.
// Usage: node scripts/voice.mjs [voice] [speed]   e.g. node scripts/voice.mjs am_michael 1.05
// Voices: af_heart, af_bella, am_michael, am_fenrir, bf_emma, bm_george (and more, see Kokoro docs).
import fs from "node:fs";
import path from "node:path";
import { KokoroTTS } from "kokoro-js";

const root = process.cwd();
const planPath = path.join(root, "public", "plan.json");
const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
const voice = process.argv[2] ?? "af_heart";
const speed = Number(process.argv[3] ?? 1.05);
const GAP = 0.3; // seconds of silence between lines
const LEAD = 0.1; // seconds before the first word of each scene

const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
let sr = 24000;
const parts = [];
let t = 0;
for (const scene of plan.scenes) {
  if (!scene.text) throw new Error(`Scene "${scene.id}" has no "text" to speak`);
  const audio = await tts.generate(scene.text, { voice, speed });
  sr = audio.sampling_rate;
  const lead = new Float32Array(Math.round(LEAD * sr));
  const gap = new Float32Array(Math.round(GAP * sr));
  scene.start = Number(t.toFixed(3));
  parts.push(lead, audio.audio, gap);
  t += (lead.length + audio.audio.length + gap.length) / sr;
  scene.end = Number(t.toFixed(3));
  console.log(`${scene.id}: ${scene.start}s - ${scene.end}s`);
}

// Write 16-bit PCM WAV.
const total = parts.reduce((n, p) => n + p.length, 0);
const buf = Buffer.alloc(44 + total * 2);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + total * 2, 4); buf.write("WAVE", 8);
buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
buf.write("data", 36); buf.writeUInt32LE(total * 2, 40);
let o = 44;
for (const p of parts) for (let i = 0; i < p.length; i++, o += 2) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(p[i] * 32767))), o);
fs.writeFileSync(path.join(root, "public", "voice.wav"), buf);

plan.voice = "voice.wav";
delete plan.captions; // stale now: run `npm run captions` for new word timings
fs.writeFileSync(planPath, JSON.stringify(plan, null, 2));
console.log(`Wrote public/voice.wav (${t.toFixed(1)} s). Next: npm run captions`);
