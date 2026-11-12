// Two-way mapping between a MotionSpec and a DialKit panel config.
// DialKit labels controls by their keys, so keys are the human labels and are mapped back here.

import type { DialConfig } from "dialkit";
import { RECIPES, RECIPE_IDS, defaultParams, resolveParams } from "./recipes";
import type { MotionPart, MotionSpec, MotionTransition, ParamValue, RecipeId } from "./types";

const preciseStep = (value: number, step: number) => {
  const decimals = String(value).split(".")[1]?.length ?? 0;
  return Math.min(step, Math.pow(10, -Math.min(decimals, 3)));
};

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
    const resolved = resolveParams(part.recipe, part.params);
    for (const [key, def] of Object.entries(recipe.params)) {
      const v = resolved[key];
      if (def.kind === "number") folder[def.label] = [Number(v), def.min, def.max, preciseStep(Number(v), def.step)];
      else if (def.kind === "select") folder[def.label] = { type: "select", options: def.options, default: String(v) };
      else folder[def.label] = Boolean(v);
    }
    if (part.recipe !== "none") {
      folder[K.transition] = transitionControl(part.transition);
      folder[K.delay] = [part.delay, 0, 1, preciseStep(part.delay, 0.01)];
      folder[K.origin] = {
        type: "pad",
        x: [part.origin.x, 0, GRID, 0.001],
        y: [GRID - part.origin.y, 0, GRID, 0.001],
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

const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function dialValuesToSpec(values: Values, spec: MotionSpec, previous?: Values): MotionSpec {
  // DialKit can normalize control values. Only commit fields that actually changed
  // since the previous panel snapshot, preserving the authored precision elsewhere.
  const changed = (next: unknown, prev: unknown) => !previous || JSON.stringify(next) !== JSON.stringify(prev);
  const pick = <T,>(next: T | undefined, prev: unknown, current: T): T =>
    next !== undefined && changed(next, prev) ? next : current;
  const parts: MotionPart[] = spec.parts.map((part) => {
    const folder: Values | undefined = values[part.label];
    if (!folder) return part;

    const prior: Values = previous?.[part.label] ?? {};
    const nextRecipe = pick(folder[K.recipe], prior[K.recipe], part.recipe) as RecipeId;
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
    const resolved = resolveParams(part.recipe, part.params);
    for (const [key, def] of Object.entries(RECIPES[part.recipe].params)) {
      const value = pick(folder[def.label], prior[def.label], resolved[key]);
      // Don't add keys an older spec never had unless the panel actually changed them.
      if (part.params[key] === undefined && value === resolved[key]) continue;
      params[key] = value;
    }
    const pad = folder[K.origin] as { x: number; y: number } | undefined;
    const t = folder[K.transition] as MotionTransition | undefined;
    return {
      ...part,
      params,
      transition: pick(t, prior[K.transition], part.transition),
      delay: Number(pick(folder[K.delay], prior[K.delay], part.delay)),
      origin: pad ? {
        x: pick(changed(pad.x, prior[K.origin]?.x) ? round3(pad.x) : undefined, undefined, part.origin.x),
        y: pick(changed(pad.y, prior[K.origin]?.y) ? round3(GRID - pad.y) : undefined, undefined, part.origin.y),
      } : part.origin,
    };
  });

  return {
    ...spec,
    trigger: pick(values[K.trigger], previous?.[K.trigger], spec.trigger) as MotionSpec["trigger"],
    loopDelay: Number(pick(values[K.loopDelay], previous?.[K.loopDelay], spec.loopDelay)),
    parts,
  };
}

/** Compare specs ignoring bookkeeping fields. */
export function sameMotion(a: MotionSpec, b: MotionSpec): boolean {
  const strip = (s: MotionSpec) => JSON.stringify({ ...s, updatedAt: "", status: "" });
  return strip(a) === strip(b);
}
