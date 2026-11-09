// Two-way mapping between a MotionSpec and a DialKit panel config.
// DialKit labels controls by their keys, so keys are the human labels and are mapped back here.

import type { DialConfig } from "dialkit";
import { RECIPES, RECIPE_IDS, defaultParams } from "./recipes";
import type { MotionPart, MotionSpec, MotionTransition, ParamValue, RecipeId } from "./types";

const GRID = 24; // viewBox size; DialKit's pad Y axis points up, the SVG's points down.

const K = {
  trigger: "Trigger",
  loopDelay: "Loop pause",
  replay: "Replay",
  recipe: "Motion",
  transition: "Timing",
  delay: "Delay",
  origin: "Pivot",
  reset: "Reset",
  copy: "Copy spec",
  save: "Save as default",
} as const;

export const DIAL_ACTIONS = { replay: K.replay, reset: K.reset, copy: K.copy, save: K.save };

/** Changing any part's recipe changes the control set, so the panel is remounted. */
export function shapeKey(spec: MotionSpec): string {
  return `${spec.iconId}/${spec.variant}/` + spec.parts.map((p) => `${p.id}:${p.recipe}`).join("|");
}

function transitionControl(t: MotionTransition) {
  return t.type === "spring"
    ? { ...t, type: "spring" as const }
    : { type: "easing" as const, duration: t.duration, ease: t.ease };
}

export function specToDialConfig(spec: MotionSpec, opts: { ownerMode: boolean }): DialConfig {
  const config: DialConfig = {
    [K.trigger]: { type: "select", options: ["hover", "click", "loop", "mount"], default: spec.trigger },
    [K.loopDelay]: [spec.loopDelay, 0, 3, 0.05],
    [K.replay]: { type: "action", label: "Replay" },
  };

  for (const part of spec.parts) {
    const recipe = RECIPES[part.recipe];
    const folder: DialConfig = {
      [K.recipe]: {
        type: "select",
        options: RECIPE_IDS.map((id) => ({ value: id, label: RECIPES[id].label })),
        default: part.recipe,
      },
    };
    for (const [key, def] of Object.entries(recipe.params)) {
      const v = part.params[key] ?? def.default;
      if (def.kind === "number") folder[def.label] = [Number(v), def.min, def.max, def.step];
      else if (def.kind === "select") folder[def.label] = { type: "select", options: def.options, default: String(v) };
      else folder[def.label] = Boolean(v);
    }
    if (part.recipe !== "none") {
      folder[K.transition] = transitionControl(part.transition);
      folder[K.delay] = [part.delay, 0, 1, 0.01];
      folder[K.origin] = {
        type: "pad",
        x: [part.origin.x, 0, GRID, 0.25],
        y: [GRID - part.origin.y, 0, GRID, 0.25],
        labels: { x: "x", y: "y" },
      };
    }
    config[part.label] = folder;
  }

  config[K.reset] = { type: "action", label: "Reset to default" };
  config[K.copy] = { type: "action", label: "Copy spec" };
  if (opts.ownerMode) config[K.save] = { type: "action", label: "Save as default" };
  return config;
}

type Values = Record<string, any>;

const round2 = (n: number) => Math.round(n * 100) / 100;

export function dialValuesToSpec(values: Values, spec: MotionSpec): MotionSpec {
  const parts: MotionPart[] = spec.parts.map((part) => {
    const folder: Values | undefined = values[part.label];
    if (!folder) return part;

    const nextRecipe = (folder[K.recipe] ?? part.recipe) as RecipeId;
    if (nextRecipe !== part.recipe) {
      // New recipe: start from its defaults; the panel remounts with the new controls.
      return {
        ...part,
        recipe: nextRecipe,
        params: defaultParams(nextRecipe),
        transition: RECIPES[nextRecipe].defaultTransition,
      };
    }

    const params: Record<string, ParamValue> = {};
    for (const [key, def] of Object.entries(RECIPES[part.recipe].params)) {
      params[key] = folder[def.label] ?? part.params[key] ?? def.default;
    }
    const pad = folder[K.origin] as { x: number; y: number } | undefined;
    const t = folder[K.transition] as MotionTransition | undefined;
    return {
      ...part,
      params,
      transition: t ?? part.transition,
      delay: Number(folder[K.delay] ?? part.delay),
      origin: pad ? { x: round2(pad.x), y: round2(GRID - pad.y) } : part.origin,
    };
  });

  return {
    ...spec,
    trigger: (values[K.trigger] ?? spec.trigger) as MotionSpec["trigger"],
    loopDelay: Number(values[K.loopDelay] ?? spec.loopDelay),
    parts,
  };
}

/** Compare specs ignoring bookkeeping fields. */
export function sameMotion(a: MotionSpec, b: MotionSpec): boolean {
  const strip = (s: MotionSpec) => JSON.stringify({ ...s, updatedAt: "", status: "" });
  return strip(a) === strip(b);
}
