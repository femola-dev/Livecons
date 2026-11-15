// Server-only. Livecons keeps its original paths; uploaded libraries are namespaced.

import fs from "fs";
import path from "path";
import type { IconMotion, IconStyle, MotionSpec } from "./types";

const MOTION_DIR = path.join(process.cwd(), "db", "motion");

/**
 * "Checkmark (Circle)" → "checkmark-circle", "House + Key" → "house-key",
 * "Volume - 1" → "volume-minus-1" (signs before a number are spelled out so ± pairs don't collide).
 */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/\+\s*(?=\d)/g, " plus ")
    .replace(/(^|\s|\()-\s*(?=\d)/g, "$1 minus ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function specFile(iconId: string, variant: IconStyle): string {
  const [library, category, name, extra] = iconId.split("/");
  if (!library || !category || !name || (library !== "livecons" && (!slugify(category) || !slugify(name))) || extra !== undefined ||
      !/^[a-z0-9-]+$/.test(library) || !["Lined", "Filled"].includes(variant) ||
      [category, name].some((part) => part === "." || part === ".." || /[\\\x00]/.test(part))) {
    throw new Error(`Bad iconId: ${iconId}`);
  }
  const file = library === "livecons"
    ? path.join(MOTION_DIR, variant, category, `${slugify(name)}.json`)
    : path.join(MOTION_DIR, "libraries", library, variant, slugify(category), `${slugify(name)}.json`);
  if (!file.startsWith(MOTION_DIR + path.sep)) throw new Error(`Bad iconId: ${iconId}`);
  return file;
}

export function loadSpec(iconId: string, variant: IconStyle): MotionSpec | null {
  try {
    return JSON.parse(fs.readFileSync(specFile(iconId, variant), "utf-8"));
  } catch {
    return null;
  }
}

/** Lined and Filled specs for one icon, keyed by style. */
export function loadIconMotion(iconId: string): IconMotion {
  return { Lined: loadSpec(iconId, "Lined"), Filled: loadSpec(iconId, "Filled") };
}

export function saveSpec(spec: MotionSpec): void {
  const file = specFile(spec.iconId, spec.variant);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(spec, null, 2) + "\n", "utf-8");
}
