import React, { useMemo } from "react";
import * as THREE from "three";

// A finished environment: gradient sky dome, fog for depth, key + fill + rim lights, optional ground.
// Presets are starting points; override any colour with props.
const PRESETS = {
  studio: { top: "#2c3a6b", bottom: "#121829", fog: "#1a2240", ground: "#262f52", key: "#fff3e2", fill: "#8aa4ff", rim: "#ffc98f" },
  day: { top: "#4f9cf0", bottom: "#dcefff", fog: "#cfe4fb", ground: "#7fae5a", key: "#fff4dc", fill: "#a9c8ff", rim: "#ffffff" },
  dusk: { top: "#2a2c66", bottom: "#ff9b66", fog: "#e9997c", ground: "#4a3b52", key: "#ffc58a", fill: "#7c86d8", rim: "#ffd9a8" },
  night: { top: "#060914", bottom: "#1a2140", fog: "#0e1428", ground: "#141a30", key: "#c9d6ff", fill: "#3b4f9a", rim: "#7fa8ff" },
  paper: { top: "#f6efe2", bottom: "#efe4d0", fog: "#efe6d6", ground: "#e8dcc6", key: "#ffffff", fill: "#d8e2ff", rim: "#fff1d6" },
} as const;

export type WorldPreset = keyof typeof PRESETS;

type Props = {
  preset?: WorldPreset;
  top?: string;
  bottom?: string;
  fog?: string | null; // null = no fog
  fogNear?: number;
  fogFar?: number;
  ground?: string | null; // null = no ground
  groundY?: number;
  keyDir?: [number, number, number]; // where the key light comes from
  shadows?: boolean; // also set `shadows` on <ThreeCanvas>
};

export const World: React.FC<Props> = ({ preset = "studio", fogNear = 12, fogFar = 70, groundY = 0, keyDir = [6, 10, 5], shadows = true, ...o }) => {
  const p = PRESETS[preset];
  const top = o.top ?? p.top, bottom = o.bottom ?? p.bottom;
  const fog = o.fog === undefined ? p.fog : o.fog;
  const ground = o.ground === undefined ? p.ground : o.ground;
  const sky = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
        vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 vP;
          void main(){ float h = smoothstep(-0.15, 0.7, vP.y); gl_FragColor = vec4(mix(bottom, top, h), 1.0);
          #include <colorspace_fragment>
          }`,
      }),
    [top, bottom],
  );
  return (
    <>
      {fog ? <fog attach="fog" args={[fog, fogNear, fogFar]} /> : null}
      <mesh material={sky} renderOrder={-1}>
        <sphereGeometry args={[400, 32, 16]} />
      </mesh>
      <hemisphereLight args={[p.fill, ground ?? bottom, 0.55]} />
      <directionalLight
        position={keyDir}
        intensity={2.2}
        color={p.key}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-keyDir[0], keyDir[1] * 0.6, -keyDir[2] - 6]} intensity={1.3} color={p.rim} />
      {ground ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, groundY, 0]} receiveShadow>
          <circleGeometry args={[120, 64]} />
          <meshStandardMaterial color={ground} roughness={0.95} />
        </mesh>
      ) : null}
    </>
  );
};
