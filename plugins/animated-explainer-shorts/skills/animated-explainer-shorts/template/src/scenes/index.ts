import type React from "react";
import { ClaimScene } from "./ClaimScene";
import { Orbit3DScene } from "./Orbit3DScene";

// Register every scene component here; plan.json refers to them by id.
// The two scenes below are examples: replace them with the video's own scenes.
export const SCENES: Record<string, React.FC<any>> = {
  claim: ClaimScene,
  orbit3d: Orbit3DScene,
};
