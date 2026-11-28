import React, { useLayoutEffect, useMemo, useRef } from "react";
import { random, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { clamp01, easeOut, smoothNoise } from "./noise";

// Many small objects drawn in one call. Use them only for something the narration is about
// (light, rain, molecules, sparks, a crowd), not as decoration.
// look="solid": small 3D objects (molecules, debris). look="soft": round soft dots that read as light or dust.
// Every position comes from the frame number and a seed, so renders never flicker.
// A round soft-edged dot, drawn once in code.
let DOT: THREE.Texture | null = null;
const dotTexture = () => {
  if (DOT) return DOT;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.45, "rgba(255,255,255,0.85)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  DOT = new THREE.CanvasTexture(c);
  return DOT;
};

type Mode =
  | "drift" // float in place with a gentle wobble
  | "flow" // stream along `dir` forever (wraps around inside the area)
  | "swirl" // circle around the centre's vertical axis
  | "burst"; // fly out from the centre after `startAt`, slow down and settle

type Props = {
  count?: number;
  seed?: string;
  center?: [number, number, number];
  area?: [number, number, number]; // box size the particles live in
  size?: [number, number]; // min/max scale
  colors?: string[];
  shape?: "sphere" | "box" | "tetra" | "plane";
  mode?: Mode;
  speed?: number;
  dir?: [number, number, number]; // for "flow"
  startAt?: number; // seconds, for "burst"
  spin?: number; // rotation speed of each particle
  opacity?: number;
  look?: "solid" | "soft";
};

export const Particles: React.FC<Props> = ({
  count = 400,
  seed = "p",
  center = [0, 0, 0],
  area = [20, 10, 20],
  size = [0.04, 0.1],
  colors = ["#ffffff"],
  shape = "sphere",
  mode = "drift",
  speed = 1,
  dir = [1, 0, 0],
  startAt = 0,
  spin = 1,
  opacity = 1,
  look = "solid",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ref = useRef<THREE.InstancedMesh>(null);
  const pts = useRef<THREE.Points>(null);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const base = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (random(`${seed}-x-${i}`) - 0.5) * area[0],
        y: (random(`${seed}-y-${i}`) - 0.5) * area[1],
        z: (random(`${seed}-z-${i}`) - 0.5) * area[2],
        s: size[0] + random(`${seed}-s-${i}`) * (size[1] - size[0]),
        r: random(`${seed}-r-${i}`),
        c: colors[Math.floor(random(`${seed}-c-${i}`) * colors.length)],
      })),
    [count, seed, area[0], area[1], area[2], size[0], size[1], colors.join()],
  );
  const dl = Math.hypot(...dir) || 1;
  const wrap = (v: number, L: number) => ((((v + L / 2) % L) + L) % L) - L / 2;

  useLayoutEffect(() => {
    const m = ref.current;
    const pg = pts.current?.geometry as THREE.BufferGeometry | undefined;
    if (!m && !pg) return;
    const arr = pg ? (pg.getAttribute("position").array as Float32Array) : null;
    base.forEach((b, i) => {
      let x = b.x, y = b.y, z = b.z, s = b.s;
      if (mode === "drift") {
        x += smoothNoise(t * 0.4 * speed, i * 3 + 1) * 0.4;
        y += smoothNoise(t * 0.4 * speed, i * 3 + 2) * 0.4;
        z += smoothNoise(t * 0.4 * speed, i * 3 + 3) * 0.4;
      } else if (mode === "flow") {
        const d = t * speed * (0.7 + b.r * 0.6);
        x = wrap(x + (dir[0] / dl) * d, area[0]);
        y = wrap(y + (dir[1] / dl) * d, area[1]);
        z = wrap(z + (dir[2] / dl) * d, area[2]);
      } else if (mode === "swirl") {
        const rad = Math.hypot(x, z), a0 = Math.atan2(z, x), w = (speed * 0.6) / (0.5 + rad * 0.15);
        x = Math.cos(a0 + w * t) * rad;
        z = Math.sin(a0 + w * t) * rad;
        y += Math.sin(t * speed + b.r * 6) * 0.2;
      } else if (mode === "burst") {
        const k = easeOut(clamp01(((t - startAt) * speed) / 1.4));
        x *= k; y *= k; z *= k;
        s *= k > 0 ? 1 : 0;
      }
      if (arr) {
        const hide = s <= 0 ? 1e5 : 0;
        arr[i * 3] = center[0] + x + hide;
        arr[i * 3 + 1] = center[1] + y;
        arr[i * 3 + 2] = center[2] + z;
        return;
      }
      tmp.position.set(center[0] + x, center[1] + y, center[2] + z);
      tmp.rotation.set(t * spin * (b.r - 0.5) * 2, t * spin * b.r, 0);
      tmp.scale.setScalar(s);
      tmp.updateMatrix();
      m!.setMatrixAt(i, tmp.matrix);
      m!.setColorAt(i, new THREE.Color(b.c));
    });
    if (pg) pg.getAttribute("position").needsUpdate = true;
    if (m) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }, [frame, base, mode, speed, startAt, spin, center[0], center[1], center[2]]);

  const soft = useMemo(() => {
    if (look !== "soft") return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const col = new Float32Array(count * 3);
    base.forEach((b, i) => new THREE.Color(b.c).toArray(col, i * 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [look, count, base]);

  if (look === "soft" && soft) {
    return (
      <points ref={pts} geometry={soft} frustumCulled={false}>
        <pointsMaterial size={(size[0] + size[1]) * 1.6} sizeAttenuation vertexColors map={dotTexture()} alphaMap={dotTexture()} transparent depthWrite={false} opacity={opacity} />
      </points>
    );
  }

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false} castShadow={false}>
      {shape === "sphere" ? <icosahedronGeometry args={[1, 1]} /> : shape === "box" ? <boxGeometry args={[1, 1, 1]} /> : shape === "tetra" ? <tetrahedronGeometry args={[1, 0]} /> : <planeGeometry args={[1, 1]} />}
      <meshStandardMaterial roughness={0.6} transparent={opacity < 1} opacity={opacity} side={shape === "plane" ? THREE.DoubleSide : THREE.FrontSide} />
    </instancedMesh>
  );
};
