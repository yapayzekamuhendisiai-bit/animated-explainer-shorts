# Three.js inside Remotion

3D scenes use `@remotion/three`, which wraps React Three Fiber. See `template/src/scenes/Orbit3DScene.tsx` for a working example.

## Rules

1. Use `<ThreeCanvas width={width} height={height}>` from `@remotion/three`, never `<Canvas>` from `@react-three/fiber`.
2. Animate from `useCurrentFrame()`: `const t = frame / fps`, then set rotations and positions from `t`. Never use `useFrame()` or clocks: they don't follow the rendered frame.
3. Rendering 3D headless needs a GPU backend. `remotion.config.ts` sets `Config.setChromiumOpenGlRenderer("angle")`; if 3D frames come out black, try `"swangle"` or `"egl"`.
4. Colours: set `gl={{ toneMapping: THREE.LinearToneMapping }}` for cartoon or flat-coloured scenes. The default filmic tone mapping washes bright colours out.
5. Camera: FOV 35-50 degrees. Move the camera position (dolly) for push-ins instead of changing the FOV.
6. Lighting: one ambient light (0.4-0.7) plus one directional key light. Add a rim light from behind if the subject blends into the background.
7. Depth: put something in the foreground, middle and background. A single object in a void looks flat.
8. Load models (`.glb`) from `public/` with `useGLTF(staticFile("model.glb"))` from `@react-three/drei`, after `npm install @react-three/drei`.
9. Keep geometry light: thousands of objects or huge textures slow every frame of the render.
10. Use 3D where it adds something (scale, space, rotation, a physical process). A 2D scene that is clear is better than a 3D scene that is just there to look impressive.
