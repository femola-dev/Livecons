// Turns a MotionPart into Motion `normal` / `animate` variants.

import type { Transition, Variants } from "motion/react";
import { RECIPES, resolveParams } from "./recipes";
import type { AnimProp, Keyframes, MotionPart, MotionTransition } from "./types";

export const REST: Record<AnimProp, number> = {
  x: 0,
  y: 0,
  rotate: 0,
  scale: 1,
  scaleX: 1,
  scaleY: 1,
  opacity: 1,
  pathLength: 1,
  pathOffset: 0,
};

const RETURN_TRANSITION: Transition = { duration: 0.25, ease: [0.25, 0.1, 0.25, 1] };

/**
 * Springs only support two keyframes, so a multi-keyframe gesture with a spring picked
 * in the panel is approximated with an eased tween of the same length.
 */
export function toMotionTransition(t: MotionTransition, frameCount: number): Transition {
  if (t.type === "easing") return { duration: t.duration, ease: t.ease };
  if (frameCount > 2) {
    return { duration: (t.visualDuration ?? 0.5) * 1.2, ease: [0.45, 0, 0.55, 1] };
  }
  const { type: _type, ...rest } = t;
  return { type: "spring", ...rest };
}

export function partKeyframes(part: MotionPart): Keyframes {
  return RECIPES[part.recipe].build(resolveParams(part.recipe, part.params));
}

export interface CompileOptions {
  loop?: boolean;
  loopDelay?: number;
  reducedMotion?: boolean;
  /** Preview-only playback rate. Exports keep the authored timing. */
  playbackRate?: number;
}

export function compilePart(part: MotionPart, opts: CompileOptions = {}): Variants | null {
  const rate = Math.max(0.1, Math.min(2, opts.playbackRate ?? 1));
  const timed = (t: Transition): Transition => ({
    ...t,
    ...(typeof t.duration === "number" ? { duration: t.duration / rate } : {}),
    ...(typeof t.visualDuration === "number" ? { visualDuration: t.visualDuration / rate } : {}),
    ...(typeof t.stiffness === "number" ? { stiffness: t.stiffness * rate * rate } : {}),
    ...(typeof t.damping === "number" ? { damping: t.damping * rate } : {}),
  });
  const recipe = RECIPES[part.recipe];
  const frames = partKeyframes(part);
  const props = Object.keys(frames) as AnimProp[];
  if (props.length === 0) return null;

  if (opts.reducedMotion) {
    // Respect prefers-reduced-motion: a soft dim instead of movement.
    return {
      normal: { opacity: 1 },
      animate: { opacity: [1, 0.6, 1], transition: { duration: 0.3 } },
    };
  }

  const animate: Record<string, unknown> = {};
  const normal: Record<string, unknown> = {};
  const rest: Record<AnimProp, number> = { ...REST, ...(recipe.rest?.(resolveParams(part.recipe, part.params)) ?? {}) };
  let maxFrames = 0;

  for (const prop of props) {
    const arr = frames[prop]!;
    maxFrames = Math.max(maxFrames, arr.length);
    // [rest, target] → just target, so re-hovering mid-return continues smoothly.
    animate[prop] = arr.length === 2 && arr[0] === rest[prop] ? arr[1] : arr;
    normal[prop] = rest[prop];
  }

  const transition: Transition = {
    ...timed(toMotionTransition(part.transition, maxFrames)),
    delay: part.delay / rate,
  };
  if (opts.loop) {
    transition.repeat = Infinity;
    transition.repeatDelay = (opts.loopDelay ?? 0.6) / rate;
    if (recipe.hold) transition.repeatType = "reverse";
  }

  return {
    normal: {
      ...normal,
      transition: timed(recipe.hold ? toMotionTransition(part.transition, 2) : RETURN_TRANSITION),
    },
    animate: { ...animate, transition },
  };
}
