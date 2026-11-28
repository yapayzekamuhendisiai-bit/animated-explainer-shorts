import React, { useLayoutEffect, useMemo, useRef } from "react";
import { random, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { smoothNoise } from "./noise";

// Thousands of grass blades that sway in the wind. Put them near the camera on any outdoor ground:
// close-up detail is what makes a 3D scene stop looking like an empty prototype.
type Props = {
  count?: number;
  seed?: string;
  center?: [number, number, number];
  area?: [number, number]; // width (x) and depth (z)
  height?: [number, number];
  colors?: string[];
  wind?: number;
  clear?: (x: number, z: number) => boolean; // return true to keep a spot free (paths, the camera)
};

export const Grass: React.FC<Props> = ({ count = 4000, seed = "g", center = [0, 0, 0], area = [30, 20], height = [0.25, 0.6], colors = ["#4f8a34", "#6aa443", "#87b955", "#a3b85a"], wind = 1, clear }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ref = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.035, 1, 3, 1);
    g.translate(0, 0.5, 0); // pivot at the root
    return g;
  }, []);
  const blades = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: center[0] + (random(`${seed}x${i}`) - 0.5) * area[0],
        z: center[2] + (random(`${seed}z${i}`) - 0.5) * area[1],
        h: height[0] + random(`${seed}h${i}`) * (height[1] - height[0]),
        r: random(`${seed}r${i}`) * Math.PI * 2,
        c: colors[Math.floor(random(`${seed}c${i}`) * colors.length)],
      })).filter((b) => !clear || !clear(b.x, b.z)),
    [count, seed, center[0], center[2], area[0], area[1], height[0], height[1], colors.join()],
  );
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    blades.forEach((b, i) => {
      const sway = (smoothNoise(t * 0.9 + b.x * 0.15, 7) * 0.25 + Math.sin(t * 2 + b.x * 0.6 + b.z * 0.4) * 0.08) * wind;
      tmp.position.set(b.x, center[1], b.z);
      tmp.rotation.set(sway, b.r, sway * 0.6);
      tmp.scale.set(1, b.h, 1);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
      m.setColorAt(i, new THREE.Color(b.c));
    });
    m.count = blades.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [frame, blades, wind]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} frustumCulled={false} receiveShadow>
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  );
};
