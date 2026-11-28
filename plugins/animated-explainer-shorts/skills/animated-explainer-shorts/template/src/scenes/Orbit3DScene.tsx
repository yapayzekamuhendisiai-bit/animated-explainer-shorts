import React from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { CameraRig, Particles, World, moves } from "../kit";

// Example 3D scene built with the kit: a finished world, a moving camera, a subject with
// squash and stretch, and particles for depth. Copy this pattern; replace the content.
// Everything is driven by useCurrentFrame(), never by useFrame() or clocks.
export const Orbit3DScene: React.FC<{ text?: string; color?: string }> = ({ color = "#ff7a2f" }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;

  // Subject: a ball that bounces with squash and stretch.
  const phase = (t * 1.6) % 1;
  const hop = Math.sin(phase * Math.PI);
  const squash = phase < 0.08 || phase > 0.92 ? 0.78 : 1 + hop * 0.12;

  // Camera: crane down from a wide high shot, then orbit slowly around the subject.
  const look: [number, number, number] = [0, 1.2, 0];
  const keys = [...moves.crane(look, [7, 9, 13], [4, 2.4, 7], 0, 1.6), ...moves.orbit(look, 8.06, 1.2, 29.7, 60, 1.6, 6).slice(1)];

  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} shadows gl={{ toneMapping: THREE.LinearToneMapping }} camera={{ fov: 42, position: [7, 9, 13] }}>
        <World preset="studio" />
        <CameraRig keys={keys} />
        {/* Middle ground: blocks of different heights around the subject. */}
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2, r = 3 + random(`r${i}`) * 2.5, h = 0.3 + random(`h${i}`) * 1.3;
          return (
            <mesh key={i} position={[Math.cos(a) * r, h / 2, Math.sin(a) * r]} castShadow receiveShadow>
              <boxGeometry args={[0.9, h, 0.9]} />
              <meshStandardMaterial color={i % 3 === 0 ? "#3d5aa8" : "#2a3a6e"} roughness={0.7} />
            </mesh>
          );
        })}
        {/* Subject. */}
        <mesh position={[0, 0.6 + hop * 1.6, 0]} scale={[1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash)]} castShadow>
          <sphereGeometry args={[0.6, 48, 32]} />
          <meshStandardMaterial color={color} roughness={0.35} />
        </mesh>
        {/* Foreground and background depth. */}
        <Particles count={500} seed="dust" area={[30, 10, 30]} center={[0, 5, 0]} size={[0.02, 0.06]} colors={["#ffe3b8", "#ffffff"]} mode="drift" />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
