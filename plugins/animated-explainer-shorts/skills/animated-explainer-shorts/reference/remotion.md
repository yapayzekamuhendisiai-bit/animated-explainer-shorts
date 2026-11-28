# Remotion notes

The template in `template/` is a working Remotion 4 project. Start every new video from a copy of it.

## Project shape

- `public/plan.json` describes the whole video: `fps`, `width`, `height`, optional `voice` (a file in `public/`), `scenes` (each with `id`, `start`, `end` in seconds and optional `props`) and optional `captions`.
- `src/Root.tsx` reads `plan.json` in `calculateMetadata`, so duration, size and fps always follow the plan.
- `src/scenes/` holds one React component per scene type. Register each one in `src/scenes/index.ts` under the `id` used in `plan.json`.
- `src/Captions.tsx` turns word-level captions into short popping chunks with `@remotion/captions`.

## Commands (run inside the project)

- `npm install`: first time only.
- `npm run studio`: live preview in the browser.
- `npx remotion still Main out/still.png --frame=45`: render a single frame. Use it constantly to check layout.
- `npm run check`: render three frames per scene (captions hidden) and fail any scene that is static or nearly empty. `npm run check <id>` checks one scene. Thresholds: `MIN_MOTION`, `MIN_DETAIL` environment variables.
- `npm run render`: render the whole video to `out/video.mp4`.
- `npm run voice`: free Kokoro voiceover from each scene's `text` (writes `public/voice.wav` and sets scene times). Optional arguments: voice and speed, e.g. `node scripts/voice.mjs am_michael 1.05`.
- `npm run captions`: transcribe `public/<voice>` into word captions (downloads whisper.cpp and a model the first time). Set `WHISPER_MODEL=base.en` for speed or `medium.en` for accuracy; the default is `small.en`.

## Rules that prevent broken renders

1. Drive every animation from `useCurrentFrame()`, using `interpolate()` and `spring()`. Never use CSS transitions or animations, `setTimeout`, `requestAnimationFrame` or `Date.now()`: frames are rendered out of order and in parallel.
2. Never use `Math.random()`. Use `random("seed")` from `remotion` so every render is identical.
3. Load assets with `staticFile("name.ext")` from `public/`. Use `<Img>`, `<Video>` and `<Audio>` from `remotion`, not the plain HTML tags: they wait for the media to load before the frame is captured.
4. Anything loaded asynchronously (fonts, data) must hold the frame with `delayRender()` / `continueRender()`, or come through `calculateMetadata`.
5. Fonts: use `@remotion/google-fonts` or `loadFont` from `@remotion/fonts`. A font that hasn't loaded yet renders as a fallback font on some frames.
6. `<Sequence from={...} durationInFrames={...}>` resets `useCurrentFrame()` to 0 inside it. Write each scene as if it starts at frame 0.
7. Always clamp interpolations: `{ extrapolateLeft: "clamp", extrapolateRight: "clamp" }`, otherwise values keep growing past the range.
8. Use easing (`Easing.out(Easing.cubic)`, `spring()`) instead of linear motion.
9. Keep the video's resolution in `plan.json`. Vertical: 1080x1920. Horizontal: 1920x1080.

## Timing scenes to a voiceover

1. Generate or record the voiceover first, put it in `public/`, and set `"voice"` in `plan.json`.
2. Run `npm run captions` to get word timestamps.
3. Each scene starts at the first word of the line it illustrates. Its `end` is the next scene's `start`. Leave 0.2-0.4 s of breathing room before a punchline.
4. One-shot actions (a pop, a reveal) happen in the first second of the scene. Loops (idle motion, background drift) fill the rest.

## Checking the result

Before the full render, render stills at the start, middle and end of every scene. Check against the rules in `SKILL.md`: safe zones, one dominant element, readable text, nothing overlapping the captions.
