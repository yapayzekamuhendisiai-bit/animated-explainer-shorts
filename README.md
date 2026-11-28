# Animated Explainer Shorts: a Claude skill

Claude can already write video code. What it doesn't know is what makes people keep watching. This skill gives it that: hooks that hold, stories instead of fact lists, camera and pacing that feel edited, captions synced to the voice, and a working Remotion + Three.js template that renders straight to MP4.

## What's inside

- **Rules** Claude follows while planning, writing and animating: story, the first sentence, the opening seconds, framing for vertical video, camera, editing, character animation, captions, voice.
- **A 3D kit**: a finished world (sky with sun and haze, light from the sky, filmic colour, fog, soft shadows), a camera rig with ready-made moves (push-in, orbit, crane, handheld, shake), wind-swayed grass for close-up detail, and a particle system for things the story is about. Claude builds scenes from these instead of an empty canvas.
- **A motion check** (`npm run check`) that fails static or empty scenes, so slides and frozen shots never reach the final video.
- **A video workflow**: script → shot list → voiceover → word timestamps → scenes timed to the voice → still checks → render → fact-check with source links.
- **Remotion and Three.js notes** that prevent broken renders (flicker, random frames, black 3D frames).
- **A starter template** (vertical 1080x1920): a 2D scene, a 3D scene, voice support and synced captions, all driven by one `plan.json`.

## Install

### Claude Code (renders real videos)

```
/plugin marketplace add yapayzekamuhendisiai-bit/animated-explainer-shorts
/plugin install animated-explainer-shorts@yapayzekamuhendisi-skills
```

You also need **Node.js 18+** and **ffmpeg**. Remotion downloads its own headless Chrome on the first render.

### claude.ai (rules only, no rendering)

Download `animated-explainer-shorts.zip` from the [latest release](https://github.com/yapayzekamuhendisiai-bit/animated-explainer-shorts/releases/latest) and upload it under **Settings → Capabilities → Skills**.

## Use

Ask Claude for a video, for example:

> Make a 40-second vertical explainer about why the sky is blue.

The skill kicks in on its own. Bring your own voiceover (your recording or any text-to-speech file) and Claude times everything to it. No voiceover? The skill generates one for free with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open-source voice that runs on your computer (English).

## License

MIT for this skill. Remotion has its own license: free for individuals and companies with up to 3 employees, bigger companies need a [Remotion company license](https://www.remotion.dev/license).
