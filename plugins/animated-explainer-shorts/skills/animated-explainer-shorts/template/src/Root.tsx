import React from "react";
import { Composition, staticFile } from "remotion";
import { Video } from "./Video";
import type { Plan } from "./plan";

// Duration, size and fps come from public/plan.json, so editing the plan is enough.
export const RemotionRoot: React.FC = () => (
  <Composition
    id="Main"
    component={Video}
    durationInFrames={300}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{ plan: null as Plan | null, hideCaptions: false }}
    calculateMetadata={async ({ props }) => {
      const plan: Plan = await fetch(staticFile("plan.json")).then((r) => r.json());
      const end = Math.max(...plan.scenes.map((s) => s.end));
      return {
        durationInFrames: Math.ceil((end + 0.3) * plan.fps),
        fps: plan.fps,
        width: plan.width,
        height: plan.height,
        props: { ...props, plan },
      };
    }}
  />
);
