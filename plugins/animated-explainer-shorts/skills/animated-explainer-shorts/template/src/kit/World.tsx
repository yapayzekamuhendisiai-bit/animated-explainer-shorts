import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

// A finished environment: sky dome with a sun and horizon haze, image-based light from that same sky
// (so every material picks up the sky colour and soft reflections), filmic tone mapping, fog for
// depth, key + rim lights with soft shadows, optional ground.
const PRESETS = {
  studio: { top: "#2c3a6b", bottom: "#121829", fog: "#1a2240", ground: "#262f52", key: "#fff3e2", rim: "#ffc98f", sun: null },
  day: { top: "#2f78e0", bottom: "#d4ebff", fog: "#bcd8f2", ground: "#5f9a3e", key: "#fff2d6", rim: "#ffffff", sun: "#fff6dc" },
  dusk: { top: "#33306e", bottom: "#ff8a4c", fog: "#e9906a", ground: "#4b4a33", key: "#ffb877", rim: "#ffd9a8", sun: "#ffc27a" },
  night: { top: "#03050c", bottom: "#121a36", fog: "#0b1024", ground: "#141a30", key: "#c9d6ff", rim: "#7fa8ff", sun: null },
  paper: { top: "#f6efe2", bottom: "#efe4d0", fog: "#efe6d6", ground: "#e8dcc6", key: "#ffffff", rim: "#fff1d6", sun: null },
} as const;

export type WorldPreset = keyof typeof PRESETS;
type V3 = [number, number, number];

type Props = {
  preset?: WorldPreset;
  look?: "real" | "cartoon"; // real = filmic tone mapping + light from the sky (default); cartoon = flat linear colours
  exposure?: number;
  top?: string;
  bottom?: string;
  sun?: string | null; // sun colour; null = no sun in the sky
  sunDir?: V3; // direction the sunlight comes from (also drives the key light)
  fog?: string | null;
  fogNear?: number;
  fogFar?: number;
  ground?: string | null;
  groundY?: number;
  shadows?: boolean; // also set `shadows` on <ThreeCanvas>
};

const skyMaterial = (top: string, bottom: string, sun: string | null, sunDir: V3, toneMapped: boolean) =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped,
    uniforms: {
      top: { value: new THREE.Color(top) },
      bottom: { value: new THREE.Color(bottom) },
      sunColor: { value: new THREE.Color(sun ?? "#000000") },
      sunDir: { value: new THREE.Vector3(...sunDir).normalize() },
      hasSun: { value: sun ? 1 : 0 },
    },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec3 sunColor; uniform vec3 sunDir; uniform float hasSun; varying vec3 vP;
      void main(){
        float h = smoothstep(-0.05, 0.6, vP.y);
        vec3 c = mix(bottom, top, pow(h, 0.8));
        float haze = exp(-abs(vP.y) * 9.0);
        c = mix(c, bottom * 1.08, haze * 0.6);
        float d = max(dot(vP, sunDir), 0.0);
        c += hasSun * sunColor * (pow(d, 900.0) * 6.0 + pow(d, 24.0) * 0.35);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

// Image-based light made from the same sky. Cached by colour, so a sky that doesn't change costs nothing.
const ENV = new Map<string, THREE.Texture>();
const skyLight = (gl: THREE.WebGLRenderer, top: string, bottom: string, sun: string | null, sunDir: V3, ground: string | null) => {
  const key = [top, bottom, sun, sunDir.join(), ground].join("|");
  let tex = ENV.get(key);
  if (!tex) {
    const pm = new THREE.PMREMGenerator(gl);
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMaterial(top, bottom, sun, sunDir, false)));
    if (ground) {
      const g = new THREE.Mesh(new THREE.CircleGeometry(10, 32), new THREE.MeshBasicMaterial({ color: ground }));
      g.rotation.x = -Math.PI / 2;
      g.position.y = -0.5;
      s.add(g);
    }
    tex = pm.fromScene(s, 0.04).texture;
    pm.dispose();
    ENV.set(key, tex);
    if (ENV.size > 60) {
      const first = ENV.keys().next().value as string;
      ENV.get(first)?.dispose();
      ENV.delete(first);
    }
  }
  return tex;
};

export const World: React.FC<Props> = ({ preset = "studio", look = "real", exposure = 1, fogNear = 15, fogFar = 90, groundY = 0, shadows = true, ...o }) => {
  const p = PRESETS[preset];
  const top = o.top ?? p.top, bottom = o.bottom ?? p.bottom;
  const sun = o.sun === undefined ? p.sun : o.sun;
  const sunDir = o.sunDir ?? ([0.5, 0.6, -0.6] as V3);
  const fog = o.fog === undefined ? p.fog : o.fog;
  const ground = o.ground === undefined ? p.ground : o.ground;
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const real = look === "real";

  gl.toneMapping = real ? THREE.ACESFilmicToneMapping : THREE.LinearToneMapping;
  gl.toneMappingExposure = exposure;
  scene.environment = real ? skyLight(gl, top, bottom, sun, sunDir, ground) : null;
  scene.environmentIntensity = 0.9;

  const sky = useMemo(() => skyMaterial(top, bottom, sun, sunDir, true), [top, bottom, sun, sunDir.join()]);
  const k = new THREE.Vector3(...sunDir).normalize().multiplyScalar(40);
  return (
    <>
      {fog ? <fog attach="fog" args={[fog, fogNear, fogFar]} /> : null}
      <mesh material={sky} renderOrder={-1}>
        <sphereGeometry args={[400, 48, 24]} />
      </mesh>
      {real ? null : <hemisphereLight args={[top, ground ?? bottom, 0.8]} />}
      <directionalLight
        position={[k.x, k.y, k.z]}
        intensity={real ? 2.6 : 2.2}
        color={p.key}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-far={120}
        shadow-radius={4}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-k.x, k.y * 0.5, -k.z]} intensity={0.8} color={p.rim} />
      {ground ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, groundY, 0]} receiveShadow>
          <circleGeometry args={[200, 64]} />
          <meshStandardMaterial color={ground} roughness={0.95} />
        </mesh>
      ) : null}
    </>
  );
};
