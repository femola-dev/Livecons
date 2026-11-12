// Recipe library: named motion verbs with a few parameters.
// Every recipe's keyframes start and end at rest, so a gesture always settles cleanly.

import type { Keyframes, MotionTransition, ParamValue, RecipeId } from "./types";

export type ParamDef =
  | { kind: "number"; label: string; default: number; min: number; max: number; step: number }
  | { kind: "select"; label: string; default: string; options: string[] }
  | { kind: "toggle"; label: string; default: boolean };

export interface Recipe {
  id: RecipeId;
  label: string;
  /** Hold recipes stay in their end pose until the pointer leaves (e.g. a gear turned 120°). */
  hold: boolean;
  /** Recipes that animate stroke drawing have to sit on <path>, not on a <g>. */
  pathLevel?: boolean;
  /** Rest values that differ from identity (an orbit rests at 360°, which looks the same as 0°). */
  rest?: (p: Record<string, ParamValue>) => Partial<Record<"rotate", number>>;
  params: Record<string, ParamDef>;
  defaultTransition: MotionTransition;
  build: (p: Record<string, ParamValue>) => Keyframes;
}

const num = (p: Record<string, ParamValue>, k: string) => Number(p[k]);
const round = (n: number) => Math.round(n * 1000) / 1000;

const EASE_IN_OUT: [number, number, number, number] = [0.45, 0, 0.55, 1];
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Expressive mode (Livecons 2): a three-act gesture modelled on studied reference packs.
 * Anticipation (a small counter-move or squash), a large action, then two or three damped
 * settle swings back to rest. Keyframes are evenly spaced, so the authored duration
 * (~0.9–1.3s) sets the pace. Parts without the flag keep their classic keyframes.
 */
const EXPRESSIVE: ParamDef = { kind: "toggle", label: "Expressive", default: true };
const on = (p: Record<string, ParamValue>) => p.expressive === true;
/** Damped oscillation around 0: [0, a·k₀, -a·k₁, …, 0]. */
const settle = (a: number, decay: number[]) => [0, ...decay.map((k, i) => round((i % 2 === 0 ? 1 : -1) * a * k)), 0];

const DIRECTIONS: Record<string, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
  "up-right": [0.7071, -0.7071],
  "up-left": [-0.7071, -0.7071],
  "down-right": [0.7071, 0.7071],
  "down-left": [-0.7071, 0.7071],
};

export const RECIPES: Record<RecipeId, Recipe> = {
  none: {
    id: "none",
    label: "None",
    hold: false,
    params: {},
    defaultTransition: { type: "easing", duration: 0.3, ease: EASE_OUT },
    build: () => ({}),
  },

  ring: {
    id: "ring",
    label: "Ring",
    hold: false,
    params: {
      amount: { kind: "number", label: "Swing (°)", default: 14, min: 0, max: 40, step: 1 },
      swings: { kind: "number", label: "Swings", default: 4, min: 1, max: 8, step: 1 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.6, ease: EASE_IN_OUT },
    build: (p) => {
      const a = num(p, "amount");
      const n = Math.max(1, Math.round(num(p, "swings")));
      if (on(p)) {
        // Wind-up against the swing, a full strike, then a decaying ring-out.
        const frames = [0, round(a * 0.3)];
        for (let i = 0; i < n + 1; i++) frames.push(round((i % 2 === 0 ? -1 : 1) * a * Math.pow(0.68, i)));
        frames.push(0);
        return { rotate: frames, scale: [1, 0.9, 1.08, 1, 1] };
      }
      const frames = [0];
      for (let i = 0; i < n; i++) {
        const decay = 1 - i / (n + 1);
        frames.push(round((i % 2 === 0 ? -1 : 1) * a * decay));
      }
      frames.push(0);
      return { rotate: frames };
    },
  },

  spin: {
    id: "spin",
    label: "Spin",
    hold: true,
    params: {
      degrees: { kind: "number", label: "Turn (°)", default: 120, min: -360, max: 360, step: 15 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "spring", visualDuration: 0.6, bounce: 0.25 },
    build: (p) => {
      const d = num(p, "degrees");
      // Pull back, overshoot the stop, settle — and duck slightly while turning.
      if (on(p)) return { rotate: [0, round(-d * 0.1), round(d * 1.08), round(d * 0.97), d], scale: [1, 0.9, 1.04, 1, 1] };
      return { rotate: [0, d] };
    },
  },

  nudge: {
    id: "nudge",
    label: "Nudge",
    hold: false,
    params: {
      direction: {
        kind: "select",
        label: "Direction",
        default: "up",
        options: Object.keys(DIRECTIONS),
      },
      distance: { kind: "number", label: "Distance", default: 3, min: 0, max: 8, step: 0.25 },
      overshoot: { kind: "number", label: "Overshoot", default: 0.25, min: 0, max: 1, step: 0.05 },
      mode: { kind: "select", label: "Mode", default: "bounce", options: ["bounce", "through"] },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.5, ease: EASE_IN_OUT },
    build: (p) => {
      const [dx, dy] = DIRECTIONS[String(p.direction)] ?? DIRECTIONS.up;
      const d = num(p, "distance");
      const o = num(p, "overshoot");
      if (on(p) && p.mode === "through") {
        // Exit along the direction, wrap round unseen, re-enter from the far side and settle.
        // Visible for most of the exit; only the short wrap segment is unseen.
        const track = (u: number) => [0, round(-u * d * o), round(u * d * 0.55), round(u * d), round(-u * d), round(-u * d * 0.4), round(u * d * o * 0.6), round(-u * d * o * 0.25), 0];
        const out: Keyframes = { opacity: [1, 1, 1, 0, 0, 1, 1, 1, 1] };
        if (dx !== 0) out.x = track(dx);
        if (dy !== 0) out.y = track(dy);
        return out;
      }
      const track = on(p)
        ? (u: number) => [0, round(-u * d * o), round(u * d), round(-u * d * o), round(u * d * o * 0.35), 0]
        : (u: number) => [0, round(u * d), round(-u * d * o), 0];
      const out: Keyframes = {};
      if (dx !== 0) out.x = track(dx);
      if (dy !== 0) out.y = track(dy);
      return out;
    },
  },

  draw: {
    id: "draw",
    label: "Draw",
    hold: false,
    pathLevel: true,
    params: {
      reverse: { kind: "toggle", label: "Reverse", default: false },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.4, ease: EASE_OUT },
    build: (p) => {
      if (on(p)) {
        // Erase the stroke out through its far end, then redraw it from the start.
        return {
          pathLength: [1, 0, 0, 1, 1],
          pathOffset: p.reverse ? [0, 0, 1, 0, 0] : [0, 1, 0, 0, 0],
          opacity: [1, 1, 0, 1, 1],
        };
      }
      const out: Keyframes = { pathLength: [0, 1], opacity: [0, 1] };
      // Growing from the far end: offset slides back as the length grows.
      if (p.reverse) out.pathOffset = [1, 0];
      return out;
    },
  },

  pop: {
    id: "pop",
    label: "Pop",
    hold: false,
    params: {
      amount: { kind: "number", label: "Grow", default: 0.14, min: 0, max: 0.4, step: 0.01 },
      squash: { kind: "number", label: "Anticipation", default: 0.08, min: 0, max: 0.3, step: 0.01 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.45, ease: [0.34, 0, 0.2, 1] },
    build: (p) => {
      const a = num(p, "amount"), s = num(p, "squash");
      if (on(p)) return { scale: [1, round(1 - s), round(1 + a), round(1 - a * 0.4), round(1 + a * 0.15), 1] };
      return { scale: [1, round(1 - s), round(1 + a), 1] };
    },
  },

  beat: {
    id: "beat",
    label: "Beat",
    hold: false,
    params: {
      amount: { kind: "number", label: "Grow", default: 0.12, min: 0, max: 0.4, step: 0.01 },
      beats: { kind: "number", label: "Beats", default: 2, min: 1, max: 4, step: 1 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.7, ease: [0.4, 0, 0.6, 1] },
    build: (p) => {
      const a = num(p, "amount");
      const n = Math.max(1, Math.round(num(p, "beats")));
      if (on(p)) {
        // Contract before each beat, so every pulse reads as a push.
        const frames = [1];
        for (let i = 0; i < n; i++) frames.push(round(1 - a * 0.35 * Math.pow(0.6, i)), round(1 + a * Math.pow(0.72, i)));
        frames.push(round(1 - a * 0.12), 1);
        return { scale: frames };
      }
      const frames = [1];
      for (let i = 0; i < n; i++) frames.push(round(1 + a * Math.pow(0.7, i)), 1);
      return { scale: frames };
    },
  },

  lift: {
    id: "lift",
    label: "Lift",
    hold: false,
    params: {
      distance: { kind: "number", label: "Distance", default: 2.5, min: 0, max: 6, step: 0.25 },
      grow: { kind: "number", label: "Grow", default: 0.04, min: 0, max: 0.2, step: 0.01 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.5, ease: EASE_IN_OUT },
    build: (p) => on(p) ? (() => {
      // Crouch (squash), jump (stretch), land (squash), settle.
      const d = num(p, "distance"), g = num(p, "grow");
      return {
        y: [0, round(d * 0.12), round(-d), round(d * 0.06), round(-d * 0.12), 0],
        scaleY: [1, 0.88, 1.08, 0.94, 1.02, 1],
        scaleX: [1, 1.08, 0.95, 1.05, 0.99, 1],
        ...(g ? { scale: [1, 1, round(1 + g), 1, 1, 1] } : {}),
      };
    })() : ({
      y: [0, round(-num(p, "distance")), 0],
      scale: [1, round(1 + num(p, "grow")), 1],
    }),
  },

  wiggle: {
    id: "wiggle",
    label: "Wiggle",
    hold: false,
    params: {
      amount: { kind: "number", label: "Angle (°)", default: 10, min: 0, max: 30, step: 1 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.5, ease: EASE_IN_OUT },
    build: (p) => {
      const a = num(p, "amount");
      if (on(p)) return { rotate: settle(-a, [1, 0.9, 0.65, 0.4, 0.18]), scale: [1, 1.06, 1, 1, 1] };
      return { rotate: [0, -a, round(a * 0.8), round(-a * 0.4), 0] };
    },
  },

  tilt: {
    id: "tilt",
    label: "Tilt",
    hold: false,
    params: {
      amount: { kind: "number", label: "Angle (°)", default: -14, min: -45, max: 45, step: 1 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.5, ease: [0.34, 0, 0.2, 1] },
    build: (p) => {
      const a = num(p, "amount");
      if (on(p)) return { rotate: [0, round(-a * 0.25), a, round(-a * 0.45), round(a * 0.2), round(-a * 0.06), 0] };
      return { rotate: [0, a, round(-a * 0.15), 0] };
    },
  },

  shake: {
    id: "shake",
    label: "Shake",
    hold: false,
    params: {
      distance: { kind: "number", label: "Distance", default: 1.5, min: 0, max: 4, step: 0.25 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.4, ease: EASE_IN_OUT },
    build: (p) => {
      const d = num(p, "distance");
      if (on(p)) return { x: settle(-d, [1, 1, 0.8, 0.55, 0.3, 0.12]) };
      return { x: [0, -d, d, round(-d * 0.6), round(d * 0.3), 0] };
    },
  },

  blink: {
    id: "blink",
    label: "Blink",
    hold: false,
    params: {
      squeeze: { kind: "number", label: "Close", default: 0.1, min: 0, max: 0.8, step: 0.05 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.35, ease: EASE_IN_OUT },
    build: (p) => {
      const s = num(p, "squeeze");
      // A double take: blink, open wide, quick second blink, settle.
      if (on(p)) return { scaleY: [1, s, 1.08, 1, round((1 + s) / 2), 1.03, 1] };
      return { scaleY: [1, s, 1] };
    },
  },

  float: {
    id: "float",
    label: "Float",
    hold: false,
    params: {
      distance: { kind: "number", label: "Distance", default: 1.75, min: 0, max: 5, step: 0.25 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.8, ease: EASE_IN_OUT },
    build: (p) => {
      const d = num(p, "distance");
      if (on(p)) return { y: [0, round(d * 0.2), round(-d), round(d * 0.35), round(-d * 0.45), round(d * 0.1), 0], rotate: [0, 0, -3, 2, -1, 0, 0] };
      return { y: [0, -d, 0, round(-d * 0.4), 0] };
    },
  },

  drop: {
    id: "drop",
    label: "Drop in",
    hold: false,
    params: {
      distance: { kind: "number", label: "Distance", default: 4, min: 0, max: 10, step: 0.25 },
    },
    defaultTransition: { type: "easing", duration: 0.45, ease: [0.34, 1.4, 0.64, 1] },
    build: (p) => ({ y: [round(-num(p, "distance")), 0], opacity: [0, 1] }),
  },

  orbit: {
    id: "orbit",
    label: "Orbit",
    hold: false,
    params: {
      degrees: { kind: "number", label: "Turn (°)", default: 360, min: -720, max: 720, step: 90 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.8, ease: [0.5, 0, 0.3, 1] },
    // Rests at the end angle: replays jump invisibly from 360° to 0°, and leaving
    // mid-turn finishes the turn forward instead of rewinding.
    rest: (p) => ({ rotate: num(p, "degrees") }),
    build: (p) => {
      const d = num(p, "degrees");
      if (on(p)) return { rotate: [0, round(-d * 0.04), round(d * 1.03), d] };
      return { rotate: [0, d] };
    },
  },

  stretch: {
    id: "stretch",
    label: "Stretch",
    hold: false,
    params: {
      axis: { kind: "select", label: "Axis", default: "y", options: ["y", "x"] },
      amount: { kind: "number", label: "Amount", default: -0.4, min: -0.9, max: 0.9, step: 0.05 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.5, ease: EASE_IN_OUT },
    build: (p) => {
      const a = num(p, "amount");
      if (on(p)) {
        // Squash and stretch with volume preserved on the other axis.
        const main = [1, round(1 + a), round(1 - a * 0.5), round(1 + a * 0.25), round(1 - a * 0.1), 1];
        const cross = [1, round(1 - a * 0.35), round(1 + a * 0.18), round(1 - a * 0.08), 1, 1];
        return p.axis === "x" ? { scaleX: main, scaleY: cross } : { scaleY: main, scaleX: cross };
      }
      const frames = [1, round(1 + a), round(1 - a * 0.2), 1];
      return p.axis === "x" ? { scaleX: frames } : { scaleY: frames };
    },
  },

  fade: {
    id: "fade",
    label: "Fade",
    hold: false,
    params: {
      dim: { kind: "number", label: "Dim to", default: 0.2, min: 0, max: 0.9, step: 0.05 },
      flashes: { kind: "number", label: "Flashes", default: 1, min: 1, max: 3, step: 1 },
      expressive: EXPRESSIVE,
    },
    defaultTransition: { type: "easing", duration: 0.45, ease: EASE_IN_OUT },
    build: (p) => {
      const frames = [1];
      for (let i = 0; i < Math.max(1, Math.round(num(p, "flashes"))); i++) frames.push(num(p, "dim"), 1);
      // Dimmed pieces also shrink back and spring forward when they light up again.
      if (on(p)) return { opacity: frames, scale: [1, 0.86, 1.08, 0.98, 1] };
      return { opacity: frames };
    },
  },

  burst: {
    id: "burst",
    label: "Burst",
    hold: false,
    params: {
      amount: { kind: "number", label: "Overshoot", default: 0.3, min: 0, max: 0.6, step: 0.05 },
      spin: { kind: "number", label: "Spin in (°)", default: 90, min: -180, max: 180, step: 15 },
    },
    defaultTransition: { type: "easing", duration: 0.9, ease: EASE_IN_OUT },
    // Accents (sparkles, dots, badges): vanish, then spin back in oversized and settle.
    build: (p) => {
      const a = num(p, "amount"), s = num(p, "spin");
      return {
        scale: [1, 0, 0, round(1 + a), round(1 - a * 0.3), round(1 + a * 0.08), 1],
        rotate: [0, 0, round(-s), round(-s * 0.15), round(s * 0.04), 0, 0],
      };
    },
  },

  flip: {
    id: "flip",
    label: "Flip",
    hold: false,
    params: {
      turns: { kind: "number", label: "Turns", default: 1, min: 1, max: 3, step: 1 },
    },
    defaultTransition: { type: "easing", duration: 0.6, ease: EASE_IN_OUT },
    build: (p) => {
      const frames = [1];
      for (let i = 0; i < Math.max(1, Math.round(num(p, "turns"))); i++) frames.push(-1, 1);
      return { scaleX: frames };
    },
  },
};

export const RECIPE_IDS = Object.keys(RECIPES) as RecipeId[];

/**
 * Params as a recipe sees them: defaults for anything missing, except that specs saved
 * before expressive mode existed stay classic (a missing flag means "off").
 */
export function resolveParams(id: RecipeId, params: Record<string, ParamValue>): Record<string, ParamValue> {
  const out = { ...defaultParams(id), ...params };
  if ("expressive" in RECIPES[id].params && params.expressive === undefined) out.expressive = false;
  return out;
}

export function defaultParams(id: RecipeId): Record<string, ParamValue> {
  const out: Record<string, ParamValue> = {};
  for (const [k, def] of Object.entries(RECIPES[id].params)) out[k] = def.default;
  return out;
}
