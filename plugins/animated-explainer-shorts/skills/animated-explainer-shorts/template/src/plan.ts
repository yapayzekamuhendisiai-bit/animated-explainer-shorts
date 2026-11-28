// The whole video is described by public/plan.json:
// format, optional voice file, scenes with start/end times (seconds) and optional captions.
import type { Caption } from "@remotion/captions";

export type Scene = {
  id: string; // which component draws it (see scenes/index.ts)
  start: number; // seconds
  end: number; // seconds
  text?: string; // the spoken line, for reference and on-screen use
  props?: Record<string, unknown>;
};

export type Plan = {
  fps: number;
  width: number;
  height: number;
  voice?: string; // file in public/, e.g. "voice.mp3"
  captions?: Caption[];
  scenes: Scene[];
};

export const sec = (s: number, fps: number) => Math.round(s * fps);
