// Transcribes public/<voice> with whisper.cpp and writes word-level captions into public/plan.json.
// Usage: node scripts/transcribe.mjs [voice file in public/, default from plan.json]
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { installWhisperCpp, downloadWhisperModel, transcribe, toCaptions } from "@remotion/install-whisper-cpp";

const root = process.cwd();
const planPath = path.join(root, "public", "plan.json");
const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));
const voice = process.argv[2] ?? plan.voice;
if (!voice) throw new Error("No voice file: pass one or set \"voice\" in plan.json");

const whisperPath = path.join(root, "whisper.cpp");
await installWhisperCpp({ to: whisperPath, version: "1.5.5" });
const model = process.env.WHISPER_MODEL ?? "small.en";
await downloadWhisperModel({ model, folder: whisperPath });

// whisper.cpp needs 16 kHz mono WAV.
const wav = path.join(root, "out", "voice-16k.wav");
fs.mkdirSync(path.dirname(wav), { recursive: true });
execFileSync("ffmpeg", ["-y", "-v", "error", "-i", path.join(root, "public", voice), "-ar", "16000", "-ac", "1", wav]);

const out = await transcribe({ model, whisperPath, whisperCppVersion: "1.5.5", inputPath: wav, tokenLevelTimestamps: true });
const { captions } = toCaptions({ whisperCppOutput: out });
plan.voice = voice;
plan.captions = captions;
fs.writeFileSync(planPath, JSON.stringify(plan, null, 2));
console.log(`Wrote ${captions.length} caption tokens to public/plan.json`);
