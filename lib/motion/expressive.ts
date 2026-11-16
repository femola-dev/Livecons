// The pack's shared expressive tempo, calibrated in docs/guides/motion-reference.md.

import type { MotionSpec } from "./types";

const round = (n: number) => Math.round(n * 1000) / 1000;

/** A recipe's working duration, stretched to the expressive range. */
export const pace = (duration: number) => round(Math.min(1.3, Math.max(0.75, duration * 1.9)));

/** Stagger between parts grows with the gesture, capped so the last part still starts promptly. */
export const paceDelay = (delay: number) => round(Math.min(0.4, delay * 1.5));

/** Brings an auto-assigned spec to the curated pack's tempo, leaving loops and springs alone. */
export function paceSpec(spec: MotionSpec): MotionSpec {
  if (spec.trigger === "loop") return spec;
  return {
    ...spec,
    parts: spec.parts.map((part) =>
      part.transition.type === "easing" && part.recipe !== "none"
        ? { ...part, transition: { ...part.transition, duration: pace(part.transition.duration) }, delay: paceDelay(part.delay) }
        : part
    ),
  };
}
