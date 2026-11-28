# Three.js inside Remotion

3D scenes use `@remotion/three`, which wraps React Three Fiber. Build them from the kit in `template/src/kit/` (below). `template/src/scenes/Orbit3DScene.tsx` is a working example that uses all of it.

## Rules

1. Use `<ThreeCanvas width={width} height={height}>` from `@remotion/three`, never `<Canvas>` from `@react-three/fiber`.
2. Animate from `useCurrentFrame()`: `const t = frame / fps`, then set rotations and positions from `t`. Never use `useFrame()` or clocks: they don't follow the rendered frame.
3. Rendering 3D headless needs a GPU backend. `remotion.config.ts` sets `Config.setChromiumOpenGlRenderer("angle")`; if 3D frames come out black, try `"swangle"` or `"egl"`.
4. Tone mapping is set by `<World>`: `look="real"` (default) uses ACES filmic tone mapping and light from the sky; `look="cartoon"` uses linear tone mapping for flat colours. Don't set `toneMapping` on `<ThreeCanvas>` yourself.
5. Camera: FOV 35-50 degrees. Move the camera position (dolly) for push-ins instead of changing the FOV.
6. Lighting: use `<World>`. It lights the scene from the sky (image-based light) plus a key light from the sun and a rim light. Don't light with a flat ambient light alone.
7. Depth: put something in the foreground, middle and background. A single object in a void looks flat.
8. Load models (`.glb`) from `public/` with `useGLTF(staticFile("model.glb"))` from `@react-three/drei`, after `npm install @react-three/drei`.
9. Keep geometry light. For many small objects use `<Particles>` (one instanced draw call), never thousands of separate meshes. Avoid huge textures.
10. Use 3D where it adds something (scale, space, rotation, a physical process). A 2D scene that is clear is better than a 3D scene that is just there to look impressive.

## The kit (`src/kit/`)

Import from `../kit`. Everything is driven by the current frame and seeded randomness, so renders never flicker.

### `<World>`: a finished environment
`<World preset="day" />` gives a sky dome with a sun and horizon haze, light from that sky on every material, filmic tone mapping, fog, a key light with soft shadows, a rim light and a ground plane.
- Presets: `studio`, `day`, `dusk`, `night`, `paper`. Override any part: `look` (`real` / `cartoon`), `exposure`, `top`, `bottom` (sky colours), `sun` (colour, `null` = none), `sunDir`, `fog` (`null` = none), `fogNear`, `fogFar`, `ground` (`null` = none), `groundY`.
- The sky can change colour over a scene (pass interpolated `top`/`bottom`); the sky light follows it.
- Shadows: also put `shadows` on `<ThreeCanvas>` and `castShadow` / `receiveShadow` on meshes.

### `<CameraRig>`: the camera
Put `<CameraRig keys={...} />` inside `<ThreeCanvas>`. Keys are `{ at, pos, look, fov? }` in scene seconds. Between keys the camera eases in and out; through several keys it follows a smooth curve.
- Ready-made moves return keys you can join: `moves.pushIn(look, from, amount, t0, t1)`, `moves.orbit(look, radius, height, fromDeg, toDeg, t0, t1)`, `moves.crane(look, high, low, t0, t1)`. Join them with `[...a, ...b.slice(1)]` and make each move start where the previous one ends.
- `handheld` (default 0.012) adds a subtle organic wobble. `driftDeg` (default 2) adds a slow orbit on top, so the camera never fully stops. `shakeAt={[1.2]}` gives a short hit at 1.2 s for a punch moment.
- Start the move in the first frame of the scene. Keep the path clear of objects.

### `<Particles>`: many small things
`<Particles count={600} mode="flow" dir={[1,0,0]} area={[30,8,10]} colors={["#fff"]} />`
- Modes: `drift` (float with a wobble), `flow` (stream along `dir` forever), `swirl` (circle around the centre), `burst` (fly out from the centre at `startAt`).
- Shapes: `sphere`, `box`, `tetra`, `plane`. Other props: `seed`, `center`, `size` ([min, max]), `speed`, `spin`, `opacity`.
- `look="solid"` (default) draws small 3D objects; `look="soft"` draws round soft dots that read as light, dust or glow-free sparks.
- Use them only for something the narration is about. Not as decoration.

### `<Grass>`: ground detail
`<Grass count={5000} area={[30, 20]} center={[0, 0, 0]} />` adds wind-swayed blades. Use `clear={(x, z) => ...}` to keep paths and the camera's spot free. Close-up detail like this is what stops an outdoor scene from looking like an empty prototype.

### Helpers
`smoothNoise(x, seed)` for organic motion, `easeInOut`, `easeOut`, `clamp01`.
