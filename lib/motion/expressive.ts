// The pack's expressive tempo, shared by hand-authored storyboards and imported packs.
//
// Calibrated against frame-by-frame measurements of studied reference packs (see
// docs/guides/motion-reference.md): a gesture needs roughly 0.75–1.3 s for its anticipation, action and
// settle to read at icon size. Recipes are authored at a quicker working tempo and lifted here in
// one place, so every icon in the library, whatever its origin, moves at the same pace.

import type { MotionSpec } from "./types";

const round = (n: number) => Math.round(n * 1000) / 1000;

/** A recipe's working duration, stretched to the expressive range. */
export const pace = (duration: number) => round(Math.min(1.3, Math.max(0.75, duration * 1.9)));

/** Stagger between parts grows with the gesture, capped so the last part still starts promptly. */
export const paceDelay = (delay: number) => round(Math.min(0.4, delay * 1.5));

/**
 * Brings an automatically assigned spec to the same tempo as the curated pack.
 * Looping motion keeps its own rhythm, and spring-timed parts are already duration-free.
 */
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
