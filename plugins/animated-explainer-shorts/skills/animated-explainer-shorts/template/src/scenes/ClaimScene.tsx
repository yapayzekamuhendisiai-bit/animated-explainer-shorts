import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

// Example 2D scene: a bold claim that changes the picture within the first second,
// with anticipation and overshoot instead of a static title card.
export const ClaimScene: React.FC<{ text?: string; title?: string; color?: string }> = ({ title = "BOLD CLAIM", color = "#ffc93c" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const pop = spring({ frame: frame - 3, fps, config: { damping: 9, stiffness: 160 } });
  const push = interpolate(frame, [0, 3 * fps], [1, 1.12], { extrapolateRight: "clamp" });
  const r = interpolate(frame, [0, 20], [0, 360], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#1b2a4a, #101320)", transform: `scale(${push})` }}>
      <div
        style={{
          position: "absolute",
          left: width / 2 - 170,
          top: height * 0.42,
          width: 340,
          height: 340,
          borderRadius: 60,
          background: color,
          transform: `rotate(${r}deg) scale(${pop})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: height * 0.24,
          width: "100%",
          textAlign: "center",
          fontFamily: "Arial Black, Arial, sans-serif",
          fontSize: 120,
          color: "white",
          transform: `translateY(${(1 - pop) * 80}px) scale(${0.6 + 0.4 * pop})`,
          opacity: Math.min(1, pop * 1.5),
          WebkitTextStroke: "12px #111",
          paintOrder: "stroke fill",
        }}
      >
        {title}
      </div>
    </AbsoluteFill>
  );
};
