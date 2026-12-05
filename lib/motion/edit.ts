// Small spec edits shared by the Studio inspector and the Tune panel: feel, duration, pivots and per-stroke parts.

import { pace } from "./expressive";
import { measurePath, unionBounds, type Bounds } from "./geometry";
import { RECIPES, defaultParams, resolveParams } from "./recipes";
import type { Bezier, MotionPart, MotionSpec, MotionTransition, Point, RecipeId } from "./types";

export type PathLike = { id: string; d: string; fill?: string; stroke?: string; label?: string };

const round = (n: number, to = 1000) => Math.round(n * to) / to;
const SMOOTH: Bezier = [0.45, 0, 0.55, 1];
const SNAPPY: Bezier = [0.22, 1, 0.36, 1];
// An overshooting curve rather than a spring: the compiler turns multi-keyframe springs into a plain tween.
const SPRINGY: Bezier = [0.34, 1.56, 0.64, 1];
const same = (a: Bezier, b: Bezier) => a.every((v, i) => Math.abs(v - b[i]) < 0.005);

/* ---------------------------------------------------------------- timing */

export type Feel = "smooth" | "snappy" | "springy";
export const FEELS: { value: Feel; label: string; title: string }[] = [
  { value: "smooth", label: "Smooth", title: "Eases in and out" },
  { value: "snappy", label: "Snappy", title: "Fast start, soft landing" },
  { value: "springy", label: "Springy", title: "Overshoots, then settles" },
];

export const durationOf = (t: MotionTransition) => (t.type === "easing" ? t.duration : t.visualDuration ?? 0.6);

/** The named feel a transition matches, or null for a hand-tuned curve. */
export function feelOf(t: MotionTransition): Feel | null {
  if (t.type === "spring") return "springy";
  return same(t.ease, SMOOTH) ? "smooth" : same(t.ease, SNAPPY) ? "snappy" : same(t.ease, SPRINGY) ? "springy" : null;
}

export function withFeel(t: MotionTransition, feel: Feel): MotionTransition {
  return { type: "easing", duration: durationOf(t), ease: feel === "smooth" ? SMOOTH : feel === "snappy" ? SNAPPY : SPRINGY };
}

export function withDuration(t: MotionTransition, duration: number): MotionTransition {
  return t.type === "easing" ? { ...t, duration } : { type: "spring", visualDuration: duration, bounce: t.bounce ?? 0.3 };
}

/* ---------------------------------------------------------------- parts and strokes */

/** The part that moves this path: its own group first, then the whole-icon part. */
export function partOfPath(spec: MotionSpec, pathId: string): MotionPart | null {
  return spec.parts.find((p) => p.pathIds !== "*" && p.pathIds.includes(pathId)) ?? spec.parts.find((p) => p.pathIds === "*") ?? null;
}

/** True when this path is the only thing the part moves. */
export const ownsAlone = (part: MotionPart | null, pathId: string) => Boolean(part && part.pathIds !== "*" && part.pathIds.length === 1 && part.pathIds[0] === pathId);

export const pathIdsOf = (part: MotionPart, paths: PathLike[]) => (part.pathIds === "*" ? paths.map((p) => p.id) : part.pathIds);

export function boundsOf(ids: string[], paths: PathLike[]): Bounds | null {
  const list = paths.filter((p) => ids.includes(p.id)).map((p) => measurePath(p.id, p.d).bounds);
  return list.length ? unionBounds(list) : null;
}

/** Nine pivot presets over a bounding box: columns and rows at 0, ½ and 1. */
export const anchorPoint = (b: Bounds, col: number, row: number): Point => ({ x: round(b.minX + (b.w * col) / 2, 100), y: round(b.minY + (b.h * row) / 2, 100) });

export const isStroke = (path: PathLike, lined: boolean) => lined && path.stroke !== "none" && !(path.fill && path.fill !== "none");

const NAMED: Record<string, string> = {
  body: "Main shape",
  "line-top": "Top line",
  "line-bottom": "Bottom line",
  "accent-dot": "Top dot",
  "top-accent": "Top detail",
  "bottom-accent": "Bottom detail",
};
const NUMBERED: [RegExp, string][] = [[/^detail-dot-(\d+)$/, "Dot"], [/^line-(\d+)$/, "Line"], [/^bar-(\d+)$/, "Bar"], [/^accent-(\d+)$/, "Detail"], [/^element-(\d+)$/, "Shape"]];

/** Turns the labeler's machine names (detail-dot-2, line-top) into words people use (Dot 2, Top line). */
export function friendlyLabel(label: string | undefined, fallback = "This stroke"): string {
  const raw = label?.trim();
  if (!raw) return fallback;
  if (NAMED[raw]) return NAMED[raw];
  for (const [re, word] of NUMBERED) {
    const m = raw.match(re);
    if (m) return `${word} ${m[1]}`;
  }
  const words = raw.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Gives one stroke its own part, taking it out of any group that held it. Returns the new spec and part id. */
export function splitStroke(spec: MotionSpec, path: PathLike, lined: boolean): { spec: MotionSpec; partId: string } {
  const parts = spec.parts.flatMap((p) => {
    if (p.pathIds === "*" || !p.pathIds.includes(path.id)) return [p];
    const rest = p.pathIds.filter((id) => id !== path.id);
    return rest.length ? [{ ...p, pathIds: rest }] : [];
  });
  const recipe: RecipeId = isStroke(path, lined) ? "draw" : "pop";
  const b = measurePath(path.id, path.d).bounds;
  let n = parts.length + 1;
  while (parts.some((p) => p.id === `part-${n}`)) n++;
  const base = RECIPES[recipe].defaultTransition;
  const part: MotionPart = {
    id: `part-${n}`,
    label: friendlyLabel(path.label, `Stroke ${n}`),
    pathIds: [path.id],
    origin: { x: round(b.cx, 100), y: round(b.cy, 100) },
    recipe,
    params: { ...defaultParams(recipe), ...("expressive" in RECIPES[recipe].params ? { expressive: true } : {}) },
    transition: base.type === "easing" ? { ...base, duration: pace(base.duration) } : base,
    delay: 0.1,
  };
  return { spec: { ...spec, parts: [...parts, part] }, partId: part.id };
}

/** A fresh recipe starts from its own defaults, keeping the part's expressive choice. */
export function withRecipe(part: MotionPart, recipe: RecipeId): MotionPart {
  const def = RECIPES[recipe];
  const params = defaultParams(recipe);
  // An absent flag reads as off (see resolveParams), so carry the part's effective value.
  if ("expressive" in def.params) params.expressive = "expressive" in RECIPES[part.recipe].params ? resolveParams(part.recipe, part.params).expressive === true : true;
  const base = def.defaultTransition;
  return { ...part, recipe, params, transition: base.type === "easing" ? { ...base, duration: pace(base.duration) } : base };
}
