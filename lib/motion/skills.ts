// Motion skills: named ways to turn the rule-based assignment into a pack's first-pass motion, with no AI model.

import { paceSpec } from "./expressive";
import { RECIPES } from "./recipes";
import type { MotionSpec } from "./types";

export type MotionSkillId = "expressive" | "subtle";

export interface MotionSkill {
  id: MotionSkillId;
  name: string;
  summary: string;
  apply: (spec: MotionSpec) => MotionSpec;
}

/** Turns each part's expressive flag on or off, only where its recipe has one. */
const withExpressive = (spec: MotionSpec, on: boolean): MotionSpec => ({
  ...spec,
  parts: spec.parts.map((part) => ("expressive" in RECIPES[part.recipe].params ? { ...part, params: { ...part.params, expressive: on } } : part)),
});

export const MOTION_SKILLS: Record<MotionSkillId, MotionSkill> = {
  expressive: {
    id: "expressive",
    name: "Expressive",
    summary: "A wind-up, one big move and a springy settle, over about a second.",
    apply: (spec) => paceSpec(withExpressive(spec, true)),
  },
  subtle: {
    id: "subtle",
    name: "Subtle",
    summary: "Short, quiet nudges that suit dense interfaces.",
    apply: (spec) => withExpressive(spec, false),
  },
};

export const MOTION_SKILL_IDS = Object.keys(MOTION_SKILLS) as MotionSkillId[];
export const DEFAULT_MOTION_SKILL: MotionSkillId = "expressive";
export const isMotionSkill = (value: unknown): value is MotionSkillId => typeof value === "string" && Object.hasOwn(MOTION_SKILLS, value);
