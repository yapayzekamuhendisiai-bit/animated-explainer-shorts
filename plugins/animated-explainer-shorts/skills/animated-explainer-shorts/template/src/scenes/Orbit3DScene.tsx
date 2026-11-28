import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";

// Example 3D scene. Everything is driven by useCurrentFrame(), never by useFrame() or clocks,
// so every frame renders the same way every time.
export const Orbit3DScene: React.FC<{ text?: string; color?: string }> = ({ color = "#ff7a2f" }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const dolly = interpolate(frame, [0, 2 * fps], [9, 6], { extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });
  return (
    <AbsoluteFill style={{ backgroundColor: "#0f1830" }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 40, position: [0, 0.6, dolly] }}
        gl={{ toneMapping: THREE.LinearToneMapping }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 5, 4]} intensity={1.6} />
        <mesh rotation={[t * 0.6, t * 0.9, 0]} position={[0, 0.4, 0]}>
          <torusKnotGeometry args={[1, 0.32, 160, 24]} />
          <meshStandardMaterial color={color} roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh position={[0, -1.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3, 48]} />
          <meshStandardMaterial color="#1c2b52" />
        </mesh>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
