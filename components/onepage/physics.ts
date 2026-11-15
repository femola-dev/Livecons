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
 * The iOS rubber-band curve: movement past a limit is resisted more the further you pull.
 * `constant` is the initial slope; the result tends to `dimension`, so callers clamp `distance`.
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

// Overscroll is a hint that you reached the end, not a second scroll: MAX_OVER × STIFFNESS is the
// hard ceiling in px (120 × 0.1 = 12), and RETAIN sets how much a held or coasting wheel builds up.
const MAX_OVER = 120;
const RETAIN = 0.6;
const STIFFNESS = 0.1;

/** True when a scrollable element between the wheel target and `root` can still move in this direction. */
function innerScrollerTakes(target: Element | null, root: HTMLElement, axis: "x" | "y", delta: number): boolean {
  for (let node = target; node && node !== root; node = node.parentElement) {
    const max = axis === "y" ? node.scrollHeight - node.clientHeight : node.scrollWidth - node.clientWidth;
    if (max <= 1) continue;
    const overflow = getComputedStyle(node)[axis === "y" ? "overflowY" : "overflowX"];
    if (overflow !== "auto" && overflow !== "scroll") continue;
    const pos = axis === "y" ? node.scrollTop : node.scrollLeft;
    if (delta < 0 ? pos > 0 : pos < max - 1) return true;
  }
  return false;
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
      // Only input along the scroller's own axis counts (Shift + wheel is how a vertical wheel scrolls a strip).
      const delta = axis === "y" ? e.deltaY : e.deltaX !== 0 ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      const pos = axis === "y" ? el.scrollTop : el.scrollLeft;
      const max = axis === "y" ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      const pastStart = pos <= 0 && delta < 0;
      const pastEnd = pos >= max - 1 && delta > 0;
      // Nothing to scroll means nothing to stretch; nor does a wheel that an inner scroller is still consuming.
      if (max <= 1 || (!pastStart && !pastEnd) || innerScrollerTakes(e.target as Element | null, el, axis, delta)) {
        if (over !== 0) release();
        return;
      }
      // Leaky accumulator: a fading momentum tail relaxes the stretch instead of pinning it.
      over = Math.max(-MAX_OVER, Math.min(MAX_OVER, over * RETAIN + delta));
      playing?.stop();
      const size = axis === "y" ? el.clientHeight : el.clientWidth;
      offset.set(-rubberband(over, size, STIFFNESS));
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
