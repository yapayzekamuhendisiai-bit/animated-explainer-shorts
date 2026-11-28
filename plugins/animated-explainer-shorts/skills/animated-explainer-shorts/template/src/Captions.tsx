import React, { useMemo } from "react";
import { AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";

// Short caption chunks (a few words), synced to the voice, popping in just above the platform UI.
const Page: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 12, stiffness: 220 }, durationInFrames: 6 });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", top: height * 0.74 }}>
      <div
        style={{
          transform: `scale(${0.85 + 0.15 * s})`,
          fontFamily: "Arial Black, Arial, sans-serif",
          fontSize: 72,
          lineHeight: 1.1,
          color: "white",
          textAlign: "center",
          padding: "0 70px",
          WebkitTextStroke: "10px #111",
          paintOrder: "stroke fill",
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

export const Captions: React.FC<{ captions: Caption[] }> = ({ captions }) => {
  const { fps } = useVideoConfig();
  const pages = useMemo(() => createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 900 }).pages, [captions]);
  return (
    <>
      {pages.map((p, i) => {
        const from = Math.round((p.startMs / 1000) * fps);
        const next = pages[i + 1];
        const to = next ? Math.round((next.startMs / 1000) * fps) : from + Math.round((p.durationMs / 1000) * fps);
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)}>
            <Page text={p.text.trim()} />
          </Sequence>
        );
      })}
    </>
  );
};
