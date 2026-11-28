import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Captions } from "./Captions";
import { sec, type Plan } from "./plan";
import { SCENES } from "./scenes";

// hideCaptions is used by `npm run check`, so captions popping in do not hide a static scene.
export const Video: React.FC<{ plan: Plan | null; hideCaptions?: boolean }> = ({ plan, hideCaptions }) => {
  if (!plan) return null;
  return (
    <AbsoluteFill style={{ backgroundColor: "#101320" }}>
      {plan.scenes.map((s) => {
        const C = SCENES[s.id];
        if (!C) throw new Error(`No scene component registered for "${s.id}"`);
        return (
          <Sequence key={s.id + s.start} from={sec(s.start, plan.fps)} durationInFrames={Math.max(1, sec(s.end - s.start, plan.fps))}>
            <C text={s.text} {...(s.props ?? {})} />
          </Sequence>
        );
      })}
      {plan.captions && !hideCaptions ? <Captions captions={plan.captions} /> : null}
      {plan.voice ? <Audio src={staticFile(plan.voice)} /> : null}
    </AbsoluteFill>
  );
};
