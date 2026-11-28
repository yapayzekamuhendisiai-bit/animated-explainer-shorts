import React from "react";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { easeInOut, smoothNoise } from "./noise";

export type Vec3 = [number, number, number];

// One camera key: at `at` seconds (scene time) the camera is at `pos`, looking at `look`.
export type CamKey = { at: number; pos: Vec3; look: Vec3; fov?: number };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const catmull = (p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, t: number): Vec3 => {
  const t2 = t * t, t3 = t2 * t;
  return [0, 1, 2].map((i) => 0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3)) as Vec3;
};

// Camera state at time t. Between keys the move eases in and out; the path through several
// keys is a smooth curve (no sharp corners).
export function cameraAt(keys: CamKey[], t: number) {
  if (keys.length === 0) throw new Error("CameraRig needs at least one key");
  const first = keys[0], last = keys[keys.length - 1];
  if (keys.length === 1 || t <= first.at) return { pos: first.pos, look: first.look, fov: first.fov ?? 42 };
  if (t >= last.at) return { pos: last.pos, look: last.look, fov: last.fov ?? 42 };
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1].at) i++;
  const a = keys[i], b = keys[i + 1], p0 = keys[i - 1] ?? a, p3 = keys[i + 2] ?? b;
  const e = easeInOut((t - a.at) / Math.max(1e-6, b.at - a.at));
  return { pos: catmull(p0.pos, a.pos, b.pos, p3.pos, e), look: lerp3(a.look, b.look, e), fov: lerp(a.fov ?? 42, b.fov ?? 42, e) };
}

// Ready-made moves. Each returns keys you can pass to <CameraRig keys={...} />.
export const moves = {
  // Circle around a point: from angle `fromDeg` to `toDeg` (degrees) between t0 and t1.
  orbit: (look: Vec3, radius: number, height: number, fromDeg: number, toDeg: number, t0: number, t1: number, steps = 4): CamKey[] =>
    Array.from({ length: steps + 1 }, (_, k) => {
      const a = THREE.MathUtils.degToRad(fromDeg + ((toDeg - fromDeg) * k) / steps);
      return { at: t0 + ((t1 - t0) * k) / steps, pos: [look[0] + Math.sin(a) * radius, look[1] + height, look[2] + Math.cos(a) * radius] as Vec3, look };
    }),
  // Slow push-in towards a subject (a reveal).
  pushIn: (look: Vec3, from: Vec3, amount: number, t0: number, t1: number): CamKey[] => [
    { at: t0, pos: from, look },
    { at: t1, pos: lerp3(from, look, amount), look },
  ],
  // High wide shot coming down to a low close shot (a new place, then the detail).
  crane: (look: Vec3, high: Vec3, low: Vec3, t0: number, t1: number): CamKey[] => [
    { at: t0, pos: high, look },
    { at: t1, pos: low, look },
  ],
};

type Props = {
  keys: CamKey[];
  // Handheld wobble, as a fraction of the distance to the subject. 0 = locked off. Default 0.012.
  handheld?: number;
  // Slow orbit added on top of the keys (degrees per second), so the camera never fully stops. Default 2.
  driftDeg?: number;
  // Punch-in shake: times (scene seconds) when the camera gets a short hit.
  shakeAt?: number[];
};

// Put <CameraRig /> inside <ThreeCanvas>. It drives the default camera from the current frame.
export const CameraRig: React.FC<Props> = ({ keys, handheld = 0.012, driftDeg = 2, shakeAt = [] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const t = frame / fps;
  const { pos, look, fov } = cameraAt(keys, t);

  const ang = THREE.MathUtils.degToRad(driftDeg * t);
  const dx = pos[0] - look[0], dz = pos[2] - look[2];
  const x = look[0] + dx * Math.cos(ang) - dz * Math.sin(ang);
  const z = look[2] + dx * Math.sin(ang) + dz * Math.cos(ang);
  const dist = Math.hypot(dx, pos[1] - look[1], dz);
  const hit = shakeAt.reduce((m, s) => {
    const k = (t - s) / 0.25;
    return k >= 0 && k <= 1 ? Math.max(m, 1 - k) : m;
  }, 0);
  const amp = (handheld + hit * 0.03) * dist;
  const n = (seed: number) => smoothNoise(t * (0.8 + hit * 12), seed) * amp;

  camera.position.set(x + n(1), pos[1] + n(2), z + n(3));
  camera.lookAt(look[0] + n(4) * 0.4, look[1] + n(5) * 0.4, look[2]);
  if (Math.abs(camera.fov - fov) > 1e-3) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  return null;
};
