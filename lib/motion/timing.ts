// Choreography in normalized time. Geometry stays in recipes; these tracks coordinate
// the wind-up, strike and follow-through across properties with different frame counts.
import type { AnimProp, Bezier, Keyframes, ParamValue, RecipeId } from "./types";

export interface TrackTiming {
  times: number[];
  ease?: Bezier | Bezier[];
}

type Timing = Partial<Record<AnimProp, TrackTiming>>;
const LINEAR: Bezier = [0, 0, 1, 1];

// Keep the authored easing editable in the studio. Only opacity and the invisible
// stroke-offset reset need linear interpolation independent of that curve.
const track = (times: number[]): TrackTiming => ({ times });
const tail = (count: number, from: number, to: number) =>
  Array.from({ length: count }, (_, i) => from + (to - from) * i / Math.max(1, count - 1));

export function recipeTiming(id: RecipeId, p: Record<string, ParamValue>, frames: Keyframes): Timing {
  // Saved classic motions keep their original pacing, including linear loading orbits.
  if (p.expressive !== true && id !== "burst") return {};
  const all = (times: number[]): Timing => Object.fromEntries(
    Object.keys(frames).map(prop => [prop, track(times)])
  );
  switch (id) {
    case "ring": return {
      rotate: track([0, 0.14, ...tail(frames.rotate!.length - 2, 0.28, 1)]),
      scale: track([0, 0.14, 0.28, 0.58, 1]),
    };
    case "spin": return all([0, 0.16, 0.58, 0.78, 1]);
    case "nudge": {
      const times = p.mode === "through"
        ? [0, 0.16, 0.29, 0.36, 0.4, 0.52, 0.66, 0.82, 1]
        : [0, 0.16, 0.34, 0.57, 0.77, 1];
      const timing = all(times);
      // The wrap from +distance to -distance is completely invisible. A short linear
      // fade avoids an eased, ghost-like trail and reveals the re-entry promptly.
      if (frames.opacity) timing.opacity = { times, ease: LINEAR };
      return timing;
    }
    case "draw": return {
      pathLength: track([0, 0.2, 0.26, 0.76, 1]),
      pathOffset: { times: [0, 0.2, 0.26, 0.76, 1], ease: LINEAR },
      opacity: { times: [0, 0.2, 0.26, 0.76, 1], ease: LINEAR },
    };
    case "pop": return all([0, 0.16, 0.34, 0.56, 0.76, 1]);
    case "beat": {
      const beats = Math.max(1, Math.round(Number(p.beats)));
      const times = [0];
      for (let i = 0; i < beats; i++) times.push((i + 0.3) * 0.7 / beats, (i + 0.7) * 0.7 / beats);
      times.push(0.84, 1);
      return { scale: { times } };
    }
    case "lift": return all([0, 0.16, 0.36, 0.6, 0.77, 1]);
    case "wiggle": return {
      rotate: track([0, 0.18, 0.34, 0.5, 0.66, 0.82, 1]),
      scale: track([0, 0.18, 0.5, 0.76, 1]),
    };
    case "tilt": return all([0, 0.15, 0.34, 0.54, 0.71, 0.85, 1]);
    case "shake": return all([0, 0.12, 0.24, 0.37, 0.51, 0.66, 0.82, 1]);
    case "blink": return all([0, 0.12, 0.23, 0.46, 0.57, 0.7, 1]);
    case "float": return all([0, 0.15, 0.38, 0.59, 0.77, 0.88, 1]);
    case "orbit": return all([0, 0.14, 0.84, 1]);
    case "stretch": return all([0, 0.18, 0.38, 0.6, 0.8, 1]);
    case "fade": return {
      opacity: { times: tail(frames.opacity!.length, 0, 1) },
      scale: track([0, 0.18, 0.42, 0.7, 1]),
    };
    case "burst": return all([0, 0.16, 0.23, 0.43, 0.64, 0.82, 1]);
    default: return {};
  }
}
