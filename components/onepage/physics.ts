"use client";

import { animate, useMotionValue, useReducedMotion, type MotionValue, type Transition } from "motion/react";
import { useEffect, type RefObject } from "react";

/**
 * One-page studio motion language. Everything that moves uses one of these springs, so the
 * layout reads as one elastic material rather than a set of unrelated tweens.
 *
 * The rule that keeps it stable: overshoot only ever goes on transforms. Anything that changes
 * real layout (a width, a height) uses `settle`, which cannot overshoot, so a panel never pushes
 * its neighbours past their resting place and back again.
 */
export const SPRING = {
  /** Rubber band: one small overshoot, then rest. Transforms only (slide-ins, pops, release). */
  band: { type: "spring", stiffness: 420, damping: 27, mass: 0.9 },
  /** Travelling indicators and tiles finding a new place (thumbs, underlines, the selection ring). */
  glide: { type: "spring", stiffness: 520, damping: 38, mass: 0.8 },
  /** Press and hover feedback: quick, with no wobble on release. */
  tap: { type: "spring", stiffness: 600, damping: 36, mass: 0.6 },
  /** Real layout (widths, heights): critically damped, so it arrives without passing its target. */
  settle: { type: "spring", stiffness: 380, damping: 40 },
} as const satisfies Record<string, Transition>;

const INSTANT: Transition = { duration: 0 };

/** The named spring, or an instant change when the visitor asked for reduced motion. */
export function useSprings() {
  const reduced = useReducedMotion() ?? false;
  return {
    reduced,
    band: reduced ? INSTANT : SPRING.band,
    glide: reduced ? INSTANT : SPRING.glide,
    tap: reduced ? INSTANT : SPRING.tap,
    settle: reduced ? INSTANT : SPRING.settle,
  };
}

/**
 * The iOS rubber-band curve: movement past a limit is resisted more the further you pull,
 * and can never exceed `dimension * constant`.
 */
export function rubberband(distance: number, dimension: number, constant = 0.55): number {
  if (dimension <= 0) return 0;
  const d = Math.abs(distance);
  return Math.sign(distance) * ((d * dimension * constant) / (dimension + constant * d));
}

/** Clamp to [min, max], letting the value stretch past either end with rubber-band resistance. */
export function rubberClamp(value: number, min: number, max: number, constant = 0.55): number {
  const range = Math.max(1, max - min);
  if (value < min) return min + rubberband(value - min, range, constant);
  if (value > max) return max + rubberband(value - max, range, constant);
  return value;
}

/**
 * Elastic overscroll for an inner scroller (browsers only bounce the page itself).
 * Returns a motion value to put on the scroller's content: scrolling past either end stretches
 * the content against the edge and it springs back when the gesture ends.
 */
export function useRubberScroll(
  scrollRef: RefObject<HTMLElement | null>,
  { axis = "y", enabled = true }: { axis?: "x" | "y"; enabled?: boolean } = {}
): MotionValue<number> {
  const offset = useMotionValue(0);
  const reduced = useReducedMotion() ?? false;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !enabled || reduced) return;
    let over = 0;
    let idle: ReturnType<typeof setTimeout> | undefined;
    let playing: { stop: () => void } | undefined;

    const release = () => {
      over = 0;
      playing = animate(offset, 0, SPRING.band);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // pinch-zoom
      // A vertical wheel also drives a horizontal strip.
      const delta = axis === "y" ? e.deltaY : Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const pos = axis === "y" ? el.scrollTop : el.scrollLeft;
      const max = axis === "y" ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      const pastStart = pos <= 0 && delta < 0;
      const pastEnd = pos >= max - 1 && delta > 0;
      if (!pastStart && !pastEnd) {
        if (over !== 0) release();
        return;
      }
      // Leaky accumulator: a fading momentum tail relaxes the stretch instead of pinning it.
      over = Math.max(-320, Math.min(320, over * 0.86 + delta));
      playing?.stop();
      const size = axis === "y" ? el.clientHeight : el.clientWidth;
      offset.set(-rubberband(over, size, 0.2));
      clearTimeout(idle);
      idle = setTimeout(release, 70);
    };

    el.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      el.removeEventListener("wheel", onWheel);
      clearTimeout(idle);
      playing?.stop();
      offset.set(0);
    };
  }, [scrollRef, axis, enabled, reduced, offset]);

  return offset;
}
